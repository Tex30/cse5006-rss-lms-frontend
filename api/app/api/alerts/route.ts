// Operational alerts endpoint. Michael Teixeira.
import { NextRequest, NextResponse } from "next/server";
import { collectAlerts } from "@/lib/alerts";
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
    const alerts = await collectAlerts();
    logRequest(request, 200, { startedAt });
    return NextResponse.json(
      {
        alerts,
        counts: {
          error: alerts.filter((a) => a.severity === "error").length,
          warning: alerts.filter((a) => a.severity === "warning").length,
        },
        generatedAt: new Date().toISOString(),
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (error) {
    console.error("GET /api/alerts failed:", error);
    logRequest(request, 500, { startedAt });
    return NextResponse.json(
      { error: "Failed to collect alerts" },
      { status: 500, headers: corsHeaders }
    );
  }
}
