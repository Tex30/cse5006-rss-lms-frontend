import Link from "next/link";
import type { Post } from "@/data/posts";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function PostCard({
  post,
  layout = "card",
}: {
  post: Post;
  layout?: "card" | "list";
}) {
  const isList = layout === "list";

  return (
    <article
      className={`rounded-lg border border-border bg-surface p-4 transition-colors hover:border-accent ${
        isList ? "flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between" : ""
      }`}
    >
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-accent">
          {post.category}
        </p>
        <h3 className="mt-1 text-lg font-semibold text-foreground">
          <Link href={`/feeds/${post.slug}`} className="rounded hover:underline focus-ring">
            {post.title}
          </Link>
        </h3>
        {!isList && <p className="mt-2 text-sm text-muted">{post.summary}</p>}
      </div>
      <div className={isList ? "shrink-0 text-right" : "mt-3 flex items-center justify-between"}>
        <time dateTime={post.date} className="text-xs text-muted">
          {formatDate(post.date)}
        </time>
        {!isList && (
          <Link
            href={`/feeds/${post.slug}`}
            className="rounded text-sm font-medium text-accent hover:underline focus-ring"
          >
            Read more →
          </Link>
        )}
      </div>
    </article>
  );
}
