// About page — project scope, video walkthrough, student details. Michael Teixeira.
import type { Metadata } from "next";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";

export const metadata: Metadata = { title: "About" };

/**
 * Walkthrough videos, newest first.
 *
 * `driveId` is the id from a Google Drive share link:
 * https://drive.google.com/file/d/<THIS_PART>/view
 *
 * Leave it empty and the page says the video is being uploaded rather than
 * embedding a broken player.
 */
const CURRENT_VIDEO = {
  title: "RSS Hub — Assessment 3 walkthrough video",
  description:
    "A walkthrough of the dashboard and its alerts, the reporting view, and the Playwright, JMeter and Lighthouse test evidence.",
  driveId: "1qSOtMp4MW9I8sPYwmkd8wL_E5Q9NIcCL",
};

/** Earlier walkthroughs, kept so the project's progression is visible. */
const PREVIOUS_VIDEOS = [
  {
    title: "Assessment 2 — the API, database and Docker layer",
    description:
      "The RSS Server, its API and database, the RSS Client, and the stack running in Docker.",
    driveId: "1lQQmRoj1Sg2Mz3ckhsdG8m30DvA8neuf",
  },
  {
    title: "Assessment 1 — the interface",
    description:
      "The original frontend, built against local sample data before any backend existed.",
    driveId: "1H3Z1hsXanVGnL1bMGgrF0sW3QLsIre-Z",
  },
];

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
            Assessment 2 added the backend that drives it.
          </p>
          <p>
            <strong className="text-foreground">
              This assessment (Assessment 3) makes the system report on itself.
            </strong>{" "}
            Every API request is recorded with its caller, feed, duration and
            outcome, and that log is aggregated into a live{" "}
            <Link href="/dashboard" className="rounded text-accent underline focus-ring">
              dashboard
            </Link>{" "}
            and a period{" "}
            <Link href="/reports" className="rounded text-accent underline focus-ring">
              report
            </Link>{" "}
            with a CSV export. Alert conditions flag empty feeds, stale feeds,
            elevated error rates and slow responses.
          </p>
          <p>
            Callers are identified by a hashed fingerprint rather than a stored
            IP address, because an IP address is personal information. The
            system is covered by twelve Playwright end-to-end tests, a staged
            JMeter load test up to 10,000 virtual users, and a Lighthouse
            accessibility audit that every page now passes at 100.
          </p>
          <p>
            Feed content is stored in a PostgreSQL database through Prisma and
            published as a standard RSS 2.0 document. Every post on the{" "}
            <Link href="/feeds" className="rounded text-accent underline focus-ring">
              Feeds
            </Link>{" "}
            page is served from that database over the API — nothing on this
            site reads from a local array.
          </p>
          <p>
            The{" "}
            <Link href="/rss-client" className="rounded text-accent underline focus-ring">
              RSS Client
            </Link>{" "}
            page consumes the published XML feed the same way any external
            reader would, and{" "}
            <Link href="/status" className="rounded text-accent underline focus-ring">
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
          <h2 className="text-lg font-semibold text-foreground">
            Video walkthrough
          </h2>
          <p className="mt-1 text-sm text-muted">{CURRENT_VIDEO.description}</p>

          {CURRENT_VIDEO.driveId ? (
            <div className="mt-3 aspect-video overflow-hidden rounded-md border border-border">
              <iframe
                src={`https://drive.google.com/file/d/${CURRENT_VIDEO.driveId}/preview`}
                className="h-full w-full"
                allow="autoplay"
                allowFullScreen
                title={CURRENT_VIDEO.title}
              />
            </div>
          ) : (
            // Rendered until the recording is uploaded. An iframe pointing at an
            // empty id shows a broken player, which looks worse than saying so.
            <p className="mt-3 rounded-md border border-border bg-background p-4 text-sm text-muted">
              The walkthrough for this assessment is being uploaded.
            </p>
          )}

          <h3 className="mt-8 border-t border-border pt-5 text-sm font-semibold text-foreground">
            Earlier walkthroughs
          </h3>
          {PREVIOUS_VIDEOS.map((video) => (
            <div key={video.driveId} className="mt-4">
              <p className="text-sm font-medium text-foreground">{video.title}</p>
              <p className="mt-0.5 text-sm text-muted">{video.description}</p>
              <div className="mt-2 aspect-video overflow-hidden rounded-md border border-border">
                <iframe
                  src={`https://drive.google.com/file/d/${video.driveId}/preview`}
                  className="h-full w-full"
                  // Earlier videos are context, not the submission, so they are
                  // only fetched if the reader scrolls to them.
                  loading="lazy"
                  allowFullScreen
                  title={video.title}
                />
              </div>
            </div>
          ))}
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
