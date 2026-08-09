# RSS Hub — CSE5006 Assessment 2

An RSS Server with a REST API, PostgreSQL database and RSS Client, running as
Docker containers. Assessment 1 built the frontend against local sample data;
this assessment replaces that data source with a real backend.

- **Name:** Michael Daniel Teixeira
- **Student number:** `23358037`
- **Subject:** CSE5006 — Cloud-Based Web Application, La Trobe University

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
| `frontend` | User interface and RSS Client | 3000 |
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
| GET | `/health` | Healthcheck (queries the database) | 200 / 503 |
| GET | `/count` | Request counts and feed statistics | 200 |

Every response carries CORS headers, since the frontend and API are served from
different origins. Errors return a consistent `{ "error": "..." }` shape.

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
Feed  1 ──────< n  Post
 id                 id
 title              title, author, description, content
 description        link, imageUrl, category
 link               guid (unique)
 language           publishedAt
                    feedId ──▶ Feed.id  (cascade delete)

RequestLog
 id, path, method, status, createdAt
```

- **`guid` is unique** so re-ingesting the same item updates it rather than
  duplicating it — the standard RSS identity rule.
- **`RequestLog`** backs `/count`. Persisting to the database rather than
  counting in memory means figures survive a restart, and gives Assessment 3's
  reporting features real data to aggregate.
- **Cascade delete** removes a feed's posts with the feed, so no orphans.

## Project layout

```
├── api/                  RSS Server
│   ├── app/api/          posts, feeds, rss route handlers
│   ├── app/health/       healthcheck
│   ├── app/count/        usage statistics
│   ├── lib/              Prisma client, shared API helpers
│   ├── prisma/           schema, migrations, seed
│   └── Dockerfile        multi-stage: deps → build → migrator → runtime
├── frontend/             UI and RSS Client
│   ├── app/              pages
│   ├── components/       reusable UI
│   ├── context/          theme and preference state
│   ├── lib/              API data access
│   └── Dockerfile        multi-stage: deps → build → runtime
└── docker-compose.yml
```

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
Prisma 7 · PostgreSQL 16 · Docker Compose
