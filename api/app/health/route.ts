// Healthcheck endpoint. Michael Teixeira.
//
// Actually queries the database rather than returning a hardcoded "ok" — a
// healthcheck that cannot fail tells you nothing. Returns 503 when the
// database is unreachable so orchestrators can act on it.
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
    await prisma.$queryRaw`SELECT 1`;

    const body = {
      status: "healthy",
      database: "connected",
      uptimeSeconds: Math.floor(process.uptime()),
      responseTimeMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    };

    logRequest(request, 200, { startedAt });
    return NextResponse.json(body, { status: 200, headers: corsHeaders });
  } catch (error) {
    console.error("Healthcheck failed:", error);

    // Not logged to the database — if the DB is down, the write would fail too.
    return NextResponse.json(
      {
        status: "unhealthy",
        database: "disconnected",
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
      { status: 503, headers: corsHeaders }
    );
  }
}
