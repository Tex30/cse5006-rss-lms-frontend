// Generates simulated request history so the dashboard has data with shape.
// Michael Teixeira.
//
// The dashboard aggregates the RequestLog table, but a freshly deployed server
// has only a few minutes of real traffic — every chart is a flat line and no
// alert condition ever fires. This script backfills a realistic history so the
// visualisations can be assessed against data that actually varies.
//
// It writes rows directly rather than issuing HTTP requests because a real
// request can only ever be logged with the current timestamp. Backdating is the
// entire point, so the database is the only place it can happen.
//
// Every generated row is labelled: client ids are prefixed "sim_" and the user
// agent names the script. That keeps simulated traffic distinguishable from
// real traffic in the data itself, and lets --clear remove it without touching
// anything genuine.
//
//   npm run simulate                 -> 14 days, ~2500 requests
//   npm run simulate -- --days=7     -> shorter window
//   npm run simulate -- --clear      -> remove simulated rows, generate nothing
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const SIM_CLIENT_PREFIX = "sim_";
const SIM_USER_AGENT = "SimulatedClient/1.0 (CSE5006 traffic generator)";
const SIM_SOURCE = "simulated";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Seeded pseudo-random generator (mulberry32) rather than Math.random, so the
 * same arguments always produce the same history. A dashboard screenshot that
 * can't be reproduced is hard to explain later.
 */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Relative traffic weight by hour of day. Real feed readers cluster around
 * waking hours, and a flat distribution would make the hourly chart pointless.
 */
const HOURLY_WEIGHTS = [
  0.2, 0.15, 0.1, 0.1, 0.15, 0.3, 0.6, 1.0, 1.4, 1.6, 1.5, 1.4,
  1.3, 1.4, 1.5, 1.6, 1.5, 1.3, 1.2, 1.1, 0.9, 0.7, 0.5, 0.3,
];

interface Endpoint {
  path: string;
  method: string;
  /** Whether the request concerns one specific feed. */
  feedScoped: boolean;
  /** Typical handler time in ms; actual values jitter around this. */
  baseDurationMs: number;
  /** Chance this call fails, and the status it fails with. */
  errorRate: number;
  errorStatus: number;
  successStatus: number;
}

interface ClientProfile {
  /** Stable suffix used to build the client id. */
  name: string;
  /** How many of this kind of client exist. */
  instances: number;
  /** Relative share of total traffic this profile generates. */
  weight: number;
  endpoints: Endpoint[];
}

// Four kinds of caller, because the per-client chart is only interesting if
// different clients behave differently. These mirror the real consumers of the
// API: feed readers, the website, the admin UI, and the Docker healthcheck.
const PROFILES: ClientProfile[] = [
  {
    name: "subscriber",
    instances: 6,
    weight: 4,
    endpoints: [
      {
        path: "/api/rss",
        method: "GET",
        feedScoped: true,
        baseDurationMs: 24,
        errorRate: 0.01,
        errorStatus: 404,
        successStatus: 200,
      },
    ],
  },
  {
    name: "browser",
    instances: 9,
    weight: 3,
    endpoints: [
      {
        path: "/api/posts",
        method: "GET",
        feedScoped: true,
        baseDurationMs: 18,
        errorRate: 0.03,
        errorStatus: 404,
        successStatus: 200,
      },
      {
        path: "/api/feeds",
        method: "GET",
        feedScoped: false,
        baseDurationMs: 12,
        errorRate: 0.005,
        errorStatus: 500,
        successStatus: 200,
      },
    ],
  },
  {
    name: "admin",
    instances: 2,
    weight: 1,
    endpoints: [
      {
        path: "/api/posts",
        method: "POST",
        feedScoped: true,
        baseDurationMs: 42,
        // Writes fail more often than reads: a form submitted with a missing
        // field is a 400, and that is normal rather than a fault.
        errorRate: 0.08,
        errorStatus: 400,
        successStatus: 201,
      },
      {
        path: "/api/posts",
        method: "PATCH",
        feedScoped: true,
        baseDurationMs: 38,
        errorRate: 0.05,
        errorStatus: 404,
        successStatus: 200,
      },
      {
        path: "/api/posts",
        method: "DELETE",
        feedScoped: true,
        baseDurationMs: 31,
        errorRate: 0.04,
        errorStatus: 404,
        successStatus: 200,
      },
    ],
  },
  {
    name: "monitor",
    instances: 1,
    weight: 2,
    endpoints: [
      {
        path: "/health",
        method: "GET",
        feedScoped: false,
        baseDurationMs: 6,
        errorRate: 0.002,
        errorStatus: 503,
        successStatus: 200,
      },
      {
        path: "/count",
        method: "GET",
        feedScoped: false,
        baseDurationMs: 14,
        errorRate: 0.002,
        errorStatus: 500,
        successStatus: 200,
      },
    ],
  },
];

interface Options {
  days: number;
  requests: number;
  clear: boolean;
  clearOnly: boolean;
  seed: number;
}

function parseArgs(argv: string[]): Options {
  const flag = (name: string, fallback: number): number => {
    const match = argv.find((arg) => arg.startsWith(`--${name}=`));
    if (!match) return fallback;
    const value = Number(match.split("=")[1]);
    return Number.isFinite(value) && value > 0 ? Math.trunc(value) : fallback;
  };

  const clearOnly = argv.includes("--clear");
  return {
    days: flag("days", 14),
    requests: flag("requests", 2500),
    // A regenerate always clears first, otherwise repeated runs stack history
    // on top of itself and the totals stop meaning anything.
    clear: true,
    clearOnly,
    seed: flag("seed", 20260810),
  };
}

/** Picks an index from a weight array, proportional to the weights. */
function weightedIndex(weights: number[], random: () => number): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let threshold = random() * total;
  for (let index = 0; index < weights.length; index += 1) {
    threshold -= weights[index];
    if (threshold <= 0) return index;
  }
  return weights.length - 1;
}

/**
 * Response times are not symmetrical — most are near the base and a few are
 * much slower — so the jitter is skewed rather than uniform. Errors are slowed
 * further because a failing request usually means something timed out first.
 */
function jitterDuration(
  base: number,
  isError: boolean,
  random: () => number
): number {
  const skew = Math.pow(random(), 2.5);
  const duration = base * (0.6 + skew * 3);
  return Math.max(1, Math.round(isError ? duration * 2.5 : duration));
}

async function removeSimulatedRows(): Promise<void> {
  const [logs, snapshots] = await Promise.all([
    prisma.requestLog.deleteMany({
      where: { clientId: { startsWith: SIM_CLIENT_PREFIX } },
    }),
    prisma.metricSnapshot.deleteMany({ where: { source: SIM_SOURCE } }),
  ]);
  console.log(
    `Cleared ${logs.count} simulated request logs and ${snapshots.count} simulated snapshots.`
  );
}

/**
 * Writes one MetricSnapshot per day of the window, each aggregated from the
 * rows that existed at that moment. Computed with the same counts the live
 * endpoint uses, so the stored history is consistent with what the dashboard
 * would have recorded had it been running the whole time.
 */
async function backfillSnapshots(days: number, now: number): Promise<number> {
  const feedTitles = new Map(
    (await prisma.feed.findMany({ select: { id: true, title: true } })).map(
      (feed) => [feed.id, feed.title]
    )
  );

  let written = 0;
  for (let daysAgo = days; daysAgo >= 1; daysAgo -= 1) {
    const capturedAt = new Date(now - daysAgo * DAY_MS);
    const upTo = { lte: capturedAt };

    const [total, errors, clients, feeds, posts, duration, perFeedRaw, perClientRaw] =
      await Promise.all([
        prisma.requestLog.count({ where: { createdAt: upTo } }),
        prisma.requestLog.count({
          where: { createdAt: upTo, status: { gte: 400 } },
        }),
        prisma.requestLog.findMany({
          where: { createdAt: upTo },
          distinct: ["clientId"],
          select: { clientId: true },
        }),
        prisma.feed.count({ where: { createdAt: upTo } }),
        prisma.post.count({ where: { createdAt: upTo } }),
        prisma.requestLog.aggregate({
          where: { createdAt: upTo, durationMs: { not: null } },
          _avg: { durationMs: true },
        }),
        prisma.requestLog.groupBy({
          by: ["feedId"],
          where: { createdAt: upTo, feedId: { not: null } },
          _count: { feedId: true },
        }),
        prisma.requestLog.groupBy({
          by: ["clientId"],
          where: { createdAt: upTo },
          _count: { clientId: true },
        }),
      ]);

    // Nothing had happened yet this early in the window; an empty snapshot
    // would only add a flat leading segment to every trend line.
    if (total === 0) continue;

    await prisma.metricSnapshot.create({
      data: {
        capturedAt,
        source: SIM_SOURCE,
        totalRequests: total,
        uniqueClients: clients.length,
        feedCount: feeds,
        postCount: posts,
        errorCount: errors,
        avgDurationMs:
          duration._avg.durationMs === null
            ? null
            : Math.round(duration._avg.durationMs),
        perFeed: Object.fromEntries(
          perFeedRaw.map((row) => [
            feedTitles.get(row.feedId as string) ?? "Unknown feed",
            row._count.feedId,
          ])
        ),
        perClient: Object.fromEntries(
          perClientRaw.map((row) => [row.clientId, row._count.clientId])
        ),
      },
    });
    written += 1;
  }

  return written;
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));

  await removeSimulatedRows();
  if (options.clearOnly) return;

  const feeds = await prisma.feed.findMany({ select: { id: true } });
  if (feeds.length === 0) {
    console.error("No feeds found. Run `npm run seed` first.");
    process.exitCode = 1;
    return;
  }

  const random = createRandom(options.seed);
  const now = Date.now();
  const windowStart = now - options.days * DAY_MS;

  // One feed is deliberately more popular than the others, so the per-feed
  // chart shows a distribution rather than an even split.
  const feedWeights = feeds.map((_, index) => (index === 0 ? 3 : 1));
  const profileWeights = PROFILES.map((profile) => profile.weight);

  const rows: {
    path: string;
    method: string;
    status: number;
    clientId: string;
    userAgent: string;
    feedId: string | null;
    durationMs: number;
    createdAt: Date;
  }[] = [];

  for (let i = 0; i < options.requests; i += 1) {
    // Place the request in time first, then let the hour of day decide whether
    // it survives — this is rejection sampling, and it is what gives the
    // hourly chart its daily rhythm.
    let createdAt: Date;
    for (;;) {
      const candidate = new Date(windowStart + random() * (now - windowStart));
      const weight = HOURLY_WEIGHTS[candidate.getHours()];
      if (random() < weight / 1.6) {
        createdAt = candidate;
        break;
      }
    }

    const profile = PROFILES[weightedIndex(profileWeights, random)];
    const instance = Math.floor(random() * profile.instances) + 1;
    const endpoint =
      profile.endpoints[Math.floor(random() * profile.endpoints.length)];

    const isError = random() < endpoint.errorRate;
    const feedId = endpoint.feedScoped
      ? feeds[weightedIndex(feedWeights, random)].id
      : null;

    rows.push({
      path: endpoint.path,
      method: endpoint.method,
      status: isError ? endpoint.errorStatus : endpoint.successStatus,
      clientId: `${SIM_CLIENT_PREFIX}${profile.name}_${instance}`,
      userAgent: SIM_USER_AGENT,
      // A failed request often never resolved a feed, which is why it failed.
      feedId: isError && endpoint.errorStatus === 404 ? null : feedId,
      durationMs: jitterDuration(endpoint.baseDurationMs, isError, random),
      createdAt,
    });
  }

  // Inserted in batches: one createMany with thousands of rows builds a single
  // very large statement, which is slower and harder on the connection.
  const BATCH_SIZE = 500;
  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    await prisma.requestLog.createMany({
      data: rows.slice(start, start + BATCH_SIZE),
    });
  }

  const snapshots = await backfillSnapshots(options.days, now);
  const clients = new Set(rows.map((row) => row.clientId)).size;
  const errors = rows.filter((row) => row.status >= 400).length;

  console.log(
    `Generated ${rows.length} simulated requests across ${clients} clients ` +
      `over ${options.days} days (${errors} errors, ${(
        (errors / rows.length) *
        100
      ).toFixed(1)}%).`
  );
  console.log(`Backfilled ${snapshots} daily metric snapshots.`);
}

main()
  .catch((error) => {
    console.error("Traffic simulation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
