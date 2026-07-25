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
      className={`overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-accent ${
        isList ? "flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between" : ""
      }`}
    >
      {!isList && (
        // eslint-disable-next-line @next/next/no-img-element -- placeholder sample content from an external seed URL, not a local optimisable asset
        <img
          src={post.imageUrl}
          alt=""
          className="h-40 w-full object-cover"
        />
      )}
      <div className={isList ? "flex items-center gap-3" : "p-4"}>
        {isList && (
          // eslint-disable-next-line @next/next/no-img-element -- placeholder sample content from an external seed URL, not a local optimisable asset
          <img
            src={post.imageUrl}
            alt=""
            className="h-12 w-16 shrink-0 rounded object-cover"
          />
        )}
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-accent">
            {post.category}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-foreground">
            <Link href={`/feeds/${post.id}`} className="rounded hover:underline focus-ring">
              {post.title}
            </Link>
          </h3>
          {!isList && <p className="mt-2 text-sm text-muted">{post.summary}</p>}
        </div>
      </div>
      <div className={isList ? "shrink-0 text-right" : "flex items-center justify-between px-4 pb-4"}>
        <time dateTime={post.date} className="text-xs text-muted">
          {formatDate(post.date)}
        </time>
        {!isList && (
          <Link
            href={`/feeds/${post.id}`}
            className="rounded text-sm font-medium text-accent hover:underline focus-ring"
          >
            Read more →
          </Link>
        )}
      </div>
    </article>
  );
}
