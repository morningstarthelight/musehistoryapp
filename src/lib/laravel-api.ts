// The Laravel API (docs/api-user-accounts.md, docs/api-cities.md), not the Expo API routes of lib/api.ts.
// No imports, so scripts/check-logic.mjs can run it in plain Node.

// A real iPhone cannot reach the Mac as "localhost": set EXPO_PUBLIC_API_URL (docs/run.md).
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

export type User = { name: string; email: string; email_verified_at: string | null };

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  status: number;
  errors: FieldErrors;
  retryAfter: number;

  constructor(status: number, message: string, errors: FieldErrors = {}, retryAfter = 0) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.retryAfter = retryAfter;
  }
}

type Options = { body?: object; token?: string | null };

export async function request<T = void>(method: string, path: string, { body, token }: Options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : undefined;
    } catch {
      if (response.ok) throw new ApiError(response.status, 'Not a JSON response');
    }
    if (!response.ok) {
      const retryAfter = Number(response.headers.get('Retry-After')) || 0;
      throw new ApiError(response.status, data?.message ?? '', data?.errors, retryAfter);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

/** What to show for a failed form. Messages that belong to no field sit under the key ''. */
export function formErrors(error: unknown, text: { offline: string; tooMany: string }): FieldErrors {
  if (error instanceof ApiError) {
    if (error.status === 422 && Object.keys(error.errors).length) return error.errors;
    if (error.status === 429) {
      return { '': [text.tooMany.replace('{s}', String(error.retryAfter || 60))] };
    }
  }
  return { '': [text.offline] };
}
