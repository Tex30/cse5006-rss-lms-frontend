// Metric snapshot capture and history. Michael Teixeira.
//
// POST writes a point-in-time rollup to MetricSnapshot; GET returns the stored
// history. The raw RequestLog rows remain the source of truth, but snapshots
// make the historical trend cheap to read and keep it after raw rows are
// pruned.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { collectMetrics } from "@/lib/metrics";
import { corsHeaders, logRequest } from "@/lib/api-helpers";

// Runtime-only: these handlers query the database, so they must never be
// evaluated or cached at build time.
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// GET /api/metrics/snapshot?limit=50 -> stored history, oldest first
export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? 50);
    const limit = Number.isFinite(limitParam)
      ? Math.min(Math.max(Math.trunc(limitParam), 1), 500)
      : 50;

    const snapshots = await prisma.metricSnapshot.findMany({
      orderBy: { capturedAt: "desc" },
      take: limit,
    });

    logRequest(request, 200, { startedAt });
    // Reversed so charts read left-to-right in chronological order.
    return NextResponse.json(snapshots.reverse(), {
      status: 200,
      headers: corsHeaders,
    });
  } catch (error) {
    console.error("GET /api/metrics/snapshot failed:", error);
    logRequest(request, 500, { startedAt });
    return NextResponse.json(
      { error: "Failed to read snapshots" },
      { status: 500, headers: corsHeaders }
    );
  }
}

// POST /api/metrics/snapshot -> capture the current metrics
export async function POST(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const metrics = await collectMetrics();

    const snapshot = await prisma.metricSnapshot.create({
      data: {
        totalRequests: metrics.totals.requests,
        uniqueClients: metrics.totals.uniqueClients,
        feedCount: metrics.totals.feeds,
        postCount: metrics.totals.posts,
        errorCount: metrics.totals.errors,
        avgDurationMs: metrics.totals.avgDurationMs,
        // Breakdowns keyed by id/name — stored as JSON because the set of
        // feeds and clients changes over time and doesn't fit fixed columns.
        perFeed: Object.fromEntries(
          metrics.requestsPerFeed.map((row) => [row.title, row.count])
        ),
        perClient: Object.fromEntries(
          metrics.requestsPerClient.map((row) => [row.clientId, row.count])
        ),
      },
    });

    logRequest(request, 201, { startedAt });
    return NextResponse.json(snapshot, { status: 201, headers: corsHeaders });
  } catch (error) {
    console.error("POST /api/metrics/snapshot failed:", error);
    logRequest(request, 500, { startedAt });
    return NextResponse.json(
      { error: "Failed to capture snapshot" },
      { status: 500, headers: corsHeaders }
    );
  }
}
