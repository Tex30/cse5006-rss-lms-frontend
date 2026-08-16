// CRUD endpoints for RSS feeds (channels). Michael Teixeira.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders, jsonResponse, errorResponse } from "@/lib/api-helpers";
import { validate, validationErrorResponse } from "@/lib/validation";
import { feedSchema } from "@/lib/schemas";

// Runtime-only: these handlers query the database, so they must never be
// evaluated or cached at build time.
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// GET /api/feeds          -> all feeds with a post count
// GET /api/feeds?id=<id>  -> a single feed including its posts
export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (id) {
      const feed = await prisma.feed.findUnique({
        where: { id },
        include: { posts: { orderBy: { publishedAt: "desc" } } },
      });
      if (!feed) return errorResponse("Feed not found", 404, request, { startedAt });
      return jsonResponse(feed, 200, request, { feedId: feed.id, startedAt });
    }

    const feeds = await prisma.feed.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { posts: true } } },
    });
    return jsonResponse(feeds, 200, request, { startedAt });
  } catch (error) {
    console.error("GET /api/feeds failed:", error);
    return errorResponse("Internal server error", 500, request, { startedAt });
  }
}

// POST /api/feeds -> create a feed
export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const result = validate(await request.json(), feedSchema);
    if (!result.ok) {
      return validationErrorResponse(result.errors, request, { startedAt });
    }
    const { title, description, link, language } = result.data;

    const feed = await prisma.feed.create({
      data: { title, description, link, ...(language && { language }) },
    });

    return jsonResponse(feed, 201, request, { feedId: feed.id, startedAt });
  } catch (error) {
    console.error("POST /api/feeds failed:", error);
    return errorResponse("Invalid request body", 400, request, { startedAt });
  }
}

// PATCH /api/feeds?id=<id> -> partial update
export async function PATCH(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id)
      return errorResponse("Query parameter 'id' is required", 400, request, { startedAt });

    const existing = await prisma.feed.findUnique({ where: { id } });
    if (!existing) return errorResponse("Feed not found", 404, request, { startedAt });

    const result = validate(await request.json(), feedSchema, { partial: true });
    if (!result.ok) {
      return validationErrorResponse(result.errors, request, { startedAt });
    }
    const fields = result.data;

    const updated = await prisma.feed.update({
      where: { id },
      data: {
        ...(fields.title !== undefined && { title: fields.title }),
        ...(fields.description !== undefined && { description: fields.description }),
        ...(fields.link !== undefined && { link: fields.link }),
        ...(fields.language !== undefined && { language: fields.language }),
      },
    });

    return jsonResponse(updated, 200, request, { feedId: updated.id, startedAt });
  } catch (error) {
    console.error("PATCH /api/feeds failed:", error);
    return errorResponse("Invalid request body", 400, request, { startedAt });
  }
}

// DELETE /api/feeds?id=<id>
// Posts are removed with the feed via the schema's onDelete: Cascade rule.
export async function DELETE(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id)
      return errorResponse("Query parameter 'id' is required", 400, request, { startedAt });

    const existing = await prisma.feed.findUnique({ where: { id } });
    if (!existing) return errorResponse("Feed not found", 404, request, { startedAt });

    await prisma.feed.delete({ where: { id } });
    return jsonResponse({ deleted: id }, 200, request, { startedAt });
  } catch (error) {
    console.error("DELETE /api/feeds failed:", error);
    return errorResponse("Internal server error", 500, request, { startedAt });
  }
}
