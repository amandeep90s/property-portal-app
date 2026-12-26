# Cloudflare R2 local setup

Local development setup for private listing images and verification documents.
Both use Cloudflare R2's S3-compatible API through the shared
`S3ObjectStorageService`. Verification documents use the distinct
`verification-documents/` object prefix in the private bucket and are never
returned through public routes.

## Scope

- Listing images: seller draft uploads, draft galleries, cover/delete actions,
  public gallery and moderator gallery.
- Seller avatars: owner/dealer account uploads and removals use the same private
  bucket under `profile-avatars/<user-id>/`. Public seller profiles receive
  short-lived signed reads. Avatar operations require valid object storage
  configuration independently of the listing-image flag.
- Verification documents: signed-in identity submissions and authorized
  administrator review links. This flow is limited to local `development` and
  `test` environments and remains disabled unless explicitly enabled.
- Bucket and API token are for local development. Use a dedicated development
  bucket, never a production bucket.
- No production deployment, public bucket, `r2.dev` access, public custom
  domain, CDN, Cloudflare Images or direct browser-to-R2 upload changes are
  part of this setup.
- The API verifies configuration on image operations. R2 does not implement
  `GetPublicAccessBlock`, so bucket privacy cannot be inferred by the API;
  enforce it in Cloudflare and never fall back to public access.

## 1. Create a private R2 bucket

In the Cloudflare dashboard:

1. Open **R2 Object Storage** for the account and choose **Create bucket**.
2. Use a dedicated development name, for example
   `property-portal-listing-images-dev`.
3. Keep the bucket **private**:
   - Leave **Public Development URL** (`r2.dev`) disabled.
   - Do not attach a public custom domain.
   - Do not add public bucket read policies for listing images.
4. Note the account ID from the R2 overview or account home. The endpoint will
   be `https://<CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com`.

The API stores objects under server-generated `listing-images/<uuid>.jpg` keys
only. It does not use ACLs, public URLs or `ServerSideEncryption` headers.

## 2. Create a scoped R2 API token

1. Open **R2 Object Storage** → **Manage R2 API Tokens** → **Create API token**.
2. Give it a local-development description and restrict its permissions and
   bucket scope to the dedicated development bucket. The listing-image workflow
   needs object read/write access for draft upload, signed gallery reads and
   deletion (`Object Read & Write` restricted to that bucket is sufficient).
3. Copy the **Access Key ID** and **Secret Access Key** at creation time. These
   are server-only credentials:
   - Put them in the local API environment (`apps/.env`, the root `.env` used
     in this workspace, or the API process environment) only.
   - Do not commit `.env` or `apps/.env`, paste secrets into docs/chat, or use
     `NEXT_PUBLIC_*`.
   - Do not expose credentials in browser bundles, responses or logs.

Revoke or rotate the token if it is lost or exposed.

## 3. Configure the local API environment

The API's Nest config loads `apps/.env`, and the shared database package also
loads the existing root `.env`. Use whichever local API environment file you
already maintain (in this workspace that is the root `.env`), keep a single
copy, and never commit it. Set:

```dotenv
LISTING_IMAGES_ENABLED=true
OBJECT_STORAGE_BUCKET=property-portal-private-dev
OBJECT_STORAGE_REGION=auto
OBJECT_STORAGE_ENDPOINT=https://<CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com
OBJECT_STORAGE_ACCESS_KEY_ID=<SCOPED_R2_ACCESS_KEY_ID>
OBJECT_STORAGE_SECRET_ACCESS_KEY=<SCOPED_R2_SECRET_ACCESS_KEY>
VERIFICATION_DOCUMENTS_ENABLED=true
```

Both listing images and verification documents use these shared object-storage
settings. Listing images are stored under `listing-images/`; verification
documents are stored under `verification-documents/`. Feature-specific
`LISTING_IMAGES_ENABLED` and `VERIFICATION_DOCUMENTS_ENABLED` gates remain
independent. Keep the bucket private with `r2.dev` and public custom domains
disabled; the API does not rely on unsupported R2 public-access-block checks.

Keep the existing API values in that file such as `DATABASE_URL`,
`JWT_ACCESS_SECRET` and `AUTH_PROXY_SECRET`; `.env.example` is the reference for
the full local configuration.

Validation rules:

- `LISTING_IMAGES_ENABLED` must be `true` for image endpoints to use storage;
  otherwise they fail safely with service unavailable.
- All bucket, credential, region and endpoint values are required when enabled.
  When disabled, storage credentials are not required.
- `OBJECT_STORAGE_REGION` must be `auto`.
- `OBJECT_STORAGE_ENDPOINT` must be HTTPS with no path, query, fragment or
  embedded credentials; use the R2 endpoint
  `https://<CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com`.
- The endpoint is normalized to HTTPS origin; requests are signed with the
  configured credentials for 60-second signed GET URLs.

## 4. CORS

No bucket CORS rule is required for the current architecture:

- Uploads go from the browser to Next.js server actions, then from the API to
  R2 over the server-side S3-compatible client.
- Gallery images are loaded through short-lived signed GET URLs returned by the
  API, not by browser JavaScript multipart uploads.

If future work adds direct browser-to-R2 uploads, that separate design would
need bucket CORS limited to the web origin (for example
`http://localhost:3000`) with only the required methods (for example `PUT`) and
headers (`Content-Type`) plus server-issued presigned requests. Do not add
wildcard or public CORS/access as part of this setup; no direct-upload flow
exists today.

## 5. Verification and smoke checklist

### Automated and local checks

From the repository root:

```sh
pnpm --filter api check-types
pnpm --filter api lint
pnpm --filter api build
pnpm --filter api test:unit -- listing-images
pnpm --filter web check-types
pnpm --filter web lint
```

Mocked tests never require live Cloudflare credentials. Integration tests that
touch PostgreSQL use a disposable database only.

### Optional live R2 smoke test

The live smoke test is explicitly opt-in via
`LISTING_IMAGES_R2_SMOKE_TEST=true`, uses the configured dedicated development
bucket (the bucket name must include `dev`), uploads one temporary JPEG under
`listing-images/smoke-<uuid>.jpg`, reads it through a 60-second signed GET URL,
verifies JPEG inline metadata and deletion, then removes the object in cleanup.

Build the API first, then run from the repository root. Load the env file that
holds your local API values; the filtered command executes in `apps/api`, so
`../../.env` is the root `.env` used in this workspace (use
`../../apps/.env` if that is where you configured API values):

```sh
pnpm --filter api build
LISTING_IMAGES_R2_SMOKE_TEST=true \
  pnpm --filter api exec node --env-file=../../.env --experimental-vm-modules \
  ./node_modules/jest/bin/jest.js --runInBand test/listing-images.test.mjs \
  --testNamePattern="smoke uploads, reads and deletes"
```

Set `LISTING_IMAGES_R2_SMOKE_TEST=true` in the same environment or command only
when you intend to run the live test. Without that flag the live test is
skipped and no Cloudflare request is made. Do not run it against a production or
shared bucket.

### Manual upload/view/cover/delete smoke checklist

1. Start the database, API and web app with the local configuration:
   `pnpm dev` (web at `http://localhost:3000`, API at `http://localhost:3001`).
2. Sign in as an active, email-verified `OWNER` or `DEALER` seller and create or
   open a draft at `/seller/listings/new` or `/seller/listings/:id`.
3. Upload a valid JPEG, PNG or WebP image of at most 5 MiB from the draft
   photos section. Confirm:
   - The response/gallery has no storage key, credentials or provider error
     details.
   - The object exists in the dedicated R2 bucket at
     `listing-images/<uuid>.jpg`.
   - The draft gallery shows a 60-second signed URL (`expiresInSeconds: 60`)
     that loads as `image/jpeg` inline; the R2 response includes
     `private, no-store` caching metadata.
   - An unsupported, oversized, animated or mismatched file is rejected.
4. Upload a second image and select it as the cover. Confirm the cover flag and
   ordering change, the draft duplicate-match revision increments and an audit
   event is recorded; no image bytes are exposed publicly.
5. Delete an image. Confirm the image row is removed, a remaining image becomes
   cover when needed, the R2 object is deleted, and cleanup/reconciliation
   failures return a safe service-unavailable error without keys in the response
   or logs.
6. For the public gallery, publish an eligible listing through the existing
   moderation workflow, then open its gallery and/or request
   `GET /api/v1/listings/:slug/images`. Confirm gallery URLs are short-lived
   signed GET URLs for eligible published listings only and eligibility failures
   return not found.
7. As an administrator with matching `LISTING_MODERATION` scope, open
   `GET /api/v1/admin/listings/:id/images` and confirm the moderator gallery uses
   signed URLs and writes the existing audit record.
8. Verify negative configuration behavior: with
   `LISTING_IMAGES_ENABLED=false` or invalid/missing R2 settings, image endpoints
   fail safely (no public-storage fallback) and responses/logs contain no
   credentials, storage keys or raw provider errors.
9. In Cloudflare, confirm the bucket has no public `r2.dev` URL, no public custom
   domain and no public access policy, then remove any temporary smoke objects.

## Related documentation

- [Architecture](../ARCHITECTURE.md)
- [API](../API.md)
- [Database](../DATABASE.md)
- [Launch readiness](../launch-readiness.md)
- [Local development](../../README.md)
