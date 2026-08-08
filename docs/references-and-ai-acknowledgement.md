# CSE5006 Assessment 2 — References and AI Acknowledgement

**Michael Daniel Teixeira — 23358037**
Assessment 2: Backend implementation, API and database

> Submit this document as **PDF or Word** alongside the video. The brief states
> Assessment 2 is video-only with no written report, but also requires five
> APA 7th references and a Turnitin similarity score — which a video file cannot
> generate. This document satisfies both without being a report.

---

## References

RSS Advisory Board. (2009). *RSS 2.0 specification*.
https://www.rssboard.org/rss-specification

Fielding, R. T. (2000). *Architectural styles and the design of network-based
software architectures* [Doctoral dissertation, University of California,
Irvine]. https://ics.uci.edu/~fielding/pubs/dissertation/top.htm

Fielding, R., & Reschke, J. (2014). *Hypertext Transfer Protocol (HTTP/1.1):
Semantics and content* (RFC 7231). Internet Engineering Task Force.
https://www.rfc-editor.org/rfc/rfc7231

Prisma. (n.d.). *Prisma ORM documentation*. Retrieved August 8, 2026, from
https://www.prisma.io/docs

Docker Inc. (n.d.). *Docker Compose documentation*. Retrieved August 8, 2026,
from https://docs.docker.com/compose/

Vercel. (n.d.). *Next.js documentation: Route handlers*. Retrieved August 8,
2026, from https://nextjs.org/docs/app/building-your-application/routing/route-handlers

Mozilla. (n.d.). *Cross-Origin Resource Sharing (CORS)*. MDN Web Docs.
Retrieved August 8, 2026, from https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS

---

## How these sources informed the implementation

**RSS Advisory Board (2009)** — defined the structure of the published feed. The
database schema deliberately mirrors the specification's `<channel>`/`<item>`
relationship, and the `guid` element's role as a stable per-item identifier is
why that column carries a unique constraint.

**Fielding (2000)** and **Fielding & Reschke (2014)** — informed the API's
method semantics and status codes: GET as safe and idempotent, POST returning
201 on creation, PATCH for partial updates, and 404 rather than a 200 carrying
an error body when a resource is missing.

**Prisma documentation** — schema modelling, relation syntax, migration
workflow, and the driver-adapter requirement introduced in Prisma 7.

**Docker Compose documentation** — service dependency conditions
(`service_healthy`, `service_completed_successfully`), which are what allow the
API to wait for both a ready database and a completed migration step.

**Next.js documentation** — route handler conventions and the standalone output
mode used by both production images.

**MDN (CORS)** — the headers required for the browser to accept responses from
the API, which is served from a different origin to the frontend.

---

## AI Acknowledgement

This assessment permits **Full AI** use. AI assistance (Claude) was used for:

- Drafting boilerplate route handlers and refactoring them into a shared helper
  module for CORS, JSON responses and request logging
- Discussing schema design options before settling on the Feed → Post → RequestLog
  structure
- Drafting documentation, including this reference list and the README
- Diagnosing two implementation problems: a Prisma 7 driver-adapter requirement
  that differs from the version used in the workshop material, and a Docker build
  failure caused by Next.js evaluating route modules at build time when
  `DATABASE_URL` was not set

All AI-generated output was reviewed, tested and modified before inclusion.
Every endpoint was verified with `curl` against a running container, the RSS
output was validated as well-formed XML, and the full stack was confirmed
working end to end under `docker compose up` before submission. Design
decisions — the two-table schema, persisting request counts to the database
rather than memory, running migrations as a separate one-shot container, and
consuming the XML feed rather than the JSON API in the RSS Client — were made
deliberately and are explained in the video walkthrough.

---

> **Before submitting:** check every URL still resolves, and trim any reference
> you did not actually consult. A reference list should describe what informed
> the work, not what could plausibly have informed it.
