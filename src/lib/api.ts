// Shared helpers for Route Handlers: one JSON response shape, one error type,
// and one place that turns thrown errors into safe HTTP responses.
//
// Success:  { "data": ... }
// Failure:  { "error": { "code": "...", "message": "...", "fields"?: {...} } }
//
// `code` is a stable English identifier for the frontend to branch on.
// `message` is English text that is safe to show to the user.

import { unstable_rethrow } from 'next/navigation';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string[]>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const SLOT_UNAVAILABLE_MESSAGE =
  'This appointment is no longer available. Please choose another time.';

export const apiErrors = {
  unauthorized: () => new ApiError(401, 'UNAUTHORIZED', 'You must sign in first.'),
  forbidden: () => new ApiError(403, 'FORBIDDEN', 'You do not have permission to do this.'),
  notFound: (message: string) => new ApiError(404, 'NOT_FOUND', message),
  conflict: (code: string, message: string) => new ApiError(409, code, message),
  badRequest: (code: string, message: string) => new ApiError(400, code, message),
  validation: (fields: Record<string, string[]>) =>
    new ApiError(400, 'VALIDATION_ERROR', 'Some of the submitted data is invalid.', fields),
};

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

function errorResponse(error: ApiError): NextResponse {
  return NextResponse.json(
    {
      error: {
        code: error.code,
        message: error.message,
        ...(error.fields ? { fields: error.fields } : {}),
      },
    },
    { status: error.status },
  );
}

/** Validates a value with a Zod schema; throws a 400 ApiError listing the bad fields. */
export function parseWith<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  const flattened = z.flattenError(result.error);
  const fields: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(flattened.fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) fields[field] = messages as string[];
  }
  if (flattened.formErrors.length > 0) fields['_form'] = flattened.formErrors;
  throw apiErrors.validation(fields);
}

/** Reads and validates a JSON request body. */
export async function readJson<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<z.output<S>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw apiErrors.badRequest('INVALID_JSON', 'The request body is not valid JSON.');
  }
  return parseWith(schema, body);
}

/** True when a database error is a PostgreSQL unique violation (SQLSTATE 23505). */
export function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth += 1) {
    const candidate = current as { sqlState?: unknown; code?: unknown; cause?: unknown };
    if (candidate.sqlState === '23505' || candidate.code === '23505') return true;
    current = candidate.cause;
  }
  return false;
}

/**
 * Wraps a Route Handler so every thrown error becomes a consistent JSON
 * response. Unknown errors are logged on the server and reported to the client
 * as a generic 500, never with a stack trace or database details.
 */
export function route<Context>(
  handler: (request: NextRequest, context: Context) => Promise<Response>,
): (request: NextRequest, context: Context) => Promise<Response> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiError) return errorResponse(error);

      // Next.js signals some control flow (such as leaving prerendering during
      // a build) by throwing. Those are not failures and must reach Next.js.
      unstable_rethrow(error);

      console.error(`[api] ${request.method} ${request.nextUrl.pathname} failed`, error);
      return errorResponse(
        new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again later.'),
      );
    }
  };
}
