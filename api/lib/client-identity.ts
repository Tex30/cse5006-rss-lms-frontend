// Deriving a stable, non-identifying caller ID from a request. Michael Teixeira.
import { createHash } from "crypto";
import type { NextRequest } from "next/server";

/**
 * Returns a stable identifier for whoever made this request, used for the
 * per-client and unique-client metrics.
 *
 * Preference order:
 *   1. An `X-Client-Id` header, if the caller supplies one. RSS readers and
 *      other API consumers can identify themselves this way, which is more
 *      reliable than inferring identity from the network.
 *   2. A hash of the client IP plus user agent.
 *
 * The IP is hashed rather than stored. An IP address is personal data, and
 * the dashboard only ever needs to count distinct callers and group requests
 * by them — neither of which requires knowing who they actually are. Hashing
 * keeps those metrics working while storing nothing that identifies a person.
 */
export function deriveClientId(request: NextRequest): string {
  const supplied = request.headers.get("x-client-id");
  if (supplied) return `client_${supplied.slice(0, 64)}`;

  // Behind a proxy the real client is the first entry in X-Forwarded-For;
  // the remaining entries are the proxies it passed through.
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0].trim() ??
    request.headers.get("x-real-ip") ??
    "unknown-ip";

  const userAgent = request.headers.get("user-agent") ?? "unknown-agent";

  const digest = createHash("sha256")
    .update(`${ip}|${userAgent}`)
    .digest("hex");

  // Truncated for readability on the dashboard. 12 hex chars is 48 bits —
  // ample to keep the handful of clients this app sees distinct.
  return `anon_${digest.slice(0, 12)}`;
}

/** Truncated so a hostile or malformed agent string can't bloat the table. */
export function extractUserAgent(request: NextRequest): string | null {
  return request.headers.get("user-agent")?.slice(0, 256) ?? null;
}
