// Operations dashboard — live view of the RSS Server. Michael Teixeira.
//
// Reads /api/metrics and /api/alerts and reports what the server is actually
// doing: how much traffic it is serving, to how many distinct clients, how fast
// and how often it fails. Everything shown is aggregated from the request log
// in the database, not counted in memory, so the figures survive a restart.
"use client";

import { useCallback, useEffect, useState } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";
import StatTile, { type Tone } from "@/components/dashboard/StatTile";
import ChartCard from "@/components/dashboard/ChartCard";
import BarList, { BarTable, type BarDatum } from "@/components/dashboard/BarList";
import HourlyRequestsChart from "@/components/dashboard/HourlyRequestsChart";
import AlertsPanel from "@/components/dashboard/AlertsPanel";
import FeedStatusTable from "@/components/dashboard/FeedStatusTable";
import RecentPosts from "@/components/dashboard/RecentPosts";
import {
  getAlerts,
  getMetrics,
  formatNumber,
  formatPercent,
  formatUptime,
  type AlertPayload,
  type Metrics,
} from "@/lib/metrics";

/** Matches ERROR_RATE_THRESHOLD in the API, which decides when errors alert. */
const ERROR_RATE_THRESHOLD = 0.05;

/** Above this the API is slow enough to be worth flagging on the tile. */
const SLOW_P95_MS = 1000;

const REFRESH_MS = 15000;

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [alerts, setAlerts] = useState<AlertPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [nextMetrics, nextAlerts] = await Promise.all([
        getMetrics(),
        getAlerts(),
      ]);
      setMetrics(nextMetrics);
      setAlerts(nextAlerts);
      setError(null);
      setUpdatedAt(new Date().toLocaleTimeString("en-AU"));
    } catch {
      // The previous figures stay on screen rather than being cleared: stale
      // data with a visible warning is more useful than an empty page.
      setError("Could not reach the RSS Server API");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Polling an external system is what Effects are for. The lint rule flags
    // any effect that transitively sets state; here that is the intent.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const totals = metrics?.totals;
  const errorTone: Tone = !totals
    ? "neutral"
    : totals.errorRate > ERROR_RATE_THRESHOLD
      ? "bad"
      : totals.errors > 0
        ? "warn"
        : "good";
  const latencyTone: Tone =
    totals?.p95DurationMs && totals.p95DurationMs > SLOW_P95_MS
      ? "warn"
      : "neutral";

  const simulatedClients = totals?.simulatedClients ?? 0;
  const problems = (alerts?.counts.error ?? 0) + (alerts?.counts.warning ?? 0);

  const feedBars: BarDatum[] =
    metrics?.requestsPerFeed.map((row) => ({
      key: row.feedId,
      label: row.title,
      value: row.count,
    })) ?? [];

  const clientBars: BarDatum[] =
    metrics?.requestsPerClient.map((row) => ({
      key: row.clientId,
      label: row.clientId,
      value: row.count,
      meta: `Last seen ${new Date(row.lastSeen).toLocaleString("en-AU")}`,
    })) ?? [];

  const pathBars: BarDatum[] =
    metrics?.requestsPerPath.map((row) => ({
      key: row.path,
      label: row.path,
      value: row.count,
    })) ?? [];

  const authorBars: BarDatum[] =
    metrics?.content.topAuthors.map((row) => ({
      key: row.author,
      label: row.author,
      value: row.count,
    })) ?? [];

  return (
    <>
      <Breadcrumbs />
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
            <p className="mt-2 max-w-2xl text-muted">
              Live operational view of the RSS Server, aggregated from the
              request log in the database. For a fixed period with an export,
              see the{" "}
              <a href="/reports" className="rounded text-accent hover:underline focus-ring">
                report
              </a>
              .
            </p>
          </div>
          <div className="text-right text-sm text-muted">
            <p aria-live="polite">
              {updatedAt ? `Updated ${updatedAt}` : "Loading…"}
            </p>
            <button
              type="button"
              onClick={load}
              className="mt-1 rounded-md border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-accent-soft focus-ring"
            >
              Refresh now
            </button>
          </div>
        </header>

        {loading && !metrics && (
          <p className="mt-10 text-muted">Collecting metrics…</p>
        )}

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4"
          >
            <p className="font-semibold text-foreground">{error}</p>
            <p className="mt-1 text-sm text-muted">
              {metrics
                ? "The figures below are from the last successful reading."
                : "The API container may be stopped. Try docker compose ps."}
            </p>
          </div>
        )}

        {metrics && totals && (
          <>
            {/* Health strip: the two questions asked before any of the numbers
                below mean anything — is it up, and is anything wrong? */}
            <section
              aria-label="Server health"
              className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-border bg-surface px-5 py-4"
            >
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`inline-block h-2.5 w-2.5 rounded-full ${
                    error ? "bg-red-500" : "bg-green-500"
                  }`}
                />
                <span className="font-semibold text-foreground">
                  {error ? "Unreachable" : "Operational"}
                </span>
              </span>
              <span className="text-sm text-muted">
                Database{" "}
                <span className="text-foreground">
                  {metrics.health.database}
                </span>
              </span>
              <span className="text-sm text-muted">
                Uptime{" "}
                <span className="text-foreground">
                  {formatUptime(metrics.health.uptimeSeconds)}
                </span>
              </span>
              <span className="text-sm text-muted">
                {problems === 0 ? (
                  <span className="text-foreground">No active alerts</span>
                ) : (
                  <span className="font-medium text-amber-600 dark:text-amber-400">
                    {problems} active {problems === 1 ? "alert" : "alerts"}
                  </span>
                )}
              </span>
            </section>

            <section aria-label="Key figures" className="mt-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <StatTile
                  label="Total requests"
                  value={formatNumber(totals.requests)}
                  hint="Since the log began"
                />
                <StatTile
                  label="Last 24 hours"
                  value={formatNumber(totals.requestsLast24h)}
                  hint="Rolling window"
                />
                <StatTile
                  label="Unique clients"
                  value={formatNumber(totals.uniqueClients)}
                  hint={
                    simulatedClients > 0
                      ? `${simulatedClients} simulated`
                      : "Identified by hashed fingerprint"
                  }
                />
                <StatTile
                  label="Error rate"
                  value={formatPercent(totals.errorRate)}
                  hint={`${formatNumber(totals.errors)} responses of 400 or above`}
                  tone={errorTone}
                />
                <StatTile
                  label="Average response"
                  value={
                    totals.avgDurationMs === null
                      ? "—"
                      : `${totals.avgDurationMs} ms`
                  }
                  hint="Handler time, last 24 hours"
                />
                <StatTile
                  label="95th percentile"
                  value={
                    totals.p95DurationMs === null
                      ? "—"
                      : `${totals.p95DurationMs} ms`
                  }
                  hint="19 in 20 requests are faster"
                  tone={latencyTone}
                />
                <StatTile
                  label="Feeds"
                  value={formatNumber(totals.feeds)}
                  hint="Published channels"
                />
                <StatTile
                  label="Posts"
                  value={formatNumber(totals.posts)}
                  hint="Items across all feeds"
                />
              </div>
            </section>

            <section aria-label="Traffic" className="mt-4">
              <ChartCard
                title="Requests over the last 24 hours"
                subtitle="Hourly, split by outcome. Failed requests are drawn at a minimum height so a single failure stays visible; exact counts are in the table."
                legend={[
                  { label: "Successful", color: "var(--chart-series)" },
                  { label: "Failed", color: "var(--chart-error)" },
                ]}
                table={
                  <>
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                        <th scope="col" className="pb-2 pr-3 font-medium">
                          Hour
                        </th>
                        <th scope="col" className="pb-2 pr-3 text-right font-medium">
                          Requests
                        </th>
                        <th scope="col" className="pb-2 text-right font-medium">
                          Failed
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.requestsOverTime.map((bucket) => (
                        <tr
                          key={bucket.hour}
                          className="border-b border-border last:border-0"
                        >
                          <th
                            scope="row"
                            className="py-2 pr-3 text-left font-normal text-foreground"
                          >
                            {new Date(bucket.hour).toLocaleString("en-AU", {
                              hour: "numeric",
                              hour12: true,
                              day: "numeric",
                              month: "short",
                            })}
                          </th>
                          <td className="py-2 pr-3 text-right tabular-nums text-foreground">
                            {bucket.count.toLocaleString("en-AU")}
                          </td>
                          <td className="py-2 text-right tabular-nums text-foreground">
                            {bucket.errors}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </>
                }
              >
                <HourlyRequestsChart data={metrics.requestsOverTime} />
              </ChartCard>
            </section>

            {/* Two explicit columns rather than a flowing grid: the cards have
                very different heights, and letting them flow leaves a column
                of dead space under the shortest one. */}
            <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
              <div className="space-y-4">
                <ChartCard
                  title="Requests per feed"
                  subtitle="Which channels subscribers actually read."
                  table={<BarTable data={feedBars} categoryHeading="Feed" />}
                >
                  <BarList
                    data={feedBars}
                    emptyMessage="No feed-scoped requests yet."
                  />
                </ChartCard>

                <ChartCard
                  title="Posts per author"
                  subtitle="Who is publishing into the feeds."
                  table={
                    <BarTable
                      data={authorBars}
                      categoryHeading="Author"
                      valueHeading="Posts"
                    />
                  }
                >
                  <BarList
                    data={authorBars}
                    unit="posts"
                    emptyMessage="No posts published yet."
                  />
                </ChartCard>
              </div>

              <ChartCard
                title="Requests per endpoint"
                subtitle="Where the load falls across the API."
                table={<BarTable data={pathBars} categoryHeading="Endpoint" />}
              >
                <BarList data={pathBars} />
              </ChartCard>
            </div>

            <ChartCard
              title="Busiest clients"
              subtitle="Top ten callers, identified by a hashed fingerprint rather than a stored IP address."
              table={<BarTable data={clientBars} categoryHeading="Client" />}
              className="mt-4"
            >
              <BarList data={clientBars} />
            </ChartCard>

            <section
              aria-label="Content and alerts"
              className="mt-4 grid items-start gap-4 lg:grid-cols-2"
            >
              <div className="space-y-4">
                <AlertsPanel alerts={alerts?.alerts ?? []} />
                <RecentPosts posts={metrics.content.recentPosts} />
              </div>
              <FeedStatusTable feeds={metrics.feedStatus} />
            </section>

            {simulatedClients > 0 && (
              <p className="mt-4 text-xs text-muted">
                This deployment includes generated request history so the
                dashboard has data to aggregate. Simulated callers are recorded
                with a{" "}
                <code className="rounded bg-accent-soft px-1 py-0.5 text-accent">
                  sim_
                </code>{" "}
                client prefix and can be removed with{" "}
                <code className="rounded bg-accent-soft px-1 py-0.5 text-accent">
                  npm run simulate -- --clear
                </code>
                .
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}
