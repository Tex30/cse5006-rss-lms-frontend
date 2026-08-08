// Seeds one feed and six sample posts. Michael Teixeira.
//
// Uses upsert against the unique guid so re-running the seed refreshes the
// existing rows instead of duplicating them.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const SAMPLE_POSTS = [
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
      "Three containers, one command, and how the API avoids racing a database that has not finished starting.",
    content:
      "Compose starts Postgres, the API and the frontend together. The API waits on a Postgres healthcheck rather than merely depending on the container, because a started container is not the same as a database ready to accept connections.",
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
    link: "http://localhost:3000/feeds",
    imageUrl: "https://picsum.photos/seed/rss-hub-client/800/450",
  },
];

async function main() {
  const feed = await prisma.feed.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      title: "RSS Hub — CSE5006",
      description:
        "Sample feed published by the CSE5006 RSS Server for Assessment 2.",
      link: "http://localhost:3000",
      language: "en-au",
    },
  });

  console.log(`Seeded feed: ${feed.title}`);

  for (const [index, post] of SAMPLE_POSTS.entries()) {
    await prisma.post.upsert({
      where: { guid: post.guid },
      update: {},
      create: {
        ...post,
        feedId: feed.id,
        // Stagger publish dates so ordering is visible in the feed.
        publishedAt: new Date(Date.now() - index * 60 * 60 * 1000),
      },
    });
  }

  console.log(`Seeded ${SAMPLE_POSTS.length} posts`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
