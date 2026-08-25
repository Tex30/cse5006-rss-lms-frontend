// Where the API lives, resolved in one place. Michael Teixeira.

/**
 * Means "the API is on this origin, use relative paths".
 *
 * A word rather than an empty string: NEXT_PUBLIC_ values are inlined at build
 * time, and an empty one cannot be told apart from one that was never set.
 */
const SAME_ORIGIN = "same-origin";

const configured = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4080";
const publicBaseUrl = configured === SAME_ORIGIN ? "" : configured;

/**
 * Base URL for an API call. Server-rendered pages reach the API over the
 * Docker network; the browser uses the published port, or a relative path when
 * both are served from one origin.
 */
export function apiBaseUrl(): string {
  if (typeof window === "undefined") {
    return process.env.INTERNAL_API_URL ?? publicBaseUrl;
  }
  return publicBaseUrl;
}

/**
 * Base URL for a link the browser follows. Never the internal Docker address,
 * which a browser cannot resolve.
 */
export function browserBaseUrl(): string {
  return publicBaseUrl;
}
