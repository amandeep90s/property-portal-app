# API error conventions

All errors returned by `/api/v1` use the `application/problem+json` media type and the same Problem Details shape. The HTTP status remains authoritative and is repeated in the response body.

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Validation failed",
  "instance": "/api/v1/listings/drafts",
  "requestId": "5c226e25-160e-43e4-943b-755ed4844373",
  "errors": [{ "path": "price", "message": "Expected a positive integer" }]
}
```

- `type` is `about:blank`; `title` is the HTTP reason phrase and `status` matches the HTTP response status.
- `detail` is a safe, user-facing explanation. Unexpected server errors use a generic detail and never expose exception messages or stack traces.
- `instance` is the request path without its query string.
- `requestId` is a server-generated UUID. It is returned in both the body and the `X-Request-Id` header and is included in request logs.
- `errors` is optional and contains field-level validation issues. An empty `path` means the issue applies to the request as a whole.
- Clients should branch on `status` or a documented application code when one is introduced, and display `detail` rather than parsing `title`.

Unhandled 5xx exceptions are logged with the request ID. Client errors are returned without logging request bodies or sensitive values.
