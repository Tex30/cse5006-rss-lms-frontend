// Period reporting over the request log. Michael Teixeira.
//
// Distinct from lib/metrics.ts on purpose. Metrics answer "what is happening
// right now" and are read every few seconds by a live dashboard. A report
// answers "what happened over this period, and how does it compare with the
// period before" — which needs a fixed window, day-level grouping, and a prior
// period to compare against.
import { prisma } from "@/lib/prisma";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface PeriodTotals {
  requests: number;
  errors: number;
  errorRate: number;
  uniqueClients: number;
  avgDurationMs: number | null;
  p95DurationMs: number | null;
  postsPublished: number;
}

export interface DailyRow {
  date: string;
  requests: number;
  errors: number;
  uniqueClients: number;
  avgDurationMs: number | null;
}

export interface Report {
  period: { start: string; end: string; days: number };
  previousPeriod: { start: string; end: string };
  totals: PeriodTotals;
  previous: PeriodTotals;
  /** Percentage change against the previous period; null when it had no data. */
  change: {
    requests: number | null;
    errors: number | null;
    uniqueClients: number | null;
    avgDurationMs: number | null;
  };
  daily: DailyRow[];
  perFeed: { title: string; requests: number; posts: number }[];
  perEndpoint: { path: string; requests: number; errors: number }[];
  generatedAt: string;
}

/** Nearest-rank percentile over a sorted array. */
function percentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) return null;
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(rank, sorted.length) - 1];
}

function percentageChange(current: number, previous: number): number | null {
  // A change from zero is not a percentage — it is a start. Reporting
  // "+infinity%" or "+100%" there would be inventing a figure.
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

/** Local calendar date (not UTC) so a report reads in the viewer's own days. */
function dateKey(value: Date): string {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface LogRow {
  createdAt: Date;
  clientId: string;
  status: number;
  durationMs: number | null;
  feedId: string | null;
  path: string;
}

function summarise(rows: LogRow[], postsPublished: number): PeriodTotals {
  const durations = rows
    .filter((row) => row.durationMs !== null)
    .map((row) => row.durationMs as number)
    .sort((a, b) => a - b);
  const errors = rows.filter((row) => row.status >= 400).length;

  return {
    requests: rows.length,
    errors,
    errorRate: rows.length > 0 ? errors / rows.length : 0,
    uniqueClients: new Set(rows.map((row) => row.clientId)).size,
    avgDurationMs:
      durations.length > 0
        ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
        : null,
    p95DurationMs: percentile(durations, 95),
    postsPublished,
  };
}

export async function collectReport(days: number): Promise<Report> {
  const end = new Date();
  const start = new Date(end.getTime() - days * DAY_MS);
  const previousStart = new Date(start.getTime() - days * DAY_MS);

  // One query covering both periods, split in code. Grouping per day *and* per
  // client in SQL would need a query per day; at this row count a single read
  // is simpler and exact. Past a few hundred thousand rows this would move to
  // a grouped SQL query with a date_trunc.
  const [rows, feeds, currentPosts, previousPosts] = await Promise.all([
    prisma.requestLog.findMany({
      where: { createdAt: { gte: previousStart } },
      select: {
        createdAt: true,
        clientId: true,
        status: true,
        durationMs: true,
        feedId: true,
        path: true,
      },
    }),
    prisma.feed.findMany({ select: { id: true, title: true } }),
    prisma.post.count({ where: { publishedAt: { gte: start, lte: end } } }),
    prisma.post.count({
      where: { publishedAt: { gte: previousStart, lt: start } },
    }),
  ]);

  const currentRows = rows.filter((row) => row.createdAt >= start);
  const previousRows = rows.filter((row) => row.createdAt < start);

  const totals = summarise(currentRows, currentPosts);
  const previous = summarise(previousRows, previousPosts);

  // Every day in the window is seeded first, so a day with no traffic appears
  // as a zero row rather than vanishing from the report.
  const daily = new Map<string, { rows: LogRow[] }>();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    daily.set(dateKey(new Date(end.getTime() - offset * DAY_MS)), { rows: [] });
  }
  for (const row of currentRows) {
    daily.get(dateKey(row.createdAt))?.rows.push(row);
  }

  const perFeedCounts = new Map<string, number>();
  const perEndpoint = new Map<string, { requests: number; errors: number }>();

  for (const row of currentRows) {
    if (row.feedId) {
      perFeedCounts.set(row.feedId, (perFeedCounts.get(row.feedId) ?? 0) + 1);
    }
    const endpoint = perEndpoint.get(row.path) ?? { requests: 0, errors: 0 };
    endpoint.requests += 1;
    if (row.status >= 400) endpoint.errors += 1;
    perEndpoint.set(row.path, endpoint);
  }

  const postsPerFeed = await prisma.post.groupBy({
    by: ["feedId"],
    _count: { feedId: true },
  });
  const postCounts = new Map(
    postsPerFeed.map((row) => [row.feedId, row._count.feedId])
  );

  return {
    period: { start: start.toISOString(), end: end.toISOString(), days },
    previousPeriod: {
      start: previousStart.toISOString(),
      end: start.toISOString(),
    },
    totals,
    previous,
    change: {
      requests: percentageChange(totals.requests, previous.requests),
      errors: percentageChange(totals.errors, previous.errors),
      uniqueClients: percentageChange(
        totals.uniqueClients,
        previous.uniqueClients
      ),
      avgDurationMs:
        totals.avgDurationMs !== null && previous.avgDurationMs !== null
          ? percentageChange(totals.avgDurationMs, previous.avgDurationMs)
          : null,
    },
    daily: [...daily.entries()].map(([date, bucket]) => {
      const durations = bucket.rows
        .filter((row) => row.durationMs !== null)
        .map((row) => row.durationMs as number);
      return {
        date,
        requests: bucket.rows.length,
        errors: bucket.rows.filter((row) => row.status >= 400).length,
        uniqueClients: new Set(bucket.rows.map((row) => row.clientId)).size,
        avgDurationMs:
          durations.length > 0
            ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
            : null,
      };
    }),
    perFeed: feeds
      .map((feed) => ({
        title: feed.title,
        requests: perFeedCounts.get(feed.id) ?? 0,
        posts: postCounts.get(feed.id) ?? 0,
      }))
      .sort((a, b) => b.requests - a.requests),
    perEndpoint: [...perEndpoint.entries()]
      .map(([path, value]) => ({ path, ...value }))
      .sort((a, b) => b.requests - a.requests),
    generatedAt: new Date().toISOString(),
  };
}

/**
 * The daily breakdown as CSV — the one table in the report that is a genuine
 * time series, and the one worth opening in a spreadsheet. Mixing the per-feed
 * and per-endpoint tables into the same file would produce something that is
 * not valid CSV for any reader.
 */
export function reportToCsv(report: Report): string {
  const escape = (value: string | number | null): string => {
    if (value === null) return "";
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const header = [
    "date",
    "requests",
    "errors",
    "error_rate",
    "unique_clients",
    "avg_duration_ms",
  ];

  const lines = [
    header.join(","),
    ...report.daily.map((row) =>
      [
        escape(row.date),
        escape(row.requests),
        escape(row.errors),
        escape(row.requests > 0 ? (row.errors / row.requests).toFixed(4) : "0"),
        escape(row.uniqueClients),
        escape(row.avgDurationMs),
      ].join(",")
    ),
  ];

  return `${lines.join("\r\n")}\r\n`;
}
