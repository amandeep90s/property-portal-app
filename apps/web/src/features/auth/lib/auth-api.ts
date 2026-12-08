import { createApiClient, createAuthApi } from "@repo/api-client";

const apiClient = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1",
});

export const authApi = createAuthApi(apiClient);
