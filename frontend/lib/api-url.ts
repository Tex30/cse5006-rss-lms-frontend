// Where the API lives, decided in one place. Michael Teixeira.
//
// This was previously repeated in six files, each with its own fallback. That
// is fine until the address has to change for a deployment, at which point
// every copy has to be found. Deployment configuration should have a single
// source, the same way Assessment 1's data access did.
//
// There are three cases, and they are genuinely different:
//
//  1. SERVER-SIDE, in Docker — a React Server Component rendering inside the
//     frontend container reaches the API over Docker's internal network, at
//     http://api:3000. The browser has never heard of that name.
//
//  2. BROWSER-SIDE, in development — the browser is on the host machine, so it
//     uses the published port, http://localhost:4080. Different origin from the
//     frontend on :3000, which is why the API sends CORS headers.
//
//  3. BROWSER-SIDE, behind the reverse proxy — the frontend and API are served
//     from the SAME origin, so the browser uses relative paths and CORS stops
//     applying at all.

/**
 * Sentinel meaning "the API is on this same origin, use relative paths".
 *
 * A literal word rather than an empty string on purpose. NEXT_PUBLIC_ variables
 * are substituted into the bundle at build time, and an empty value is
 * indistinguishable from one that was never set — which would silently fall
 * back to localhost and break every browser-side page in a deployment. This
 * cannot be mistaken for absent.
 */
export const SAME_ORIGIN = "same-origin";

const configured = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4080";

/** The base URL the browser should use. Empty string means relative paths. */
const publicBaseUrl = configured === SAME_ORIGIN ? "" : configured;

/**
 * Base URL for an API call, correct for wherever this code is running.
 *
 * Returns "" when the API shares the frontend's origin, so callers can always
 * write `${apiBaseUrl()}/api/posts` and get either an absolute URL or the
 * relative path `/api/posts`.
 */
export function apiBaseUrl(): string {
  // No window object means this is running on the server.
  if (typeof window === "undefined") {
    return process.env.INTERNAL_API_URL ?? publicBaseUrl;
  }
  return publicBaseUrl;
}
