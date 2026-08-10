// Data access for dashboard metrics and alerts. Michael Teixeira.
//
// Mirrors lib/posts.ts: the dashboard calls these functions and never builds a
// URL itself, so if the metrics endpoints move or change shape only this file
// needs editing.

export interface FeedStatus {
  id: string;
  title: string;
  postCount: number;
  requestCount: number;
  lastPublishedAt: string | null;
  status: "healthy" | "stale" | "empty";
}

export interface Metrics {
  health: { database: string; uptimeSeconds: number };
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
    recentPosts: {
      id: string;
      title: string;
      author: string;
      publishedAt: string;
    }[];
  };
  generatedAt: string;
}

export type AlertSeverity = "error" | "warning" | "info";

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
}

export interface AlertPayload {
  alerts: Alert[];
  counts: { error: number; warning: number };
  generatedAt: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4080";

/**
 * Unlike the read helpers in lib/posts.ts, these throw rather than returning
 * an empty result. A dashboard showing zeroes when the API is unreachable is
 * worse than one saying it cannot reach the API — the whole point of the page
 * is to report the truth about the system.
 */
async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`${path} responded ${res.status}`);
  return (await res.json()) as T;
}

export async function getMetrics(): Promise<Metrics> {
  return getJson<Metrics>("/api/metrics");
}

export async function getAlerts(): Promise<AlertPayload> {
  return getJson<AlertPayload>("/api/alerts");
}

/** Rounds to one decimal place, but drops a trailing ".0". */
export function formatPercent(ratio: number): string {
  const percent = ratio * 100;
  return `${percent < 10 ? percent.toFixed(1).replace(/\.0$/, "") : Math.round(percent)}%`;
}

export function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-AU");
}
