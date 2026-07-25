"use client";

import PostCard from "@/components/PostCard";
import { usePreferences } from "@/context/PreferencesContext";
import type { Post } from "@/data/posts";

/**
 * Client component so it can read the shared feedLayout preference — the
 * page itself (app/feeds/page.tsx) stays a server component and just passes
 * the already-loaded posts down as props.
 */
export default function FeedList({ posts }: { posts: Post[] }) {
  const { feedLayout, setFeedLayout } = usePreferences();

  return (
    <div>
      <div className="mb-4 flex items-center justify-end gap-2">
        <span id="feed-layout-label" className="text-xs font-medium text-muted">
          View
        </span>
        <div
          role="group"
          aria-labelledby="feed-layout-label"
          className="inline-flex rounded-md border border-border p-0.5"
        >
          <button
            type="button"
            aria-pressed={feedLayout === "card"}
            onClick={() => setFeedLayout("card")}
            className={`rounded px-3 py-1 text-xs font-medium focus-ring ${
              feedLayout === "card"
                ? "bg-accent text-accent-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            Cards
          </button>
          <button
            type="button"
            aria-pressed={feedLayout === "list"}
            onClick={() => setFeedLayout("list")}
            className={`rounded px-3 py-1 text-xs font-medium focus-ring ${
              feedLayout === "list"
                ? "bg-accent text-accent-foreground"
                : "text-muted hover:text-foreground"
            }`}
          >
            List
          </button>
        </div>
      </div>

      <div
        className={
          feedLayout === "card"
            ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            : "flex flex-col gap-3"
        }
      >
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} layout={feedLayout} />
        ))}
      </div>
    </div>
  );
}
