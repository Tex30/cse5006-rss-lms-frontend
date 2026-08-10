// Alert conditions computed from the current system state. Michael Teixeira.
//
// Alerts are derived on read rather than stored, because they describe the
// system as it is now — a stored alert would need invalidating the moment the
// condition cleared, and there is nothing here that needs an audit trail of
// having once been in a bad state.
import { prisma } from "@/lib/prisma";
import { ERROR_RATE_THRESHOLD } from "@/lib/metrics";

/** Requests slower than this suggest something is struggling. */
const SLOW_P95_MS = 1000;

/** Minimum requests in the window before an error rate is meaningful. */
const MIN_SAMPLE_FOR_ERROR_RATE = 10;

const STALE_FEED_DAYS = 7;

export type AlertSeverity = "error" | "warning" | "info";

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  detail: string;
}

export async function collectAlerts(): Promise<Alert[]> {
  const now = Date.now();
  const hourAgo = new Date(now - 60 * 60 * 1000);
  const staleBefore = new Date(now - STALE_FEED_DAYS * 24 * 60 * 60 * 1000);

  const [feeds, recentTotal, recentErrors, slowSample] = await Promise.all([
    prisma.feed.findMany({
      include: {
        _count: { select: { posts: true } },
        posts: { orderBy: { publishedAt: "desc" }, take: 1, select: { publishedAt: true } },
      },
    }),
    prisma.requestLog.count({ where: { createdAt: { gte: hourAgo } } }),
    prisma.requestLog.count({
      where: { createdAt: { gte: hourAgo }, status: { gte: 400 } },
    }),
    prisma.requestLog.findMany({
      where: { createdAt: { gte: hourAgo }, durationMs: { not: null } },
      select: { durationMs: true },
    }),
  ]);

  const alerts: Alert[] = [];

  // A feed with no posts publishes an empty channel — valid XML, but useless
  // to a subscriber, and usually a sign someone created it and stopped.
  for (const feed of feeds) {
    if (feed._count.posts === 0) {
      alerts.push({
        id: `empty-feed-${feed.id}`,
        severity: "warning",
        title: "Feed has no posts",
        detail: `"${feed.title}" publishes an empty channel. Subscribers receive nothing.`,
      });
      continue;
    }

    const lastPublished = feed.posts[0]?.publishedAt;
    if (lastPublished && lastPublished < staleBefore) {
      const days = Math.floor((now - lastPublished.getTime()) / (24 * 60 * 60 * 1000));
      alerts.push({
        id: `stale-feed-${feed.id}`,
        severity: "warning",
        title: "Feed is stale",
        detail: `"${feed.title}" has published nothing for ${days} days.`,
      });
    }
  }

  // Only meaningful once there's a reasonable sample — two failures out of
  // three requests is noise, not a trend.
  if (recentTotal >= MIN_SAMPLE_FOR_ERROR_RATE) {
    const rate = recentErrors / recentTotal;
    if (rate > ERROR_RATE_THRESHOLD) {
      alerts.push({
        id: "elevated-errors",
        severity: "error",
        title: "Elevated error rate",
        detail: `${recentErrors} of ${recentTotal} requests in the last hour failed (${(rate * 100).toFixed(1)}%).`,
      });
    }
  }

  const durations = slowSample
    .map((row) => row.durationMs ?? 0)
    .sort((a, b) => a - b);
  if (durations.length >= MIN_SAMPLE_FOR_ERROR_RATE) {
    const p95 = durations[Math.ceil(0.95 * durations.length) - 1];
    if (p95 > SLOW_P95_MS) {
      alerts.push({
        id: "slow-responses",
        severity: "warning",
        title: "Slow responses",
        detail: `95th percentile response time is ${p95} ms over the last hour.`,
      });
    }
  }

  if (alerts.length === 0) {
    alerts.push({
      id: "all-clear",
      severity: "info",
      title: "No active alerts",
      detail: "All feeds are publishing and the error rate is within threshold.",
    });
  }

  return alerts;
}
