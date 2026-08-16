// Author endpoints. Michael Teixeira.
//
// Authors became a first-class resource when they stopped being a string on
// Post. That means they can be listed and updated on their own — correcting a
// misspelled name is one PATCH here rather than an update across every post
// that person ever published, which is the practical reason the relation
// exists at all.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders, jsonResponse, errorResponse } from "@/lib/api-helpers";
import { validate, validationErrorResponse } from "@/lib/validation";
import { authorSchema } from "@/lib/schemas";

// Runtime-only: these handlers query the database, so they must never be
// evaluated or cached at build time.
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// GET /api/authors -> every author with a count of what they have published
export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const authors = await prisma.author.findMany({
      include: { _count: { select: { posts: true } } },
      orderBy: { name: "asc" },
    });
    return jsonResponse(authors, 200, request, { startedAt });
  } catch (error) {
    console.error("GET /api/authors failed:", error);
    return errorResponse("Internal server error", 500, request, { startedAt });
  }
}

// POST /api/authors -> create an author ahead of publishing anything
export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const result = validate(await request.json(), authorSchema);
    if (!result.ok) {
      return validationErrorResponse(result.errors, request, { startedAt });
    }
    const { name, email } = result.data;

    const existing = await prisma.author.findUnique({ where: { name } });
    if (existing) {
      // 409, not 400: the request was well formed, it just conflicts with
      // something already there.
      return errorResponse("An author with that name already exists", 409, request, {
        startedAt,
      });
    }

    const author = await prisma.author.create({
      data: { name, email: email || null },
    });
    return jsonResponse(author, 201, request, { startedAt });
  } catch (error) {
    console.error("POST /api/authors failed:", error);
    return errorResponse("Invalid request body", 400, request, { startedAt });
  }
}

// PATCH /api/authors?id=<id> -> rename or add contact details
export async function PATCH(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return errorResponse("Query parameter 'id' is required", 400, request, {
        startedAt,
      });
    }

    const existing = await prisma.author.findUnique({ where: { id } });
    if (!existing) return errorResponse("Author not found", 404, request, { startedAt });

    const result = validate(await request.json(), authorSchema, { partial: true });
    if (!result.ok) {
      return validationErrorResponse(result.errors, request, { startedAt });
    }
    const fields = result.data;

    const author = await prisma.author.update({
      where: { id },
      data: {
        ...(fields.name !== undefined && { name: fields.name }),
        ...(fields.email !== undefined && { email: fields.email || null }),
      },
    });
    return jsonResponse(author, 200, request, { startedAt });
  } catch (error) {
    console.error("PATCH /api/authors failed:", error);
    return errorResponse("Invalid request body", 400, request, { startedAt });
  }
}

// DELETE /api/authors?id=<id>
export async function DELETE(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return errorResponse("Query parameter 'id' is required", 400, request, {
        startedAt,
      });
    }

    const author = await prisma.author.findUnique({
      where: { id },
      include: { _count: { select: { posts: true } } },
    });
    if (!author) return errorResponse("Author not found", 404, request, { startedAt });

    // The schema's onDelete: Restrict would raise this as a database error
    // anyway; catching it here turns an opaque 500 into an explanation.
    if (author._count.posts > 0) {
      return errorResponse(
        `Cannot delete an author with ${author._count.posts} published posts`,
        409,
        request,
        { startedAt }
      );
    }

    await prisma.author.delete({ where: { id } });
    return jsonResponse({ deleted: id }, 200, request, { startedAt });
  } catch (error) {
    console.error("DELETE /api/authors failed:", error);
    return errorResponse("Internal server error", 500, request, { startedAt });
  }
}
