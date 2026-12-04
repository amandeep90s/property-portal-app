# Typed API client

The `@repo/api-client` package accepts a base URL, endpoint path and Zod payload schema. It validates the standard response envelope, returns the typed `data` payload, includes credentials by default for the web session cookies, and throws `ApiClientError` with the HTTP status, parsed Problem Details and request ID for API errors.

```ts
import { createApiClient } from "@repo/api-client";
import { sessionResponseSchema } from "@repo/contracts";

const api = createApiClient({ baseUrl: "http://localhost:3001/api/v1" });
const session = await api.request("/auth/login", sessionResponseSchema, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});
```

Use `requestNoContent` for endpoints whose successful status is `204`. The client rejects malformed success envelopes instead of returning unvalidated data.
