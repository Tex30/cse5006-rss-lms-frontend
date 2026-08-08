// Shared API helpers: CORS, JSON responses and request logging. Michael Teixeira.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// The frontend runs on a different origin (port 3000) to this API (port 4080),
// so every response needs CORS headers or the browser blocks it.
export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

/**
 * Records one request against the RequestLog table, backing the /count
 * endpoint. Deliberately fire-and-forget: a logging failure must never turn a
 * successful API call into an error, so it swallows its own exceptions.
 */
export function logRequest(path: string, method: string, status: number): void {
  prisma.requestLog
    .create({ data: { path, method, status } })
    .catch((error) => console.error("Failed to log request:", error));
}

/** JSON response with CORS headers applied and the request recorded. */
export function jsonResponse(
  body: unknown,
  status: number,
  path: string,
  method: string
) {
  logRequest(path, method, status);
  return NextResponse.json(body, { status, headers: corsHeaders });
}

/** Error response in a consistent shape the frontend can rely on. */
export function errorResponse(
  message: string,
  status: number,
  path: string,
  method: string
) {
  logRequest(path, method, status);
  return NextResponse.json({ error: message }, { status, headers: corsHeaders });
}
