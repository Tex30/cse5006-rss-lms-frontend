// Self-documenting API landing page. Michael Teixeira.
//
// Human-readable entry point for the API, listing every endpoint with a
// runnable example. Rendered on the server and reading the request's own Host
// header, so the examples show the correct base URL whether the API is reached
// on localhost or any other host — without hardcoding it.
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

const ENDPOINTS = [
  { method: "GET", path: "/api/posts", purpose: "All posts, newest first" },
  { method: "GET", path: "/api/posts?id=<id>", purpose: "A single post" },
  { method: "POST", path: "/api/posts", purpose: "Create a post" },
  { method: "PATCH", path: "/api/posts?id=<id>", purpose: "Update a post" },
  { method: "DELETE", path: "/api/posts?id=<id>", purpose: "Delete a post" },
  { method: "GET", path: "/api/feeds", purpose: "All feeds with post counts" },
  { method: "GET", path: "/api/feeds?id=<id>", purpose: "One feed and its posts" },
  { method: "POST", path: "/api/feeds", purpose: "Create a feed" },
  { method: "PATCH", path: "/api/feeds?id=<id>", purpose: "Update a feed" },
  { method: "DELETE", path: "/api/feeds?id=<id>", purpose: "Delete a feed" },
  { method: "GET", path: "/api/authors", purpose: "All authors with post counts" },
  { method: "POST", path: "/api/authors", purpose: "Create an author" },
  { method: "PATCH", path: "/api/authors?id=<id>", purpose: "Rename or add contact details" },
  { method: "DELETE", path: "/api/authors?id=<id>", purpose: "Delete an author with no posts" },
  { method: "GET", path: "/api/rss", purpose: "RSS 2.0 XML document" },
  { method: "GET", path: "/health", purpose: "Healthcheck — queries the database" },
  { method: "GET", path: "/count", purpose: "Request counts and feed statistics" },
  { method: "GET", path: "/api/metrics", purpose: "Everything the dashboard needs, in one call" },
  { method: "GET", path: "/api/alerts", purpose: "Current alert conditions" },
  { method: "GET", path: "/api/metrics/snapshot", purpose: "Stored metric history" },
  { method: "POST", path: "/api/metrics/snapshot", purpose: "Capture a snapshot now" },
  { method: "GET", path: "/api/report?days=7", purpose: "Period summary vs the period before" },
  { method: "GET", path: "/api/report?format=csv", purpose: "The same report as a CSV download" },
];

const METHOD_COLOURS: Record<string, string> = {
  GET: "var(--method-get)",
  POST: "var(--method-post)",
  PATCH: "var(--method-patch)",
  DELETE: "var(--method-delete)",
};

export default async function ApiLandingPage() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:4080";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const baseUrl = `${protocol}://${host}`;

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: "50rem",
        margin: "0 auto",
        padding: "2rem 1.5rem",
        lineHeight: 1.6,
      }}
    >
      <h1 style={{ marginBottom: "0.25rem" }}>RSS Server API</h1>
      <p style={{ color: "var(--muted)", marginTop: 0 }}>
        CSE5006 Assessment 3 — Michael Teixeira (23358037)
      </p>
      <p>
        REST API backing the RSS Hub frontend. Content is stored in PostgreSQL
        via Prisma and published as a standard RSS 2.0 document. Every request
        is recorded, and the metrics, alert and report endpoints aggregate that
        log for the dashboard.
      </p>

      <h2>Endpoints</h2>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left", borderBottom: "2px solid var(--border)" }}>
            <th style={{ padding: "0.5rem 0.5rem 0.5rem 0" }}>Method</th>
            <th style={{ padding: "0.5rem" }}>Path</th>
            <th style={{ padding: "0.5rem" }}>Purpose</th>
          </tr>
        </thead>
        <tbody>
          {ENDPOINTS.map((endpoint) => (
            <tr
              key={endpoint.method + endpoint.path}
              style={{ borderBottom: "1px solid var(--border-subtle)" }}
            >
              <td style={{ padding: "0.5rem 0.5rem 0.5rem 0" }}>
                <code
                  style={{
                    color: METHOD_COLOURS[endpoint.method],
                    fontWeight: 600,
                  }}
                >
                  {endpoint.method}
                </code>
              </td>
              <td style={{ padding: "0.5rem" }}>
                <code>{endpoint.path}</code>
              </td>
              <td style={{ padding: "0.5rem", color: "var(--muted)" }}>
                {endpoint.purpose}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Examples</h2>
      <p>curl:</p>
      <pre
        style={{
          background: "var(--surface)",
          color: "var(--foreground)",
          border: "1px solid var(--border-subtle)",
          padding: "1rem",
          borderRadius: "6px",
          overflowX: "auto",
          fontSize: "0.85rem",
        }}
      >
        <code>{`curl ${baseUrl}/api/posts
curl ${baseUrl}/health
curl ${baseUrl}/count

curl -X POST ${baseUrl}/api/posts \\
  -H "Content-Type: application/json" \\
  -d '{"title":"New post","author":"Michael Teixeira","description":"Created via the API","link":"http://localhost:3000","feedId":"00000000-0000-0000-0000-000000000001"}'`}</code>
      </pre>

      <p>PowerShell:</p>
      <pre
        style={{
          background: "var(--surface)",
          color: "var(--foreground)",
          border: "1px solid var(--border-subtle)",
          padding: "1rem",
          borderRadius: "6px",
          overflowX: "auto",
          fontSize: "0.85rem",
        }}
      >
        <code>{`Invoke-RestMethod -Uri "${baseUrl}/api/posts" -Method Get
Invoke-RestMethod -Uri "${baseUrl}/health" -Method Get`}</code>
      </pre>

      <h2>Feed output</h2>
      <p>
        {/* globals.css sets `a { color: inherit }`, so links need an explicit
            colour to read as links. */}
        <a href={`${baseUrl}/api/rss`} style={{ color: "var(--accent)", textDecoration: "underline" }}>
          {baseUrl}/api/rss
        </a>{" "}
        serves the database
        as an RSS 2.0 document with{" "}
        <code>Content-Type: application/rss+xml</code>, consumable by any
        standard feed reader.
      </p>
    </main>
  );
}
