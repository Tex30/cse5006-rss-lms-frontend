// Feeds page — lists all posts via FeedList. Michael Teixeira.
import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import FeedList from "@/components/FeedList";
import { getAllPosts } from "@/lib/posts";

export const metadata: Metadata = { title: "Feeds" };

// Content comes from the database at request time, not from a build-time array.
export const dynamic = "force-dynamic";

export default async function FeedsPage() {
  const posts = await getAllPosts();

  return (
    <>
      <Breadcrumbs />
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-bold text-foreground">Feeds</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Served from the PostgreSQL database through the RSS Server API. The
          same content is published as an RSS 2.0 feed, which the{" "}
          <Link href="/rss-client" className="rounded text-accent hover:underline focus-ring">
            RSS Client
          </Link>{" "}
          consumes.
        </p>
        <div className="mt-6">
          <FeedList posts={posts} />
        </div>
      </div>
    </>
  );
}
