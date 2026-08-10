// Dashboard metrics endpoint. Michael Teixeira.
//
// Returns everything the dashboard needs in one request: totals, per-feed and
// per-client breakdowns, an hourly time series, feed status and content
// summaries. One round trip rather than six keeps the dashboard responsive
// and the client code simple.
import { NextRequest, NextResponse } from "next/server";
import { collectMetrics } from "@/lib/metrics";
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
    const metrics = await collectMetrics();
    logRequest(request, 200, { startedAt });
    return NextResponse.json(metrics, { status: 200, headers: corsHeaders });
  } catch (error) {
    console.error("GET /api/metrics failed:", error);
    logRequest(request, 500, { startedAt });
    return NextResponse.json(
      { error: "Failed to collect metrics" },
      { status: 500, headers: corsHeaders }
    );
  }
}
