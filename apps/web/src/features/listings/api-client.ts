import { createApiClient } from "@repo/api-client";

export const listingsApiClient = createApiClient({
  baseUrl: `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"}/api/v1`,
});
