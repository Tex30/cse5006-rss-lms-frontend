// The five most recent published items. Michael Teixeira.
//
// Telemetry says the server is answering; this says what it is answering with.
// A dashboard for an RSS server that never shows the content is only half a
// dashboard.
import Link from "next/link";
import type { Metrics } from "@/lib/metrics";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
  });
}

export default function RecentPosts({
  posts,
}: {
  posts: Metrics["content"]["recentPosts"];
}) {
  return (
    <section className="rounded-lg border border-border bg-surface p-5">
      <h3 className="font-semibold text-foreground">Latest published</h3>
      <p className="mt-0.5 text-xs text-muted">
        The most recent items across every feed.
      </p>

      {posts.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Nothing published yet.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {posts.map((post) => (
            <li key={post.id} className="border-b border-border pb-3 last:border-0 last:pb-0">
              <Link
                href={`/feeds/${post.id}`}
                className="rounded text-sm font-medium text-foreground hover:text-accent hover:underline focus-ring"
              >
                {post.title}
              </Link>
              <p className="mt-0.5 text-xs text-muted">
                {post.author} · {formatDate(post.publishedAt)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
