// Period report endpoint. Michael Teixeira.
//
// GET /api/report?days=7            -> JSON summary of the period
// GET /api/report?days=7&format=csv -> the daily breakdown as a CSV download
//
// One resource, two representations, chosen by a query parameter. The CSV
// response sets Content-Disposition so a browser saves it rather than
// rendering it as text.
import { NextRequest, NextResponse } from "next/server";
import { collectReport, reportToCsv } from "@/lib/report";
import { corsHeaders, errorResponse, logRequest } from "@/lib/api-helpers";

// Runtime-only: these handlers query the database, so they must never be
// evaluated or cached at build time.
export const dynamic = "force-dynamic";

/** Longest period the report will build in one request. */
const MAX_DAYS = 90;

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(request: NextRequest) {
  const startedAt = Date.now();
  try {
    const raw = request.nextUrl.searchParams.get("days") ?? "7";
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 1) {
      // A bad parameter is the caller's mistake, not the server's, so it is a
      // 400 rather than a silent fallback to the default.
      return errorResponse(
        "The days parameter must be a positive number",
        400,
        request,
        { startedAt }
      );
    }
    const days = Math.min(Math.trunc(parsed), MAX_DAYS);

    const report = await collectReport(days);

    if (request.nextUrl.searchParams.get("format") === "csv") {
      const filename = `rss-report-${report.period.end.slice(0, 10)}.csv`;
      logRequest(request, 200, { startedAt });
      return new NextResponse(reportToCsv(report), {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    logRequest(request, 200, { startedAt });
    return NextResponse.json(report, { status: 200, headers: corsHeaders });
  } catch (error) {
    console.error("GET /api/report failed:", error);
    logRequest(request, 500, { startedAt });
    return NextResponse.json(
      { error: "Failed to build the report" },
      { status: 500, headers: corsHeaders }
    );
  }
}
