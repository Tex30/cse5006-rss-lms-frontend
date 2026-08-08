// Feeds page — lists all posts via FeedList. Michael Teixeira.
import type { Metadata } from "next";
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
          Sample content standing in for live RSS items — Assessment 2 wires
          this page up to a real feed without changing how it&apos;s rendered.
        </p>
        <div className="mt-6">
          <FeedList posts={posts} />
        </div>
      </div>
    </>
  );
}
