// FeedList — card/list layout toggle over a set of posts. Michael Teixeira.
"use client";

import Link from "next/link";
import PostCard from "@/components/PostCard";
import { usePreferences } from "@/context/PreferencesContext";
import type { Post } from "@/lib/posts";

export default function FeedList({ posts }: { posts: Post[] }) {
  const { feedLayout, setFeedLayout } = usePreferences();

  // An empty list means either the database has no posts or the API is
  // unreachable. Saying so beats rendering a blank page that looks broken.
  if (posts.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <p className="font-medium text-foreground">No posts to show</p>
        <p className="mt-1 text-sm text-muted">
          The database is empty, or the RSS Server could not be reached. Check
          the API is running with <code>docker compose ps</code>, or view{" "}
          <Link href="/status" className="rounded text-accent hover:underline focus-ring">
            server status
          </Link>
          .
        </p>
      </div>
    );
  }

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
          <PostCard key={post.id} post={post} layout={feedLayout} />
        ))}
      </div>
    </div>
  );
}
