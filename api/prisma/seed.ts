// Seeds two feeds and their posts. Michael Teixeira.
//
// Two feeds rather than one so the RSS Client has something to rotate
// between, and so the Feed → Post relation is exercised with real data.
// Uses upsert against the unique guid so re-running refreshes the existing
// rows instead of duplicating them.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

interface SeedPost {
  guid: string;
  title: string;
  author: string;
  category: string;
  description: string;
  content: string;
  link: string;
  imageUrl: string;
}

interface SeedFeed {
  id: string;
  title: string;
  description: string;
  link: string;
  posts: SeedPost[];
}

const FEEDS: SeedFeed[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    title: "RSS Hub — Engineering",
    description:
      "How the CSE5006 RSS Server is built: schema design, API decisions and deployment.",
    link: "http://localhost:3000",
    posts: [
      {
        guid: "rss-hub-welcome",
        title: "Welcome to RSS Hub",
        author: "Michael Teixeira",
        category: "Announcement",
        description:
          "An introduction to the RSS Server and LMS project, and what it does now that the backend exists.",
        content:
          "RSS Hub stores feed content in a Postgres database and publishes it as a standard RSS 2.0 document. Assessment 1 built the interface against local sample data; Assessment 2 replaces that with a real API, database and Docker deployment.",
        link: "http://localhost:3000/feeds",
        imageUrl: "https://picsum.photos/seed/rss-hub-welcome/800/450",
      },
      {
        guid: "rss-hub-schema",
        title: "Designing the Feed and Post Schema",
        author: "Michael Teixeira",
        category: "Database",
        description:
          "Why the schema models a feed as a channel containing many posts, mirroring the RSS specification itself.",
        content:
          "An RSS document is a channel wrapping many items. Modelling that as a Feed with many Posts keeps the database shape and the published XML aligned, so generating the feed is a direct mapping rather than a transformation.",
        link: "http://localhost:3000/feeds",
        imageUrl: "https://picsum.photos/seed/rss-hub-schema/800/450",
      },
      {
        guid: "rss-hub-api",
        title: "Building the CRUD API",
        author: "Michael Teixeira",
        category: "Engineering",
        description:
          "Route handlers for posts and feeds, and why every response follows the same predictable shape.",
        content:
          "Each route returns either the requested resource or an object with an error key, never a mix. Predictable responses mean the frontend can handle failures in one place instead of special-casing each endpoint.",
        link: "http://localhost:3000/feeds",
        imageUrl: "https://picsum.photos/seed/rss-hub-api/800/450",
      },
      {
        guid: "rss-hub-ops",
        title: "Health Checks and Request Counting",
        author: "Michael Teixeira",
        category: "Operations",
        description:
          "The /health and /count endpoints, and why the healthcheck queries the database rather than returning a constant.",
        content:
          "A healthcheck that always returns ok cannot detect anything. This one runs a real query, so it reports unhealthy with a 503 when Postgres is unreachable. Request counts persist to the database so they survive a restart.",
        link: "http://localhost:3000/feeds",
        imageUrl: "https://picsum.photos/seed/rss-hub-ops/800/450",
      },
      {
        guid: "rss-hub-docker",
        title: "Running the Stack in Docker",
        author: "Michael Teixeira",
        category: "Deployment",
        description:
          "Four containers, one command, and how the API avoids racing a database that has not finished starting.",
        content:
          "Compose starts Postgres, runs migrations as a one-shot container, then starts the API and frontend. The API waits on a Postgres healthcheck rather than merely depending on the container, because a started container is not the same as a database ready to accept connections.",
        link: "http://localhost:3000/feeds",
        imageUrl: "https://picsum.photos/seed/rss-hub-docker/800/450",
      },
      {
        guid: "rss-hub-client",
        title: "The RSS Client",
        author: "Michael Teixeira",
        category: "Frontend",
        description:
          "A page that fetches the published XML feed and parses it in the browser, exactly as an external reader would.",
        content:
          "The client deliberately consumes the XML feed rather than the JSON API, which proves the RSS output is valid and genuinely consumable by any standard reader, not just by this project's own frontend.",
        link: "http://localhost:3000/rss-client",
        imageUrl: "https://picsum.photos/seed/rss-hub-client/800/450",
      },
    ],
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    title: "CSE5006 — Subject Updates",
    description:
      "Announcements and milestones for Cloud-Based Web Application, published as a second channel.",
    link: "http://localhost:3000",
    posts: [
      {
        guid: "cse5006-assessment-2",
        title: "Assessment 2: Backend, API and Database",
        author: "Subject Coordinator",
        category: "Assessment",
        description:
          "The second stage adds the server layer: a database schema, CRUD APIs, operational endpoints and Docker.",
        content:
          "Assessment 2 extends the frontend from Assessment 1 with a backend. The emphasis is on API design, data persistence and containerisation rather than analytics or reporting, which come later.",
        link: "http://localhost:3000/about",
        imageUrl: "https://picsum.photos/seed/cse5006-a2/800/450",
      },
      {
        guid: "cse5006-module-7",
        title: "Module 7: ORMs and Schema Design",
        author: "Subject Coordinator",
        category: "Module",
        description:
          "Prisma and Sequelize compared, and why an ORM sits between application code and raw SQL.",
        content:
          "An ORM maps database rows onto application objects so business logic never writes SQL directly. That indirection is what allows the underlying database to change without rewriting the code above it.",
        link: "http://localhost:3000/about",
        imageUrl: "https://picsum.photos/seed/cse5006-m7/800/450",
      },
      {
        guid: "cse5006-module-6",
        title: "Module 6: Containers and Deployment",
        author: "Subject Coordinator",
        category: "Module",
        description:
          "Packaging an application so it runs identically on any machine that can run Docker.",
        content:
          "A container bundles the application with its dependencies and runtime, removing the gap between a machine where it works and one where it does not. Multi-stage builds keep the shipped image small by discarding build tooling.",
        link: "http://localhost:3000/about",
        imageUrl: "https://picsum.photos/seed/cse5006-m6/800/450",
      },
      {
        guid: "cse5006-next-steps",
        title: "Looking Ahead to Assessment 3",
        author: "Subject Coordinator",
        category: "Assessment",
        description:
          "Dashboards, rule-based interpretation, alerts and reporting build on the backend established here.",
        content:
          "The request log written by this server already collects the usage data those reporting features will aggregate, so the groundwork for the next stage is in place.",
        link: "http://localhost:3000/about",
        imageUrl: "https://picsum.photos/seed/cse5006-a3/800/450",
      },
    ],
  },
];

/**
 * Authors are their own rows now, so the seed resolves each name to an Author
 * before creating the post. Upsert on the unique name means re-running the
 * seed reuses the existing person rather than failing on the constraint.
 */
async function authorIdFor(name: string): Promise<string> {
  const author = await prisma.author.upsert({
    where: { name },
    update: {},
    create: { name },
  });
  return author.id;
}

async function main() {
  let postCount = 0;

  for (const feed of FEEDS) {
    const { posts, ...feedData } = feed;

    await prisma.feed.upsert({
      where: { id: feed.id },
      update: { title: feedData.title, description: feedData.description },
      create: { ...feedData, language: "en-au" },
    });

    for (const [index, post] of posts.entries()) {
      const { author, ...postData } = post;
      await prisma.post.upsert({
        where: { guid: post.guid },
        update: {},
        create: {
          ...postData,
          authorId: await authorIdFor(author),
          feedId: feed.id,
          // Stagger publish dates so ordering is visible in the feed.
          publishedAt: new Date(Date.now() - index * 60 * 60 * 1000),
        },
      });
      postCount += 1;
    }

    console.log(`Seeded feed "${feed.title}" with ${posts.length} posts`);
  }

  console.log(`Done — ${FEEDS.length} feeds, ${postCount} posts`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
