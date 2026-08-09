// CRUD endpoints for RSS posts. Michael Teixeira.
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders, jsonResponse, errorResponse } from "@/lib/api-helpers";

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
        include: { feed: true },
      });
      if (!post) return errorResponse("Post not found", 404, request, { startedAt });
      // Fetching one post is attributable to its feed; listing them all is not.
      return jsonResponse(post, 200, request, { feedId: post.feedId, startedAt });
    }

    const posts = await prisma.post.findMany({
      orderBy: { publishedAt: "desc" },
      include: { feed: { select: { id: true, title: true } } },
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
    const body = await request.json();
    const { title, author, description, content, link, imageUrl, category, feedId } =
      body;

    if (!title || !author || !description || !link || !feedId) {
      return errorResponse(
        "title, author, description, link and feedId are required",
        400,
        request,
        { startedAt }
      );
    }

    const feed = await prisma.feed.findUnique({ where: { id: feedId } });
    if (!feed) return errorResponse("Feed not found", 400, request, { startedAt });

    const post = await prisma.post.create({
      data: {
        title,
        author,
        description,
        content: content ?? null,
        link,
        imageUrl: imageUrl ?? null,
        category: category ?? null,
        // Stable identifier for this item, per the RSS spec. A caller ingesting
        // an external feed supplies the source's own guid so re-ingesting
        // updates rather than duplicates; otherwise a random one is generated.
        // Deliberately not timestamp-based — two posts created in the same
        // millisecond would collide on the unique constraint.
        guid: body.guid ?? randomUUID(),
        feedId,
      },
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

    const body = await request.json();
    // Only copy across fields actually supplied, so a PATCH never blanks a
    // field the caller didn't mention.
    const updated = await prisma.post.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.author !== undefined && { author: body.author }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.content !== undefined && { content: body.content }),
        ...(body.link !== undefined && { link: body.link }),
        ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
        ...(body.category !== undefined && { category: body.category }),
      },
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
