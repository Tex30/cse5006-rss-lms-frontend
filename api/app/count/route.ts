// Request-count and usage-statistics endpoint. Michael Teixeira.
//
// Counts are read from the RequestLog table rather than an in-memory counter,
// so the figures survive a container restart and give Assessment 3's reporting
// features real data to aggregate.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { corsHeaders, logRequest } from "@/lib/api-helpers";

// Runtime-only: these handlers query the database, so they must never be
// evaluated or cached at build time.
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [totalRequests, requestsLast24h, byPath, feedCount, postCount] =
      await Promise.all([
        prisma.requestLog.count(),
        prisma.requestLog.count({ where: { createdAt: { gte: oneDayAgo } } }),
        prisma.requestLog.groupBy({
          by: ["path"],
          _count: { path: true },
          orderBy: { _count: { path: "desc" } },
        }),
        prisma.feed.count(),
        prisma.post.count(),
      ]);

    const body = {
      totalRequests,
      requestsLast24h,
      requestsByPath: byPath.map((row) => ({
        path: row.path,
        count: row._count.path,
      })),
      feedStatistics: { feeds: feedCount, posts: postCount },
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };

    logRequest(request, 200, { startedAt });
    return NextResponse.json(body, { status: 200, headers: corsHeaders });
  } catch (error) {
    console.error("GET /count failed:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500, headers: corsHeaders }
    );
  }
}
