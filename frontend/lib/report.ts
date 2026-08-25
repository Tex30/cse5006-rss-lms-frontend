// Data access for the period report. Michael Teixeira.
//
// Kept separate from lib/metrics.ts because the two answer different
// questions: metrics are the live state, a report is a fixed window compared
// against the one before it.

import { apiBaseUrl, browserBaseUrl } from "@/lib/api-url";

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

const API_URL = apiBaseUrl();

export async function getReport(days: number): Promise<Report> {
  const res = await fetch(`${API_URL}/api/report?days=${days}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`/api/report responded ${res.status}`);
  return (await res.json()) as Report;
}

/** The API builds the CSV; the browser only needs to be pointed at it. */
export function csvUrl(days: number): string {
  // An href the browser follows, so never the internal Docker address.
  return `${browserBaseUrl()}/api/report?days=${days}&format=csv`;
}

export function formatChange(change: number | null): string {
  if (change === null) return "no prior data";
  const rounded = Math.abs(change) < 10 ? change.toFixed(1) : Math.round(change);
  return `${change >= 0 ? "+" : ""}${rounded}%`;
}
