// Prisma client singleton. Michael Teixeira.
//
// Prisma 7 requires an explicit driver adapter rather than reading the
// connection string from the schema, so the Postgres adapter is passed in here.
//
// The client is created lazily behind a Proxy: `next build` imports every route
// module to collect metadata, and DATABASE_URL isn't set during the image
// build. Constructing eagerly would fail the build even though no query runs.
// Caching on globalThis also stops Next's dev hot-reload opening a fresh
// connection pool on every file save.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getClient(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  globalForPrisma.prisma = client;
  return client;
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const value = getClient()[property as keyof PrismaClient];
    return typeof value === "function" ? value.bind(getClient()) : value;
  },
});
