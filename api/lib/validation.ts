// Reusable request validation. Michael Teixeira.
//
// Assessment 2 validated inside each route handler — a chain of `if (!title)`
// checks that confirmed a field was present and nothing more. That left three
// problems: the same checks were rewritten per route, a field could be the
// wrong type entirely and still pass, and a caller sending three bad fields
// only ever heard about the first.
//
// A schema is declared once per resource and describes the shape; this module
// enforces it and reports every problem at once. Hand-written rather than
// pulled from a library because the rule set here is small, and being able to
// account for every line of it is worth more than the features of a dependency
// this project would use a tenth of.
import { NextRequest, NextResponse } from "next/server";
import { corsHeaders, logRequest, type LogContext } from "@/lib/api-helpers";

export type FieldType = "string" | "url" | "uuid" | "text";

export interface FieldRule {
  type: FieldType;
  required?: boolean;
  /** Minimum length after trimming. */
  min?: number;
  /** Maximum length, guarding against a caller posting a novel into a title. */
  max?: number;
}

export type Schema = Record<string, FieldRule>;

export interface FieldError {
  field: string;
  message: string;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: FieldError[] };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Only http and https are accepted. `new URL()` alone would happily pass
 * `javascript:alert(1)`, which would then be published into a feed and
 * rendered as a link by every subscriber.
 */
function isSafeUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function checkField(
  field: string,
  raw: unknown,
  rule: FieldRule
): { value?: string; error?: FieldError } {
  const fail = (message: string) => ({ error: { field, message } });

  if (typeof raw !== "string") {
    return fail(`${field} must be a string`);
  }

  const value = raw.trim();

  // An empty string is treated as absent rather than as a valid value: a form
  // that submits every field always sends "" for the ones left blank.
  if (value.length === 0) {
    if (rule.required) return fail(`${field} is required`);
    return { value: "" };
  }

  if (rule.min !== undefined && value.length < rule.min) {
    return fail(`${field} must be at least ${rule.min} characters`);
  }
  if (rule.max !== undefined && value.length > rule.max) {
    return fail(`${field} must be ${rule.max} characters or fewer`);
  }
  if (rule.type === "url" && !isSafeUrl(value)) {
    return fail(`${field} must be a valid http or https URL`);
  }
  if (rule.type === "uuid" && !UUID_PATTERN.test(value)) {
    return fail(`${field} must be a valid id`);
  }

  return { value };
}

/**
 * Validates a request body against a schema.
 *
 * `partial` mode backs PATCH: absent fields are skipped entirely rather than
 * reported missing, so a partial update never has to resend the whole record.
 * Fields that *are* supplied are validated exactly as strictly.
 */
export function validate<T extends Record<string, string>>(
  body: unknown,
  schema: Schema,
  options: { partial?: boolean } = {}
): ValidationResult<T> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, errors: [{ field: "body", message: "Expected a JSON object" }] };
  }

  const source = body as Record<string, unknown>;
  const data: Record<string, string> = {};
  const errors: FieldError[] = [];

  for (const [field, rule] of Object.entries(schema)) {
    const supplied = source[field];

    if (supplied === undefined || supplied === null) {
      if (options.partial) continue;
      if (rule.required) errors.push({ field, message: `${field} is required` });
      continue;
    }

    const { value, error } = checkField(field, supplied, rule);
    // Every field is checked before returning, so the caller is told about all
    // of its mistakes at once rather than discovering them one request apart.
    if (error) errors.push(error);
    else if (value !== undefined) data[field] = value;
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: data as T };
}

/** 400 response listing every field that failed, with CORS and logging applied. */
export function validationErrorResponse(
  errors: FieldError[],
  request: NextRequest,
  context: LogContext = {}
) {
  logRequest(request, 400, context);
  return NextResponse.json(
    {
      error: "Validation failed",
      details: errors,
    },
    { status: 400, headers: corsHeaders }
  );
}
