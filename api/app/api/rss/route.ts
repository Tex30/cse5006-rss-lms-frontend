// RSS 2.0 feed output — the actual "RSS Server". Michael Teixeira.
//
// Serves database content as a valid RSS 2.0 XML document with
// Content-Type: application/rss+xml, so any standard RSS reader (or the
// project's own RSS Client page) can consume it.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders, logRequest } from "@/lib/api-helpers";

// Runtime-only: these handlers query the database, so they must never be
// evaluated or cached at build time.
export const dynamic = "force-dynamic";

/**
 * Escapes the five XML predefined entities. Without this, a post title
 * containing & or < produces a malformed document that readers reject.
 */
function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// GET /api/rss              -> every post, across all feeds
// GET /api/rss?feedId=<id>  -> a single feed's posts
export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const feedId = request.nextUrl.searchParams.get("feedId");

    const feed = feedId
      ? await prisma.feed.findUnique({ where: { id: feedId } })
      : await prisma.feed.findFirst({ orderBy: { createdAt: "asc" } });

    if (!feed) {
      logRequest(request, 404, { startedAt });
      return new NextResponse("No feed found", {
        status: 404,
        headers: corsHeaders,
      });
    }

    const posts = await prisma.post.findMany({
      where: feedId ? { feedId } : undefined,
      orderBy: { publishedAt: "desc" },
      take: 50,
      // The author is a relation now, so it has to be joined in — the name is
      // what goes into the feed, and every item needs one.
      include: { author: { select: { name: true } } },
    });

    const items = posts
      .map((post) => {
        // <enclosure> is the RSS-standard way to attach an image to an item.
        const enclosure = post.imageUrl
          ? `\n      <enclosure url="${escapeXml(post.imageUrl)}" type="image/jpeg" />`
          : "";
        const category = post.category
          ? `\n      <category>${escapeXml(post.category)}</category>`
          : "";

        return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(post.link)}</link>
      <description>${escapeXml(post.description)}</description>
      <author>${escapeXml(post.author.name)}</author>
      <guid isPermaLink="false">${escapeXml(post.guid)}</guid>
      <pubDate>${post.publishedAt.toUTCString()}</pubDate>${category}${enclosure}
    </item>`;
      })
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(feed.title)}</title>
    <link>${escapeXml(feed.link)}</link>
    <description>${escapeXml(feed.description)}</description>
    <language>${escapeXml(feed.language)}</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <generator>CSE5006 RSS Server</generator>
${items}
  </channel>
</rss>`;

    // This is the request most worth attributing: it's a client actually
    // consuming a feed, which is what "requests per feed" is measuring.
    logRequest(request, 200, { feedId: feed.id, startedAt });
    return new NextResponse(xml, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/rss+xml; charset=utf-8",
      },
    });
  } catch (error) {
    console.error("GET /api/rss failed:", error);
    logRequest(request, 500, { startedAt });
    return new NextResponse("Internal server error", {
      status: 500,
      headers: corsHeaders,
    });
  }
}
