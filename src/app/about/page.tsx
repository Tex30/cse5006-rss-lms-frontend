import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <>
      <Breadcrumbs />
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-bold text-foreground">About this project</h1>

        <section className="mt-6 space-y-3 text-muted">
          <p>
            RSS Hub is the frontend for a small system that will eventually
            pull articles from real RSS feeds and surface them inside La
            Trobe&apos;s LMS. It&apos;s being built in stages across three
            assessments for CSE5006.
          </p>
          <p>
            <strong className="text-foreground">
              This assessment (Assessment 1) is frontend only.
            </strong>{" "}
            There is no live RSS ingestion yet — every post on the{" "}
            <Link href="/feeds" className="rounded text-accent hover:underline focus-ring">
              Feeds
            </Link>{" "}
            page is local sample content standing in for what a real feed
            will provide, using the same blog-based structure introduced in
            Module 4 Part 2. The focus here is layout, navigation, theming
            and accessibility.
          </p>
          <p>
            Assessment 2 introduces the RSS Server itself: polling real
            feeds, parsing and normalising items, and serving them to this
            same frontend. Because every page already renders a fixed{" "}
            <code className="rounded bg-accent-soft px-1 py-0.5 text-accent">Post</code>{" "}
            shape, connecting to live data should mean swapping the source of
            that data, not rebuilding the interface.
          </p>
        </section>

        <section className="mt-8 rounded-lg border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold text-foreground">Video walkthrough</h2>
          <p className="mt-1 text-sm text-muted">
            A short video showing how to use RSS Hub.
          </p>
          {/* TODO: replace src with the uploaded walkthrough video (YouTube/Loom/etc.) before submitting */}
          <div className="mt-3 flex aspect-video items-center justify-center rounded-md border border-dashed border-border bg-black/5 text-sm text-muted dark:bg-white/5">
            Video embed placeholder — add your walkthrough video URL here.
          </div>
        </section>

        <section className="mt-8 rounded-lg border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold text-foreground">Student details</h2>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">Name</dt>
            <dd className="text-foreground">Michael Daniel Teixeira</dd>
            <dt className="text-muted">Student number</dt>
            {/* TODO: replace with your real La Trobe student number before submitting */}
            <dd className="text-foreground">[YOUR STUDENT NUMBER]</dd>
            <dt className="text-muted">Subject</dt>
            <dd className="text-foreground">CSE5006 — Cloud-Based Web Application</dd>
          </dl>
        </section>
      </div>
    </>
  );
}
