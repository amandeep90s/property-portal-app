import { ApiClientError } from "@repo/api-client";

export type ApiActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { status: number; message: string; requestId?: string } };

export async function runApiAction<T>(request: () => Promise<T>): Promise<ApiActionResult<T>> {
  try {
    return { ok: true, data: await request() };
  } catch (error) {
    if (error instanceof ApiClientError) {
      return {
        ok: false,
        error: {
          status: error.status,
          message: error.message,
          ...(error.requestId ? { requestId: error.requestId } : {}),
        },
      };
    }
    return {
      ok: false,
      error: {
        status: 0,
        message: "The service is temporarily unavailable. Please try again.",
      },
    };
  }
}

export function unwrapApiAction<T>(result: ApiActionResult<T>): T {
  if (result.ok) return result.data;
  throw new ApiClientError(result.error.status, undefined, result.error.requestId, result.error.message);
}
