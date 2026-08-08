// Server status — surfaces the /health and /count endpoints in the UI. Michael Teixeira.
"use client";

import { useCallback, useEffect, useState } from "react";
import Breadcrumbs from "@/components/Breadcrumbs";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4080";

interface Health {
  status: string;
  database: string;
  uptimeSeconds: number;
  responseTimeMs?: number;
}

interface Stats {
  totalRequests: number;
  requestsLast24h: number;
  requestsByPath: { path: string; count: number }[];
  feedStatistics: { feeds: number; posts: number };
}

function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m ${seconds % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export default function StatusPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // No state is set before the first await, so this is safe to call straight
  // from an effect and from the polling interval.
  const load = useCallback(async () => {
    try {
      const [healthRes, statsRes] = await Promise.all([
        fetch(`${API_URL}/health`, { cache: "no-store" }),
        fetch(`${API_URL}/count`, { cache: "no-store" }),
      ]);
      setHealth(await healthRes.json());
      setStats(await statsRes.json());
      setError(null);
    } catch {
      setError("Could not reach the RSS Server");
      setHealth(null);
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Polling the server's status endpoints is a genuine subscription to an
    // external system, which is what Effects are for. The lint rule flags any
    // effect that transitively sets state; here that's unavoidable and intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [load]);

  const healthy = health?.status === "healthy";

  return (
    <>
      <Breadcrumbs />
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold text-foreground">Server status</h1>
        <p className="mt-2 text-muted">
          Live output from the RSS Server&apos;s operational endpoints,{" "}
          <code className="rounded bg-accent-soft px-1 py-0.5 text-sm text-accent">
            /health
          </code>{" "}
          and{" "}
          <code className="rounded bg-accent-soft px-1 py-0.5 text-sm text-accent">
            /count
          </code>
          . Refreshes every 10 seconds.
        </p>

        {loading && !health && <p className="mt-8 text-muted">Checking…</p>}

        {error && (
          <div
            role="alert"
            className="mt-8 rounded-lg border border-red-500/40 bg-red-500/10 p-4"
          >
            <p className="font-semibold text-foreground">{error}</p>
            <p className="mt-1 text-sm text-muted">
              The API container may be stopped. Try <code>docker compose ps</code>.
            </p>
          </div>
        )}

        {health && (
          <section className="mt-8 rounded-lg border border-border bg-surface p-5">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`inline-block h-3 w-3 rounded-full ${
                  healthy ? "bg-green-500" : "bg-red-500"
                }`}
              />
              <h2 className="text-lg font-semibold text-foreground">
                {healthy ? "Healthy" : "Unhealthy"}
              </h2>
            </div>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">Database</dt>
              <dd className="text-foreground">{health.database}</dd>
              <dt className="text-muted">Uptime</dt>
              <dd className="text-foreground">
                {formatUptime(health.uptimeSeconds)}
              </dd>
              {health.responseTimeMs !== undefined && (
                <>
                  <dt className="text-muted">Response time</dt>
                  <dd className="text-foreground">{health.responseTimeMs} ms</dd>
                </>
              )}
            </dl>
          </section>
        )}

        {stats && (
          <section className="mt-4 rounded-lg border border-border bg-surface p-5">
            <h2 className="text-lg font-semibold text-foreground">Usage</h2>
            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: "Total requests", value: stats.totalRequests },
                { label: "Last 24h", value: stats.requestsLast24h },
                { label: "Feeds", value: stats.feedStatistics.feeds },
                { label: "Posts", value: stats.feedStatistics.posts },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl font-bold text-accent">{stat.value}</p>
                  <p className="text-xs text-muted">{stat.label}</p>
                </div>
              ))}
            </div>

            <h3 className="mt-6 text-sm font-semibold text-foreground">
              Requests by endpoint
            </h3>
            <ul className="mt-2 space-y-1 text-sm">
              {stats.requestsByPath.map((row) => (
                <li key={row.path} className="flex justify-between">
                  <code className="text-muted">{row.path}</code>
                  <span className="font-medium text-foreground">{row.count}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
