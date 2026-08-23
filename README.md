# RSS Hub — CSE5006 Assessment 3

An RSS Server with a REST API, PostgreSQL database, RSS Client and an
operations dashboard, running as Docker containers.

- **Name:** Michael Daniel Teixeira
- **Student number:** `23358037`
- **Subject:** CSE5006 — Cloud-Based Web Application, La Trobe University
- **Repository:** https://github.com/Tex30/cse5006-rss-lms-frontend

## How the project was built up

One codebase across three assessments, each layer built on the one before it.
Everything from the earlier stages is still here and still running — the
sections below document the whole system, not only the most recent additions.

| | What it added | Still in the repo as |
|---|---|---|
| **Assessment 1** | The interface: pages, navigation, theming, accessibility — built against a local sample array, with every page reading through one data-access module | `frontend/app/`, `frontend/components/`, `frontend/context/` |
| **Assessment 2** | The backend: a PostgreSQL database via Prisma, a REST API with full CRUD, RSS 2.0 publishing, operational endpoints, and the whole stack in Docker. Because A1 routed through one module, connecting the real backend changed that file rather than the interface | `api/`, `api/prisma/`, `docker-compose.yml` |
| **Assessment 3** | Observability and testing: every request instrumented, aggregated into a dashboard and a period report, with alerting — plus Playwright, JMeter and Lighthouse | see below |

## What Assessment 3 added

| Area | What it is | Where |
|---|---|---|
| Instrumentation | Every request records client, feed, duration and outcome | `api/lib/api-helpers.ts` |
| Client identity | Callers identified by a **hashed** fingerprint — no IP is stored | `api/lib/client-identity.ts` |
| Metrics | One endpoint serving all dashboard figures | `api/lib/metrics.ts` |
| Alerts | Four conditions, computed on read rather than stored | `api/lib/alerts.ts` |
| Dashboard | Live view: totals, charts, feed health, content, alerts | `frontend/app/dashboard/` |
| Report | A fixed period vs the one before it, with CSV export | `frontend/app/reports/` |
| Simulated data | Labelled, reversible generated history | `api/scripts/simulate-traffic.ts` |
| Author entity | Author promoted from a string to a relation | `api/prisma/schema.prisma` |
| Validation | Reusable schemas shared by every write route | `api/lib/validation.ts` |
| Playwright | 12 end-to-end tests across the whole stack | `tests/` |
| JMeter | Staged load, 1 → 10,000 virtual users | `load-tests/` |
| Lighthouse | Accessibility audit, findings fixed | `audits/` |

## Testing and evidence

| | Result | Detail |
|---|---|---|
| **Playwright** | 12 passing | `npm test` from the repo root |
| **JMeter** | 5 stages, saturation at 10,000 users | [`load-tests/results.md`](load-tests/results.md) |
| **Lighthouse** | 91 → 100 accessibility, all 9 pages at 100 | [`audits/accessibility.md`](audits/accessibility.md) |

## Architecture

```
┌────────────┐      ┌──────────────┐      ┌────────────┐
│  frontend  │─────▶│     api      │─────▶│  postgres  │
│  Next.js   │      │   Next.js    │      │     16     │
│  port 3000 │      │  port 4080   │      │ port 5433  │
└────────────┘      └──────────────┘      └────────────┘
                    CRUD · /api/rss
                    /health · /count
```

| Service | Role | Host port |
|---|---|---|
| `frontend` | User interface, RSS Client, dashboard and report | 3000 |
| `api` | REST API, RSS 2.0 output, operational endpoints | 4080 |
| `migrate` | One-shot: applies migrations, seeds data, exits | — |
| `postgres` | Database | 5433 |

The `migrate` service runs to completion before `api` starts, so the server
never serves requests against an un-migrated schema. Postgres is published on
**5433** rather than the default 5432 to avoid clashing with any Postgres
already running on the host.

## Running it

Requires Docker Desktop.

```bash
docker compose up --build
```

Then open:

| URL | What it is |
|---|---|
| http://localhost:3000 | Frontend |
| http://localhost:3000/feeds | Posts served from the database |
| http://localhost:3000/admin | Create, edit and delete posts |
| http://localhost:3000/rss-client | RSS Client — subscribes to the published feeds |
| http://localhost:3000/status | Live `/health` and `/count` output |
| http://localhost:4080 | API documentation |
| http://localhost:4080/api/rss | Raw RSS 2.0 XML |
| http://localhost:4080/health | Healthcheck |
| http://localhost:4080/count | Usage statistics |

The database is migrated and seeded automatically on first start, with two
feeds so the RSS Client has more than one channel to subscribe to.

```bash
docker compose ps          # container status
docker compose logs -f api # follow API logs
docker compose down        # stop (add -v to drop the database volume)
```

## Deploying it

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

Everything is then served from **one origin on port 80**, through nginx.

### Why a reverse proxy is needed at all

`NEXT_PUBLIC_API_URL` is substituted into the JavaScript bundle when
`next build` runs — it is **not** read at runtime. A stack deployed to a server
without addressing that would still tell every browser to call
`http://localhost:4080`, which is *the visitor's own machine*. Server-rendered
pages would look fine while every client-side page silently failed, which is a
confusing way to find out.

Serving both apps from one origin removes the problem instead of configuring
around it:

```
browser ──▶ nginx :80 ──┬── /api/*, /health, /count ──▶ api:3000
                        └── everything else          ──▶ frontend:3000
```

The browser now issues **relative** paths (`/api/posts`), so:

- no address is baked into the image — a changed server IP does not matter
- **CORS no longer applies**, because there is no cross-origin request left

`lib/api-url.ts` holds that decision. The production build sets
`NEXT_PUBLIC_API_URL=same-origin`, a deliberate sentinel rather than an empty
string: an empty `NEXT_PUBLIC_` value is indistinguishable from one that was
never set, and would fall back to localhost.

### The header block that matters

nginx forwards `X-Forwarded-For`. Without it the API would see every request
arriving from nginx's own container address, and the "unique clients" figure
would collapse to **1** — the dashboard would be quietly wrong rather than
visibly broken. Verified by sending two requests with identical user agents and
different forwarded addresses, and confirming they produce different client
ids.

### Testing a deployed build

The production build only works behind the proxy, so the tests point at that
origin:

```bash
npx playwright test -c playwright.proxy.config.ts
```

Same twelve tests, aimed at port 80. Passing them locally is what proves the
proxy is wired correctly before the stack goes near a cloud host.

### On a cloud host

1. Build images locally and push to a registry, then `docker compose pull` on
   the instance — `next build` needs more memory than a small VM comfortably
   has, and building on the server turns a two-minute deploy into a
   twenty-minute one that can fail on out-of-memory.
2. Security group: open **80** to the world, **22** to your own address only.
   Ports 3000 and 4080 stay published on the host for debugging, and the
   firewall is what closes them.
3. Attach a static/elastic IP, otherwise the address changes whenever the
   instance stops.

Known limitations: single instance with no redundancy (the JMeter results show
saturation around 300 requests/second), no HTTPS without a domain and
certificate, and the request log grows without bound.

## API

Base URL `http://localhost:4080`.

| Method | Route | Purpose | Success |
|---|---|---|---|
| GET | `/api/posts` | All posts, newest first | 200 |
| GET | `/api/posts?id=<id>` | One post | 200 / 404 |
| POST | `/api/posts` | Create a post | 201 |
| PATCH | `/api/posts?id=<id>` | Partial update | 200 / 404 |
| DELETE | `/api/posts?id=<id>` | Delete a post | 200 / 404 |
| GET | `/api/feeds` | All feeds with post counts | 200 |
| GET | `/api/feeds?id=<id>` | One feed including its posts | 200 / 404 |
| POST | `/api/feeds` | Create a feed | 201 |
| PATCH | `/api/feeds?id=<id>` | Partial update | 200 / 404 |
| DELETE | `/api/feeds?id=<id>` | Delete a feed and its posts | 200 / 404 |
| GET | `/api/rss` | RSS 2.0 XML for the first feed | 200 |
| GET | `/api/rss?feedId=<id>` | RSS 2.0 XML for a specific feed | 200 / 404 |
| GET | `/api/authors` | All authors with post counts | 200 |
| POST | `/api/authors` | Create an author | 201 / 409 |
| PATCH | `/api/authors?id=<id>` | Rename or add contact details | 200 / 404 |
| DELETE | `/api/authors?id=<id>` | Delete an author with no posts | 200 / 409 |
| GET | `/health` | Healthcheck (queries the database) | 200 / 503 |
| GET | `/count` | Request counts and feed statistics | 200 |
| GET | `/api/metrics` | Everything the dashboard needs, in one call | 200 |
| GET | `/api/alerts` | Current alert conditions | 200 |
| GET | `/api/metrics/snapshot` | Stored metric history | 200 |
| POST | `/api/metrics/snapshot` | Capture a snapshot now | 201 |
| GET | `/api/report?days=7` | Period summary vs the previous period | 200 / 400 |
| GET | `/api/report?days=7&format=csv` | The same report as a CSV download | 200 |

Every response carries CORS headers, since the frontend and API are served from
different origins. Errors return a consistent `{ "error": "..." }` shape.

**Validation.** Write routes validate against a shared schema
(`api/lib/schemas.ts`) rather than checking fields inline. A failed request
returns every problem at once:

```json
{
  "error": "Validation failed",
  "details": [
    { "field": "title", "message": "title is required" },
    { "field": "link", "message": "link must be a valid http or https URL" }
  ]
}
```

URLs are restricted to `http` and `https`. `new URL()` alone accepts
`javascript:`, which would otherwise be published into a feed and rendered as a
link by every subscriber.

### Examples

```bash
curl http://localhost:4080/api/posts
curl http://localhost:4080/health
curl http://localhost:4080/count

curl -X POST http://localhost:4080/api/posts \
  -H "Content-Type: application/json" \
  -d '{"title":"New post","author":"Michael Teixeira","description":"Created via the API","link":"http://localhost:3000","feedId":"00000000-0000-0000-0000-000000000001"}'
```

PowerShell:

```powershell
Invoke-RestMethod -Uri "http://localhost:4080/api/posts" -Method Get
Invoke-RestMethod -Uri "http://localhost:4080/health" -Method Get
```

## Database schema

Modelled with Prisma against PostgreSQL. A `Feed` is an RSS channel; a `Post` is
one item within it — the same shape as the RSS 2.0 specification, so publishing
the feed is a direct mapping rather than a transformation.

```
Feed  1 ──────< n  Post  n >────── 1  Author
 id                 id                 id
 title              title              name (unique)
 description        description        email
 link               content            posts[]
 language           link, imageUrl
 createdAt          category
                    guid (unique)
                    publishedAt
                    feedId   ──▶ Feed.id    (cascade delete)
                    authorId ──▶ Author.id  (restrict delete)

RequestLog                        MetricSnapshot
 id, path, method, status          id, capturedAt, source
 clientId, userAgent               totalRequests, uniqueClients
 durationMs, createdAt             feedCount, postCount, errorCount
 feedId ──▶ Feed.id (set null)     avgDurationMs, perFeed, perClient
```

- **`guid` is unique** so re-ingesting the same item updates it rather than
  duplicating it — the standard RSS identity rule.
- **Three delete behaviours, each chosen deliberately.** A feed's posts
  **cascade** (a post without a feed is meaningless). An author is
  **restricted** (deleting a person must not silently delete their published
  work). A request log's feed reference is **set null** — deleting a feed does
  not mean those requests never happened, and an audit trail must not rewrite
  itself.
- **`Author` is a relation, not a string.** An author has identity and
  attributes of their own, so renaming one is a single update rather than a
  rewrite of every post that mentions them. `Category` is deliberately left as
  a string: it is a free-text label with no attributes, so a join would cost a
  query and buy nothing.
- **`RequestLog`** backs `/count`, the dashboard and the report. Persisting per
  request rather than incrementing counters is what makes it possible to answer
  questions that were not anticipated — a counter only ever answers the one it
  was built for.
- **`MetricSnapshot`** stores point-in-time rollups. Raw logs describe the
  state *now*; they cannot say what it was last Tuesday unless a record was
  kept at the time. Snapshots also survive the pruning that raw logs eventually
  need.

## Project layout

```
├── api/                  RSS Server
│   ├── app/api/          posts, feeds, authors, rss, metrics, alerts, report
│   ├── app/health/       healthcheck
│   ├── app/count/        usage statistics
│   ├── lib/              Prisma client, metrics, alerts, validation, schemas
│   ├── prisma/           schema, migrations, seed
│   ├── scripts/          simulated traffic generator
│   └── Dockerfile        multi-stage: deps → build → migrator → runtime
├── frontend/             UI, RSS Client, dashboard and report
│   ├── app/              pages, including dashboard/ and reports/
│   ├── components/       reusable UI, including dashboard/ charts
│   ├── context/          theme and preference state
│   ├── lib/              API data access (posts, metrics, report)
│   └── Dockerfile        multi-stage: deps → build → runtime
├── tests/                Playwright end-to-end tests
├── load-tests/           JMeter test plan, results and summariser
├── audits/               Lighthouse reports and the accessibility write-up
└── docker-compose.yml
```

Playwright lives at the repo root rather than inside either app because it
tests the whole running stack — browser to frontend to API to Postgres.

## Testing

The stack must be running first (`docker compose up -d`).

```bash
npm install            # once, at the repo root
npx playwright install chromium
npm test               # 12 end-to-end tests
```

Load testing needs Java and JMeter; see [`load-tests/results.md`](load-tests/results.md).
**The test plan targets `localhost` only** — the host and port are JMeter
properties defaulting to the local stack, because load testing infrastructure
you do not own is a denial-of-service attack.

## Simulated data

A freshly deployed server has a few minutes of traffic, so every chart is a
flat line and no alert ever fires. `api/scripts/simulate-traffic.ts` backfills
a realistic history.

```bash
cd api
npm run simulate              # 14 days, ~2,500 requests
npm run simulate -- --clear   # remove it again
```

Generated rows are labelled three ways — a `sim_` client prefix, a user agent
naming the script, and `source: "simulated"` on snapshots — so simulated
traffic stays separable from real traffic in the data itself, the API reports
`totals.simulatedClients` alongside `uniqueClients`, and the dashboard says so
on screen. `--clear` removes exactly what was generated and nothing else.

It writes to the database rather than issuing HTTP requests because a real
request can only ever be logged with the current timestamp, and backdating is
the entire point.

## Implementation notes

**The frontend migration was one file.** Assessment 1 routed every page through
`lib/posts.ts` rather than importing the sample array directly. Switching to the
live backend meant changing those two functions to `fetch` the API — the pages,
components, routing and theming were untouched.

**Healthchecks that can fail.** `/health` runs a real `SELECT 1` and returns 503
when the database is unreachable, rather than returning a hardcoded `ok`.

**Standalone builds.** Both images use Next's standalone output, so the runtime
stage ships only the dependencies actually used. Because that deliberately trims
the Prisma CLI's dependency tree, migrations run in a separate `migrator` stage
that keeps the full tree.

**Non-root containers.** Both runtime images create and run as a `nextjs` user,
with `tini` as PID 1 so `docker stop` shuts Node down cleanly.

**Client IPs are hashed, never stored.** Counting unique clients needs a stable
identifier, and an IP address is personal information. The API stores a
SHA-256 digest of the IP and user agent instead: the same caller produces the
same id, but the id cannot be turned back into an address. A production system
would add a rotating secret salt — an unsalted hash of the IPv4 space is
brute-forceable, and that limitation is worth stating rather than hiding.

**Logging never blocks a response.** `logRequest` is fire-and-forget and
swallows its own errors. A failure to record a request must not turn a
successful API call into a failed one.

**Alerts are computed on read, not stored.** An alert describes the system as
it is now. Storing one would mean invalidating it the moment the condition
cleared, which is a synchronisation problem with no benefit here.

**Empty time buckets are created, not inferred.** `GROUP BY hour` omits hours
with no traffic entirely, so a chart drawn from it closes the gap and a quiet
night looks like a busy one. Every hour in the window is seeded at zero first.

**Charts encode more than colour.** Chart colours were validated against this
app's own light and dark surfaces rather than assumed — two failed and were
changed. Every chart has a table view showing the same numbers, and alert
severity is carried by an icon and a word as well as a colour. See
[`audits/accessibility.md`](audits/accessibility.md).

## Local development

```bash
docker compose up -d postgres     # database only

cd api
cp .env.example .env
npx prisma migrate dev
npm run seed
npm run dev                       # http://localhost:3000

cd ../frontend
npm run dev
```

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 ·
Prisma 7 · PostgreSQL 16 · Docker Compose · Playwright · Apache JMeter ·
Lighthouse

Charts are hand-built from HTML and CSS rather than a charting library, so
every encoding decision — one colour for nominal categories, a reserved colour
for errors, no second y-axis — is deliberate and can be accounted for.
