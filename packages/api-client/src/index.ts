import {
  apiErrorResponseSchema,
  apiSuccessResponseSchema,
  type ApiErrorResponse,
} from "@repo/contracts";
import type { ZodType } from "zod";

export { createAuthApi } from "./auth.js";
export { createAdminAuthApi } from "./admin-auth.js";

export interface ApiClientOptions {
  baseUrl: string;
  fetcher?: typeof fetch;
  credentials?: RequestCredentials;
}

export type ApiClient = ReturnType<typeof createApiClient>;

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly problem?: ApiErrorResponse,
    readonly requestId?: string,
    message?: string,
  ) {
    super(
      message ?? problem?.detail ?? `API request failed with status ${status}.`,
    );
    this.name = "ApiClientError";
  }
}

export function createApiClient(options: ApiClientOptions) {
  const fetcher = options.fetcher ?? globalThis.fetch;
  if (!fetcher) throw new Error("Fetch is not available in this environment.");

  async function send(path: string, init: RequestInit): Promise<Response> {
    const baseUrl = `${options.baseUrl.replace(/\/+$/, "")}/`;
    const url = new URL(path.replace(/^\/+/, ""), baseUrl);
    const headers = new Headers(init.headers);
    if (!headers.has("Accept")) {
      headers.set("Accept", "application/json, application/problem+json");
    }
    return fetcher(url, {
      ...init,
      headers,
      credentials: init.credentials ?? options.credentials ?? "include",
    });
  }

  async function throwForError(response: Response): Promise<never> {
    const body = await readJson(response);
    const parsed = apiErrorResponseSchema.safeParse(body);
    const headerRequestId = response.headers.get("X-Request-Id") ?? undefined;
    throw new ApiClientError(
      response.status,
      parsed.success ? parsed.data : undefined,
      parsed.success ? parsed.data.requestId : headerRequestId,
    );
  }

  return {
    async request<T>(
      path: string,
      dataSchema: ZodType<T>,
      init: RequestInit = {},
    ): Promise<T> {
      const response = await send(path, init);
      if (!response.ok) return throwForError(response);
      if (response.status === 204) {
        throw new ApiClientError(
          response.status,
          undefined,
          response.headers.get("X-Request-Id") ?? undefined,
          "Expected a response body but the API returned 204 No Content.",
        );
      }

      const body = await readJson(response);
      const parsed = apiSuccessResponseSchema(dataSchema).safeParse(body);
      if (!parsed.success) {
        throw new ApiClientError(
          response.status,
          undefined,
          response.headers.get("X-Request-Id") ?? undefined,
          "The API success response did not match the expected contract.",
        );
      }
      return parsed.data.data;
    },

    async requestNoContent(
      path: string,
      init: RequestInit = {},
    ): Promise<void> {
      const response = await send(path, init);
      if (!response.ok) return throwForError(response);
      if (response.status !== 204) {
        throw new ApiClientError(
          response.status,
          undefined,
          response.headers.get("X-Request-Id") ?? undefined,
          `Expected 204 No Content but the API returned ${response.status}.`,
        );
      }
    },
  };
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}
