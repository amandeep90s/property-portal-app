# API success responses

Every successful HTTP API response with a body uses this envelope:

```json
{
  "data": { "message": "Signed out" },
  "meta": { "requestId": "01953d32-62b9-7a52-97df-d76a72b6c0d2" }
}
```

- `data` is the endpoint's existing payload. Pagination and other endpoint-specific fields remain inside it.
- `meta.requestId` matches the `X-Request-Id` response header and the request log entry.
- The HTTP status code remains authoritative; the envelope does not duplicate it.
- `HEAD` and `204 No Content` responses remain bodyless.
- Errors use the Problem Details format described in [API error conventions](api-errors.md).

The Nest global interceptor applies the envelope to HTTP controller responses. `ApiZodResponse` adds the same envelope to each response schema in OpenAPI.
