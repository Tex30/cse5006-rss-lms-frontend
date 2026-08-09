// Shared API helpers: CORS, JSON responses and request logging. Michael Teixeira.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deriveClientId, extractUserAgent } from "@/lib/client-identity";

// The frontend runs on a different origin (port 3000) to this API (port 4080),
// so every response needs CORS headers or the browser blocks it.
export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Id",
};

/** Extra context a route can attach to its log entry. */
export interface LogContext {
  /** The feed this request concerned, where it concerned one. */
  feedId?: string | null;
  /** Handler start time from `Date.now()`, used to record duration. */
  startedAt?: number;
}

/**
 * Records one request against the RequestLog table, backing /count and the
 * dashboard metrics.
 *
 * Deliberately fire-and-forget: a logging failure must never turn a successful
 * API call into an error, so it swallows its own exceptions. Callers do not
 * await it.
 */
export function logRequest(
  request: NextRequest,
  status: number,
  context: LogContext = {}
): void {
  const { feedId = null, startedAt } = context;

  prisma.requestLog
    .create({
      data: {
        path: request.nextUrl.pathname,
        method: request.method,
        status,
        clientId: deriveClientId(request),
        userAgent: extractUserAgent(request),
        feedId,
        durationMs: startedAt ? Date.now() - startedAt : null,
      },
    })
    .catch((error) => console.error("Failed to log request:", error));
}

/** JSON response with CORS headers applied and the request recorded. */
export function jsonResponse(
  body: unknown,
  status: number,
  request: NextRequest,
  context: LogContext = {}
) {
  logRequest(request, status, context);
  return NextResponse.json(body, { status, headers: corsHeaders });
}

/** Error response in a consistent shape the frontend can rely on. */
export function errorResponse(
  message: string,
  status: number,
  request: NextRequest,
  context: LogContext = {}
) {
  logRequest(request, status, context);
  return NextResponse.json({ error: message }, { status, headers: corsHeaders });
}
