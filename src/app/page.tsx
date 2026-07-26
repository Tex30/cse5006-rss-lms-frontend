// Home page — intro, latest posts, RSS-to-LMS workflow explainer. Michael Teixeira.
import Link from "next/link";
import PostCard from "@/components/PostCard";
import HideShowSection from "@/components/HideShowSection";
import { getAllPosts } from "@/lib/posts";

export default function HomePage() {
  const latestPosts = getAllPosts().slice(0, 3);

  return (
    <>
      <section className="border-b border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center sm:text-left">
          <p className="text-sm font-medium uppercase tracking-wide text-accent">
            CSE5006 · Assessment 1
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            RSS Hub
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            A usability-first frontend for an RSS Server that feeds curated
            content into La Trobe&apos;s LMS. This stage focuses entirely on
            interface, navigation and accessibility — the live RSS pipeline
            arrives in Assessment 2.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
            <Link
              href="/feeds"
              className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:opacity-90 focus-ring"
            >
              Browse feeds
            </Link>
            <Link
              href="/about"
              className="rounded-md border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-accent-soft focus-ring"
            >
              About the project
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 py-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-foreground">
            Latest from the feed
          </h2>
          <Link
            href="/feeds"
            className="rounded text-sm font-medium text-accent hover:underline focus-ring"
          >
            View all →
          </Link>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {latestPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 pb-16">
        <h2 className="text-xl font-semibold text-foreground">
          How RSS becomes an LMS post
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Three stages carry a story from its original feed into the LMS.
          Expand each step to see what it&apos;s responsible for.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <HideShowSection title="1. Source feeds" defaultOpen>
            External blogs and news sites publish RSS/Atom feeds. In
            Assessment 2 the server will poll these on a schedule; for now
            this frontend renders the same shape of data from local sample
            content.
          </HideShowSection>
          <HideShowSection title="2. RSS Server processing">
            The backend (Assessment 2) will parse, de-duplicate and normalise
            incoming items into the Post shape this frontend already expects
            — so no UI changes should be needed when it goes live.
          </HideShowSection>
          <HideShowSection title="3. Display in the LMS">
            Normalised items render here as scannable cards or a compact
            list, with full detail on their own page — the same components an
            embedded LMS view will reuse.
          </HideShowSection>
        </div>
      </section>
    </>
  );
}
