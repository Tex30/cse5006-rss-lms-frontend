// Period report — a fixed window, compared against the one before it.
// Michael Teixeira.
//
// Deliberately not the dashboard. The dashboard answers "what is happening
// right now" and refreshes itself every fifteen seconds; this answers "what
// happened over the last N days, and is that better or worse than before".
// A report is read once, so it is table-first and exportable rather than live.
"use client";

import { useCallback, useEffect, useState } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";
import StatTile, { type Tone } from "@/components/dashboard/StatTile";
import ChartCard from "@/components/dashboard/ChartCard";
import BarList, { BarTable, type BarDatum } from "@/components/dashboard/BarList";
import { csvUrl, formatChange, getReport, type Report } from "@/lib/report";

const PERIODS = [7, 14, 30];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDay(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** More of this measure is worse, so a rise is reported as a bad change. */
function inverseTone(change: number | null): Tone {
  if (change === null || change === 0) return "neutral";
  return change > 0 ? "bad" : "good";
}

/** More of this measure is better. */
function directTone(change: number | null): Tone {
  if (change === null || change === 0) return "neutral";
  return change > 0 ? "good" : "neutral";
}

export default function ReportsPage() {
  const [days, setDays] = useState(7);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (period: number) => {
    setLoading(true);
    try {
      setReport(await getReport(period));
      setError(null);
    } catch {
      setError("Could not build the report");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetching from the API is a genuine external subscription; the lint rule
    // flags any effect that transitively sets state, which is the intent here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(days);
  }, [load, days]);

  const dailyBars: BarDatum[] =
    report?.daily.map((row) => ({
      key: row.date,
      label: formatDay(row.date),
      value: row.requests,
    })) ?? [];

  const feedBars: BarDatum[] =
    report?.perFeed.map((row) => ({
      key: row.title,
      label: row.title,
      value: row.requests,
      meta: `${row.posts} posts published`,
    })) ?? [];

  return (
    <>
      <Breadcrumbs />
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <header>
          <h1 className="text-3xl font-bold text-foreground">Report</h1>
          <p className="mt-2 max-w-2xl text-muted">
            A summary of a fixed period, measured against the period immediately
            before it. For the live view, see the{" "}
            <a href="/dashboard" className="rounded text-accent hover:underline focus-ring">
              dashboard
            </a>
            .
          </p>
        </header>

        {/* Filters in one row above everything they scope, so every figure on
            the page always describes the same window. */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted">Period</span>
            <div className="flex gap-1" role="group" aria-label="Reporting period">
              {PERIODS.map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setDays(period)}
                  aria-pressed={days === period}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium focus-ring ${
                    days === period
                      ? "bg-accent-soft text-accent"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  Last {period} days
                </button>
              ))}
            </div>
          </div>

          <a
            href={csvUrl(days)}
            className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent-soft focus-ring"
          >
            Download CSV
          </a>
        </div>

        {error && (
          <div role="alert" className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4">
            <p className="font-semibold text-foreground">{error}</p>
            <p className="mt-1 text-sm text-muted">
              The API container may be stopped. Try docker compose ps.
            </p>
          </div>
        )}

        {loading && !report && <p className="mt-8 text-muted">Building report…</p>}

        {report && (
          // Held at reduced opacity while a new period loads, so the page keeps
          // its shape instead of collapsing to a skeleton and jumping back.
          <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <p className="mt-6 text-sm text-muted">
              {formatDate(report.period.start)} — {formatDate(report.period.end)},
              compared with {formatDate(report.previousPeriod.start)} —{" "}
              {formatDate(report.previousPeriod.end)}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <StatTile
                label="Requests"
                value={report.totals.requests.toLocaleString("en-AU")}
                delta={formatChange(report.change.requests)}
                deltaTone={directTone(report.change.requests)}
                hint="Served in the period"
              />
              <StatTile
                label="Unique clients"
                value={report.totals.uniqueClients.toLocaleString("en-AU")}
                delta={formatChange(report.change.uniqueClients)}
                deltaTone={directTone(report.change.uniqueClients)}
                hint="Distinct callers"
              />
              <StatTile
                label="Errors"
                value={report.totals.errors.toLocaleString("en-AU")}
                delta={formatChange(report.change.errors)}
                deltaTone={inverseTone(report.change.errors)}
                hint={`${(report.totals.errorRate * 100).toFixed(2)}% of requests`}
                tone={report.totals.errors > 0 ? "warn" : "good"}
              />
              <StatTile
                label="Average response"
                value={
                  report.totals.avgDurationMs === null
                    ? "—"
                    : `${report.totals.avgDurationMs} ms`
                }
                delta={formatChange(report.change.avgDurationMs)}
                deltaTone={inverseTone(report.change.avgDurationMs)}
                hint={
                  report.totals.p95DurationMs === null
                    ? "No timing recorded"
                    : `95th percentile ${report.totals.p95DurationMs} ms`
                }
              />
            </div>

            <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
              <ChartCard
                title="Requests per day"
                subtitle="Every day in the period, including days with no traffic."
                table={
                  <>
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                        <th scope="col" className="pb-2 pr-3 font-medium">Date</th>
                        <th scope="col" className="pb-2 pr-3 text-right font-medium">Requests</th>
                        <th scope="col" className="pb-2 pr-3 text-right font-medium">Errors</th>
                        <th scope="col" className="pb-2 pr-3 text-right font-medium">Clients</th>
                        <th scope="col" className="pb-2 text-right font-medium">Avg ms</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.daily.map((row) => (
                        <tr key={row.date} className="border-b border-border last:border-0">
                          <th scope="row" className="py-2 pr-3 text-left font-normal text-foreground">
                            {formatDay(row.date)}
                          </th>
                          <td className="py-2 pr-3 text-right tabular-nums text-foreground">
                            {row.requests.toLocaleString("en-AU")}
                          </td>
                          <td className="py-2 pr-3 text-right tabular-nums text-foreground">
                            {row.errors}
                          </td>
                          <td className="py-2 pr-3 text-right tabular-nums text-foreground">
                            {row.uniqueClients}
                          </td>
                          <td className="py-2 text-right tabular-nums text-foreground">
                            {row.avgDurationMs ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </>
                }
              >
                <BarList data={dailyBars} />
              </ChartCard>

              <ChartCard
                title="Requests per feed"
                subtitle="Which channels drew traffic in the period."
                table={<BarTable data={feedBars} categoryHeading="Feed" />}
              >
                <BarList data={feedBars} emptyMessage="No feed-scoped requests." />
              </ChartCard>
            </div>

            <section className="mt-4 rounded-lg border border-border bg-surface p-5">
              <h3 className="font-semibold text-foreground">Endpoints</h3>
              <p className="mt-0.5 text-xs text-muted">
                Traffic and failures per route over the period.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                      <th scope="col" className="pb-2 pr-3 font-medium">Endpoint</th>
                      <th scope="col" className="pb-2 pr-3 text-right font-medium">Requests</th>
                      <th scope="col" className="pb-2 pr-3 text-right font-medium">Errors</th>
                      <th scope="col" className="pb-2 text-right font-medium">Error rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.perEndpoint.map((row) => (
                      <tr key={row.path} className="border-b border-border last:border-0">
                        <th scope="row" className="py-2 pr-3 text-left font-normal text-foreground">
                          <code>{row.path}</code>
                        </th>
                        <td className="py-2 pr-3 text-right tabular-nums text-foreground">
                          {row.requests.toLocaleString("en-AU")}
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums text-foreground">
                          {row.errors}
                        </td>
                        <td className="py-2 text-right tabular-nums text-foreground">
                          {row.requests > 0
                            ? `${((row.errors / row.requests) * 100).toFixed(1)}%`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <p className="mt-4 text-xs text-muted">
              Posts published in this period: {report.totals.postsPublished}.
              Report generated {new Date(report.generatedAt).toLocaleString("en-AU")}.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
