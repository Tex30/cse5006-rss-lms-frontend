// Metric aggregation over the RequestLog table. Michael Teixeira.
//
// Kept separate from the route handlers so the same computations back both
// GET /api/metrics (live, for the dashboard) and POST /api/metrics/snapshot
// (stored, for the historical trend) without duplicating any SQL.
import { prisma } from "@/lib/prisma";
import { SIMULATED_CLIENT_PREFIX } from "@/lib/simulation";

/** A feed is considered stale if nothing has been published to it recently. */
const STALE_FEED_DAYS = 7;

/** Above this proportion of 4xx/5xx responses, the error rate is "elevated". */
export const ERROR_RATE_THRESHOLD = 0.05;

export interface FeedStatus {
  id: string;
  title: string;
  postCount: number;
  requestCount: number;
  lastPublishedAt: string | null;
  status: "healthy" | "stale" | "empty";
}

export interface Metrics {
  health: { database: "connected"; uptimeSeconds: number };
  totals: {
    requests: number;
    requestsLast24h: number;
    uniqueClients: number;
    /** How many of those clients are generated rather than real callers. */
    simulatedClients: number;
    feeds: number;
    posts: number;
    errors: number;
    errorRate: number;
    avgDurationMs: number | null;
    p95DurationMs: number | null;
  };
  requestsPerFeed: { feedId: string; title: string; count: number }[];
  requestsPerClient: { clientId: string; count: number; lastSeen: string }[];
  requestsPerPath: { path: string; count: number }[];
  requestsOverTime: { hour: string; count: number; errors: number }[];
  feedStatus: FeedStatus[];
  content: {
    postsPerFeed: { title: string; count: number }[];
    topAuthors: { author: string; count: number }[];
    recentPosts: { id: string; title: string; author: string; publishedAt: string }[];
  };
  generatedAt: string;
}

/**
 * Percentile from a sorted array using nearest-rank. Computed in application
 * code rather than SQL because the row counts here are small and it keeps the
 * query portable.
 */
function percentile(sortedValues: number[], p: number): number | null {
  if (sortedValues.length === 0) return null;
  const rank = Math.ceil((p / 100) * sortedValues.length);
  return sortedValues[Math.min(rank, sortedValues.length) - 1];
}

export async function collectMetrics(): Promise<Metrics> {
  const now = Date.now();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
  const staleBefore = new Date(now - STALE_FEED_DAYS * 24 * 60 * 60 * 1000);

  const [
    totalRequests,
    requestsLast24h,
    errorCount,
    distinctClients,
    feeds,
    postCount,
    perFeedRaw,
    perClientRaw,
    perPathRaw,
    durations,
    recentPosts,
    authorsRaw,
  ] = await Promise.all([
    prisma.requestLog.count(),
    prisma.requestLog.count({ where: { createdAt: { gte: dayAgo } } }),
    prisma.requestLog.count({ where: { status: { gte: 400 } } }),
    prisma.requestLog.findMany({ distinct: ["clientId"], select: { clientId: true } }),
    prisma.feed.findMany({
      include: {
        _count: { select: { posts: true, requestLogs: true } },
        posts: { orderBy: { publishedAt: "desc" }, take: 1, select: { publishedAt: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.post.count(),
    prisma.requestLog.groupBy({
      by: ["feedId"],
      _count: { feedId: true },
      where: { feedId: { not: null } },
    }),
    prisma.requestLog.groupBy({
      by: ["clientId"],
      _count: { clientId: true },
      _max: { createdAt: true },
      orderBy: { _count: { clientId: "desc" } },
      take: 10,
    }),
    prisma.requestLog.groupBy({
      by: ["path"],
      _count: { path: true },
      orderBy: { _count: { path: "desc" } },
    }),
    prisma.requestLog.findMany({
      where: { durationMs: { not: null }, createdAt: { gte: dayAgo } },
      select: { durationMs: true },
    }),
    prisma.post.findMany({
      orderBy: { publishedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        publishedAt: true,
        author: { select: { name: true } },
      },
    }),
    // Now the relation exists, this reads the authors table and counts their
    // posts rather than grouping a repeated string — the count comes from the
    // foreign key, so it cannot drift from what is actually published.
    prisma.author.findMany({
      // Only authors who have actually published. Now that an author can exist
      // independently of any post, a plain top-five would pad the chart with
      // zero-post rows whenever fewer than five people had written anything.
      where: { posts: { some: {} } },
      include: { _count: { select: { posts: true } } },
      orderBy: { posts: { _count: "desc" } },
      take: 5,
    }),
  ]);

  const feedTitles = new Map(feeds.map((feed) => [feed.id, feed.title]));

  // Hourly buckets for the last 24 hours, built in code so empty hours still
  // appear — a chart with gaps where nothing happened is misleading.
  const hourlyRows = await prisma.requestLog.findMany({
    where: { createdAt: { gte: dayAgo } },
    select: { createdAt: true, status: true },
  });

  const buckets = new Map<string, { count: number; errors: number }>();
  for (let hoursAgo = 23; hoursAgo >= 0; hoursAgo -= 1) {
    const slot = new Date(now - hoursAgo * 60 * 60 * 1000);
    slot.setMinutes(0, 0, 0);
    buckets.set(slot.toISOString(), { count: 0, errors: 0 });
  }
  for (const row of hourlyRows) {
    const slot = new Date(row.createdAt);
    slot.setMinutes(0, 0, 0);
    const bucket = buckets.get(slot.toISOString());
    if (bucket) {
      bucket.count += 1;
      if (row.status >= 400) bucket.errors += 1;
    }
  }

  const durationValues = durations
    .map((row) => row.durationMs ?? 0)
    .sort((a, b) => a - b);

  const feedStatus: FeedStatus[] = feeds.map((feed) => {
    const lastPublished = feed.posts[0]?.publishedAt ?? null;
    let status: FeedStatus["status"] = "healthy";
    if (feed._count.posts === 0) status = "empty";
    else if (lastPublished && lastPublished < staleBefore) status = "stale";

    return {
      id: feed.id,
      title: feed.title,
      postCount: feed._count.posts,
      requestCount: feed._count.requestLogs,
      lastPublishedAt: lastPublished?.toISOString() ?? null,
      status,
    };
  });

  return {
    health: { database: "connected", uptimeSeconds: Math.floor(process.uptime()) },
    totals: {
      requests: totalRequests,
      requestsLast24h,
      uniqueClients: distinctClients.length,
      // Counted from the full distinct list, not from requestsPerClient — that
      // is capped at the top ten and would undercount.
      simulatedClients: distinctClients.filter((row) =>
        row.clientId.startsWith(SIMULATED_CLIENT_PREFIX)
      ).length,
      feeds: feeds.length,
      posts: postCount,
      errors: errorCount,
      errorRate: totalRequests > 0 ? errorCount / totalRequests : 0,
      avgDurationMs:
        durationValues.length > 0
          ? Math.round(durationValues.reduce((a, b) => a + b, 0) / durationValues.length)
          : null,
      p95DurationMs: percentile(durationValues, 95),
    },
    requestsPerFeed: perFeedRaw
      .map((row) => ({
        feedId: row.feedId as string,
        title: feedTitles.get(row.feedId as string) ?? "Unknown feed",
        count: row._count.feedId,
      }))
      .sort((a, b) => b.count - a.count),
    requestsPerClient: perClientRaw.map((row) => ({
      clientId: row.clientId,
      count: row._count.clientId,
      lastSeen: (row._max.createdAt ?? new Date()).toISOString(),
    })),
    requestsPerPath: perPathRaw.map((row) => ({
      path: row.path,
      count: row._count.path,
    })),
    requestsOverTime: [...buckets.entries()].map(([hour, value]) => ({
      hour,
      count: value.count,
      errors: value.errors,
    })),
    feedStatus,
    content: {
      postsPerFeed: feeds.map((feed) => ({
        title: feed.title,
        count: feed._count.posts,
      })),
      topAuthors: authorsRaw.map((row) => ({
        author: row.name,
        count: row._count.posts,
      })),
      recentPosts: recentPosts.map((post) => ({
        id: post.id,
        title: post.title,
        author: post.author.name,
        publishedAt: post.publishedAt.toISOString(),
      })),
    },
    generatedAt: new Date().toISOString(),
  };
}
