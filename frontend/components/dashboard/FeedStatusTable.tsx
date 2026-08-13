// Per-feed health. Michael Teixeira.
//
// This is the content half of the dashboard rather than the traffic half: it
// reports on what the feeds are actually publishing, which is the thing an RSS
// server exists to do. A feed can be serving thousands of requests and still be
// broken, if what it serves is an empty channel.
import type { FeedStatus } from "@/lib/metrics";

const STATUS: Record<
  FeedStatus["status"],
  { label: string; color: string; description: string }
> = {
  healthy: {
    label: "Healthy",
    color: "var(--chart-good)",
    description: "Publishing recently",
  },
  stale: {
    label: "Stale",
    color: "var(--chart-warning)",
    description: "Nothing published for over a week",
  },
  empty: {
    label: "Empty",
    color: "var(--chart-error)",
    description: "No posts to publish",
  },
};

function formatDate(iso: string | null): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function FeedStatusTable({ feeds }: { feeds: FeedStatus[] }) {
  return (
    <section className="rounded-lg border border-border bg-surface p-5">
      <h2 className="font-semibold text-foreground">Feed health</h2>
      <p className="mt-0.5 text-xs text-muted">
        What each channel is publishing, and how much traffic it draws.
      </p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <th scope="col" className="pb-2 pr-3 font-medium">
                Feed
              </th>
              <th scope="col" className="pb-2 pr-3 font-medium">
                Status
              </th>
              <th scope="col" className="pb-2 pr-3 text-right font-medium">
                Posts
              </th>
              <th scope="col" className="pb-2 pr-3 text-right font-medium">
                Requests
              </th>
              <th scope="col" className="pb-2 text-right font-medium">
                Last published
              </th>
            </tr>
          </thead>
          <tbody>
            {feeds.map((feed) => {
              const status = STATUS[feed.status];
              return (
                <tr key={feed.id} className="border-b border-border last:border-0">
                  <th scope="row" className="py-2.5 pr-3 text-left font-medium text-foreground">
                    {feed.title}
                  </th>
                  <td className="py-2.5 pr-3">
                    <span className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="inline-block h-2 w-2 shrink-0 rounded-full"
                        style={{ background: status.color }}
                      />
                      <span className="text-foreground" title={status.description}>
                        {status.label}
                      </span>
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-foreground">
                    {feed.postCount}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-foreground">
                    {feed.requestCount.toLocaleString("en-AU")}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-muted">
                    {formatDate(feed.lastPublishedAt)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
