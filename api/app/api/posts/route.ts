// CRUD endpoints for RSS posts. Michael Teixeira.
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders, jsonResponse, errorResponse } from "@/lib/api-helpers";
import { validate, validationErrorResponse } from "@/lib/validation";
import { postSchema } from "@/lib/schemas";

/**
 * Callers send an author's name, not an internal id — the name is what a
 * publishing tool knows. Resolving it here keeps that convenience without
 * giving up the relation: the same name always maps to the same Author row,
 * so renaming a person later is one update rather than a rewrite of every
 * post they wrote.
 */
async function resolveAuthorId(name: string): Promise<string> {
  const author = await prisma.author.upsert({
    where: { name },
    update: {},
    create: { name },
  });
  return author.id;
}

/** Related records every post response carries, so the shape never varies. */
const POST_INCLUDE = {
  feed: { select: { id: true, title: true } },
  author: { select: { id: true, name: true, email: true } },
} as const;

// Runtime-only: these handlers query the database, so they must never be
// evaluated or cached at build time.
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// GET /api/posts          -> all posts, newest first
// GET /api/posts?id=<id>  -> a single post
export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (id) {
      const post = await prisma.post.findUnique({
        where: { id },
        include: POST_INCLUDE,
      });
      if (!post) return errorResponse("Post not found", 404, request, { startedAt });
      // Fetching one post is attributable to its feed; listing them all is not.
      return jsonResponse(post, 200, request, { feedId: post.feedId, startedAt });
    }

    const posts = await prisma.post.findMany({
      orderBy: { publishedAt: "desc" },
      include: POST_INCLUDE,
    });
    return jsonResponse(posts, 200, request, { startedAt });
  } catch (error) {
    console.error("GET /api/posts failed:", error);
    return errorResponse("Internal server error", 500, request, { startedAt });
  }
}

// POST /api/posts -> create a post
export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const result = validate(await request.json(), postSchema);
    if (!result.ok) {
      return validationErrorResponse(result.errors, request, { startedAt });
    }
    const { title, author, description, content, link, imageUrl, category, feedId, guid } =
      result.data;

    const feed = await prisma.feed.findUnique({ where: { id: feedId } });
    if (!feed) return errorResponse("Feed not found", 400, request, { startedAt });

    const post = await prisma.post.create({
      data: {
        title,
        authorId: await resolveAuthorId(author),
        description,
        content: content || null,
        link,
        imageUrl: imageUrl || null,
        category: category || null,
        // Stable identifier for this item, per the RSS spec. A caller ingesting
        // an external feed supplies the source's own guid so re-ingesting
        // updates rather than duplicates; otherwise a random one is generated.
        // Deliberately not timestamp-based — two posts created in the same
        // millisecond would collide on the unique constraint.
        guid: guid || randomUUID(),
        feedId,
      },
      include: POST_INCLUDE,
    });

    return jsonResponse(post, 201, request, { feedId, startedAt });
  } catch (error) {
    console.error("POST /api/posts failed:", error);
    return errorResponse("Invalid request body", 400, request, { startedAt });
  }
}

// PATCH /api/posts?id=<id> -> partial update
export async function PATCH(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id)
      return errorResponse("Query parameter 'id' is required", 400, request, { startedAt });

    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) return errorResponse("Post not found", 404, request, { startedAt });

    // Partial mode: absent fields are skipped, supplied ones are validated
    // just as strictly as on create, so a PATCH never blanks a field the
    // caller didn't mention and never smuggles past a bad value either.
    const result = validate(await request.json(), postSchema, { partial: true });
    if (!result.ok) {
      return validationErrorResponse(result.errors, request, { startedAt });
    }
    const fields = result.data;

    const updated = await prisma.post.update({
      where: { id },
      data: {
        ...(fields.title !== undefined && { title: fields.title }),
        ...(fields.author !== undefined && {
          authorId: await resolveAuthorId(fields.author),
        }),
        ...(fields.description !== undefined && { description: fields.description }),
        ...(fields.content !== undefined && { content: fields.content || null }),
        ...(fields.link !== undefined && { link: fields.link }),
        ...(fields.imageUrl !== undefined && { imageUrl: fields.imageUrl || null }),
        ...(fields.category !== undefined && { category: fields.category || null }),
      },
      include: POST_INCLUDE,
    });

    return jsonResponse(updated, 200, request, { feedId: existing.feedId, startedAt });
  } catch (error) {
    console.error("PATCH /api/posts failed:", error);
    return errorResponse("Invalid request body", 400, request, { startedAt });
  }
}

// DELETE /api/posts?id=<id>
export async function DELETE(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id)
      return errorResponse("Query parameter 'id' is required", 400, request, { startedAt });

    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) return errorResponse("Post not found", 404, request, { startedAt });

    await prisma.post.delete({ where: { id } });
    return jsonResponse({ deleted: id }, 200, request, {
      feedId: existing.feedId,
      startedAt,
    });
  } catch (error) {
    console.error("DELETE /api/posts failed:", error);
    return errorResponse("Internal server error", 500, request, { startedAt });
  }
}
