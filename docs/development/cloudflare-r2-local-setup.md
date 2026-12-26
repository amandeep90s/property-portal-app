# Cloudflare R2 local setup

Configure separate public-media, private-listing-upload and private-evidence
storage boundaries for local development. The API uses Cloudflare R2's
S3-compatible interface; browsers load only opted-in public media through the
configured custom domain.

## Storage boundaries

| Purpose                          | Bucket access                                                | Contents                                         |
| -------------------------------- | ------------------------------------------------------------ | ------------------------------------------------ |
| `PUBLIC_MEDIA_BUCKET`            | Public read through its custom domain; server writes/deletes | Published property photos and seller avatars     |
| `PRIVATE_LISTING_UPLOADS_BUCKET` | Private                                                      | Draft photos and moderator/seller workflow reads |
| `PRIVATE_EVIDENCE_BUCKET`        | Private                                                      | Identity and listing-authority evidence          |

Use three distinct development buckets and separate bucket-scoped R2 tokens.
The API does not infer bucket privacy through `GetPublicAccessBlock` and never
falls back to public storage for private media. Do not enable `r2.dev` for any
bucket. Enable the custom domain only on the public-media bucket.

All S3 credentials and Cloudflare API tokens are server-side secrets. Put them
in the local API environment only; never commit `.env`, use `NEXT_PUBLIC_*`,
or expose credentials, private object keys or verification evidence to clients.

## Configure R2 and Cloudflare

1. Create three dedicated development buckets in Cloudflare R2.
2. Create a separate R2 API token for each bucket, scoped to that bucket with
   object read/write access. Do not grant bucket-wide permissions that the
   workflows do not need.
3. Keep public development URLs (`r2.dev`) disabled on all three buckets.
4. Attach a Cloudflare custom domain to the public-media bucket and use that
   HTTPS origin as `PUBLIC_MEDIA_BASE_URL`. Treat every object served here as
   downloadable; deleting an object and purging cache cannot retract copies
   already fetched by users.
5. Create a Cloudflare API token restricted to cache purge for the custom
   domain's zone. Record the zone ID and token for the API only.
6. Use the account endpoint
   `https://<CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com` and region `auto`.

## Configure the local API environment

The API loads `apps/.env` or the root `.env` used in this workspace. Add the
storage settings from `.env.example`. The worker also needs the API origin and
the shared worker secret; the API needs that same secret to authenticate the
internal cleanup endpoint:

```dotenv
LISTING_IMAGES_ENABLED=true
VERIFICATION_DOCUMENTS_ENABLED=true
API_BASE_URL=http://127.0.0.1:3001
WORKER_API_SECRET=<SHARED_RANDOM_SECRET_AT_LEAST_32_BYTES>

R2_REGION=auto
R2_ENDPOINT=https://<CLOUDFLARE_ACCOUNT_ID>.r2.cloudflarestorage.com

PRIVATE_LISTING_UPLOADS_BUCKET=property-portal-listing-private-dev
PRIVATE_LISTING_UPLOADS_ACCESS_KEY_ID=<PRIVATE_LISTING_TOKEN_ACCESS_KEY_ID>
PRIVATE_LISTING_UPLOADS_SECRET_ACCESS_KEY=<PRIVATE_LISTING_TOKEN_SECRET>

PRIVATE_EVIDENCE_BUCKET=property-portal-evidence-private-dev
PRIVATE_EVIDENCE_ACCESS_KEY_ID=<PRIVATE_EVIDENCE_TOKEN_ACCESS_KEY_ID>
PRIVATE_EVIDENCE_SECRET_ACCESS_KEY=<PRIVATE_EVIDENCE_TOKEN_SECRET>

PUBLIC_MEDIA_BUCKET=property-portal-public-media-dev
PUBLIC_MEDIA_BASE_URL=https://media.example.com
PUBLIC_MEDIA_ACCESS_KEY_ID=<PUBLIC_MEDIA_TOKEN_ACCESS_KEY_ID>
PUBLIC_MEDIA_SECRET_ACCESS_KEY=<PUBLIC_MEDIA_TOKEN_SECRET>
PUBLIC_MEDIA_CLOUDFLARE_ZONE_ID=<32_CHARACTER_ZONE_ID>
PUBLIC_MEDIA_CLOUDFLARE_API_TOKEN=<CACHE_PURGE_TOKEN>
```

Do not use the example placeholders literally. Keep existing settings such as
`DATABASE_URL`, `JWT_ACCESS_SECRET` and `AUTH_PROXY_SECRET`.
Use a distinct worker secret, keep it server-side, and configure the same
value for the API and worker processes. The worker permits plain HTTP only for
loopback API URLs in development/test; use HTTPS elsewhere.

`R2_REGION` must be `auto`; `R2_ENDPOINT` must be an HTTPS origin without
credentials, path, query or fragment. `PUBLIC_MEDIA_BASE_URL` must be an HTTPS
origin without credentials, path, query or fragment. Use different bucket
names and scoped R2 credentials for each boundary. Storage feature gates
remain independent: disabled private listing/evidence workflows do not need
their bucket credentials. Public-media URL generation and public-media writes
require its bucket configuration; deleting public objects also requires the
Cloudflare purge settings.

## Media lifecycle

- Draft uploads are normalized to JPEG and stored as
  `listing-images/<uuid>.jpg` in private listing storage.
- Seller and moderator galleries continue to use short-lived signed URLs.
- On successful moderation, private listing objects are copied to opaque
  `published-listing-images/<uuid>.jpg` keys in the public bucket. After the
  publication transaction commits, the private originals are removed. The
  public gallery returns CDN URLs only for currently eligible published
  listings.
- Pausing a listing or returning it to duplicate review copies the public
  objects back to private storage before deleting them from public media.
  Availability confirmation promotes those private objects again and removes
  the private copies after commit.
- Closing a listing removes copies from both buckets. Renewing an expired
  listing removes its old images and database references so the seller must
  upload fresh photos before resubmitting.
- Avatars are normalized and written directly to
  `profile-avatars/<user-id>/<uuid>.jpg` in the public bucket. Replacing or
  removing an avatar deletes the object and purges its URL.
- Verification documents use only the private-evidence bucket and retain
  authorized 60-second access URLs. Never copy them into public media.

R2, Cloudflare cache and PostgreSQL are not transactional. Expiry snapshots
image IDs in the status-change transaction and dispatches cleanup through the
worker outbox to the authenticated API route. Failed cleanup/cache purges are
retried through the outbox; restoration checks for an existing private copy
before copying again. Turbo environment allowlists are configured. Validate
the remaining lifecycle steps against development buckets before considering
DEV-01 complete. Existing private photos/avatars need migration only if the
source bucket already contains legacy objects.

## CORS

No bucket CORS rule is required. Uploads are sent through the web server and
API; browsers fetch published images from the public custom domain. The
private listing and evidence buckets are not accessed directly by browser
JavaScript.

## Validation checklist

1. Confirm the public custom domain serves an uploaded synthetic public-media
   object and all private buckets remain inaccessible over the public domain.
2. Upload a draft property photo. Confirm it exists only in the private listing
   bucket, draft/moderator views use a 60-second signed URL, and no object key
   or credentials appear in responses.
3. Approve a synthetic eligible listing. Manual development testing confirmed
   that photos move from private listing uploads to the public media bucket
   during publication. Separately verify commit ordering and the public gallery
   URL without an expiring query.
4. Pause a synthetic listing. Confirm its image moves back to private storage,
   the public copy is deleted and its URL is purged; confirm availability and
   verify it is promoted again.
5. Return a published listing to duplicate review and verify moderators can
   still access its private photos.
6. Close or renew synthetic listings. Confirm public URLs are purged; renewal
   clears old image records and requires new uploads.
7. Upload, replace and remove a synthetic seller avatar. Confirm the profile
   uses the public custom-domain URL and replacement/removal triggers cache
   purge.
8. Upload a synthetic verification document. Confirm it exists only in the
   private-evidence bucket and only authorized review flows can receive a
   short-lived URL.
9. Expire a synthetic published listing. Confirm its image IDs are queued
   transactionally, both bucket copies are removed, and its CDN URLs are purged.
10. Simulate a storage or purge failure. Confirm outbox retries are scheduled,
    restoration does not overwrite an existing private copy, and logs contain
    no secrets or evidence.
11. Confirm the source buckets contain no legacy media before skipping
    migration. New uploads and published objects are expected during testing.
