// OpenTelemetry registration for the frontend. Michael Teixeira.
//
// A separate service name from the API, so a trace that crosses from a page
// render into an API call shows both hops rather than one merged span.
import { registerOTel } from "@vercel/otel";

export function register() {
  registerOTel({ serviceName: process.env.OTEL_SERVICE_NAME ?? "rss-frontend" });
}
