// About page — project scope, video walkthrough, student details. Michael Teixeira.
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
            RSS Hub is an RSS Server and its client, built in stages across the
            assessments for CSE5006. Assessment 1 established the interface;
            Assessment 2 added the backend that now drives it.
          </p>
          <p>
            <strong className="text-foreground">
              This assessment (Assessment 2) adds the API, database and Docker
              layer.
            </strong>{" "}
            Feed content is stored in a PostgreSQL database through Prisma and
            published as a standard RSS 2.0 document. Every post on the{" "}
            <Link href="/feeds" className="rounded text-accent hover:underline focus-ring">
              Feeds
            </Link>{" "}
            page is now served from that database over the API — nothing on this
            site reads from a local array any more.
          </p>
          <p>
            The{" "}
            <Link href="/rss-client" className="rounded text-accent hover:underline focus-ring">
              RSS Client
            </Link>{" "}
            page consumes the published XML feed the same way any external
            reader would, and{" "}
            <Link href="/status" className="rounded text-accent hover:underline focus-ring">
              Server status
            </Link>{" "}
            surfaces the{" "}
            <code className="rounded bg-accent-soft px-1 py-0.5 text-accent">/health</code>{" "}
            and{" "}
            <code className="rounded bg-accent-soft px-1 py-0.5 text-accent">/count</code>{" "}
            operational endpoints. The whole stack — frontend, API and database —
            runs as three Docker containers.
          </p>
          <p>
            Because Assessment 1 routed every page through a single data-access
            module rather than importing the sample array directly, connecting to
            the real backend meant changing that one file, not rebuilding the
            interface.
          </p>
        </section>

        <section className="mt-8 rounded-lg border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold text-foreground">Video walkthrough</h2>
          <p className="mt-1 text-sm text-muted">
            A walkthrough of the RSS Server, its API and database, the RSS
            Client, and the application running in Docker.
          </p>
          <div className="mt-3 aspect-video overflow-hidden rounded-md border border-border">
            <iframe
              src="https://drive.google.com/file/d/1lQQmRoj1Sg2Mz3ckhsdG8m30DvA8neuf/preview"
              className="h-full w-full"
              allow="autoplay"
              allowFullScreen
              title="RSS Hub — Assessment 2 walkthrough video"
            />
          </div>
        </section>

        <section className="mt-8 rounded-lg border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold text-foreground">Student details</h2>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">Name</dt>
            <dd className="text-foreground">Michael Daniel Teixeira</dd>
            <dt className="text-muted">Student number</dt>
            <dd className="text-foreground">23358037</dd>
            <dt className="text-muted">Subject</dt>
            <dd className="text-foreground">CSE5006 — Cloud-Based Web Application</dd>
          </dl>
        </section>
      </div>
    </>
  );
}
