// CRUD endpoints for RSS feeds (channels). Michael Teixeira.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders, jsonResponse, errorResponse } from "@/lib/api-helpers";

// Runtime-only: these handlers query the database, so they must never be
// evaluated or cached at build time.
export const dynamic = "force-dynamic";

const PATH = "/api/feeds";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// GET /api/feeds          -> all feeds with a post count
// GET /api/feeds?id=<id>  -> a single feed including its posts
export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (id) {
      const feed = await prisma.feed.findUnique({
        where: { id },
        include: { posts: { orderBy: { publishedAt: "desc" } } },
      });
      if (!feed) return errorResponse("Feed not found", 404, PATH, "GET");
      return jsonResponse(feed, 200, PATH, "GET");
    }

    const feeds = await prisma.feed.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { posts: true } } },
    });
    return jsonResponse(feeds, 200, PATH, "GET");
  } catch (error) {
    console.error("GET /api/feeds failed:", error);
    return errorResponse("Internal server error", 500, PATH, "GET");
  }
}

// POST /api/feeds -> create a feed
export async function POST(request: NextRequest) {
  try {
    const { title, description, link, language } = await request.json();

    if (!title || !description || !link) {
      return errorResponse(
        "title, description and link are required",
        400,
        PATH,
        "POST"
      );
    }

    const feed = await prisma.feed.create({
      data: { title, description, link, ...(language && { language }) },
    });

    return jsonResponse(feed, 201, PATH, "POST");
  } catch (error) {
    console.error("POST /api/feeds failed:", error);
    return errorResponse("Invalid request body", 400, PATH, "POST");
  }
}

// PATCH /api/feeds?id=<id> -> partial update
export async function PATCH(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return errorResponse("Query parameter 'id' is required", 400, PATH, "PATCH");

    const existing = await prisma.feed.findUnique({ where: { id } });
    if (!existing) return errorResponse("Feed not found", 404, PATH, "PATCH");

    const body = await request.json();
    const updated = await prisma.feed.update({
      where: { id },
      data: {
        ...(body.title !== undefined && { title: body.title }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.link !== undefined && { link: body.link }),
        ...(body.language !== undefined && { language: body.language }),
      },
    });

    return jsonResponse(updated, 200, PATH, "PATCH");
  } catch (error) {
    console.error("PATCH /api/feeds failed:", error);
    return errorResponse("Invalid request body", 400, PATH, "PATCH");
  }
}

// DELETE /api/feeds?id=<id>
// Posts are removed with the feed via the schema's onDelete: Cascade rule.
export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return errorResponse("Query parameter 'id' is required", 400, PATH, "DELETE");

    const existing = await prisma.feed.findUnique({ where: { id } });
    if (!existing) return errorResponse("Feed not found", 404, PATH, "DELETE");

    await prisma.feed.delete({ where: { id } });
    return jsonResponse({ deleted: id }, 200, PATH, "DELETE");
  } catch (error) {
    console.error("DELETE /api/feeds failed:", error);
    return errorResponse("Internal server error", 500, PATH, "DELETE");
  }
}
