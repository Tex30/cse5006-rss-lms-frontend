-- Extracts Author from the denormalised posts.author string column.
--
-- Written by hand rather than generated, because the generated version drops
-- posts.author and adds a NOT NULL posts.authorId with no way to connect the
-- two — which would discard the author of every existing post. The order here
-- matters: create the table, backfill it from the values already present, add
-- the foreign key as nullable, populate it, and only then tighten it.

-- CreateTable
CREATE TABLE "authors" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "authors_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "authors_name_key" ON "authors"("name");

-- One author row per distinct name already recorded against a post.
INSERT INTO "authors" ("id", "name", "createdAt", "updatedAt")
SELECT gen_random_uuid(), "author", NOW(), NOW()
FROM (SELECT DISTINCT "author" FROM "posts") AS existing_authors;

-- Nullable first, so existing rows can be filled before the constraint lands.
ALTER TABLE "posts" ADD COLUMN "authorId" TEXT;

UPDATE "posts"
SET "authorId" = "authors"."id"
FROM "authors"
WHERE "authors"."name" = "posts"."author";

ALTER TABLE "posts" ALTER COLUMN "authorId" SET NOT NULL;

-- The string column has served its purpose and is now a second source of truth.
ALTER TABLE "posts" DROP COLUMN "author";

-- CreateIndex
CREATE INDEX "posts_authorId_idx" ON "posts"("authorId");

-- AddForeignKey. RESTRICT, not CASCADE: deleting an author must not silently
-- delete everything they published.
ALTER TABLE "posts" ADD CONSTRAINT "posts_authorId_fkey"
    FOREIGN KEY ("authorId") REFERENCES "authors"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
