// OpenTelemetry registration for the API. Michael Teixeira.
//
// Next.js calls register() once when the server starts. registerOTel wires up
// automatic tracing, and the OTLP endpoint is read from the environment so the
// collector's address is deployment configuration rather than code.
//
// This runs alongside the RequestLog instrumentation, which answers a
// different question: the request log is aggregated into the product
// dashboard, while traces show where time went inside a single request.
import { registerOTel } from "@vercel/otel";

export function register() {
  registerOTel({ serviceName: process.env.OTEL_SERVICE_NAME ?? "rss-api" });
}
