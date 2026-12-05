# Listing-authority evidence API

This is a **synthetic-data-only development foundation** for per-listing
authority review. It uses the private object-storage safeguards from the
verification-document service and is disabled unless
`VERIFICATION_DOCUMENTS_ENABLED=true` is set in development or test. An
environment setting does not prove that a file is synthetic; do not enable it
for real documents until the PRD's privacy/legal gate is approved.

The workflow records that evidence was reviewed for authority to advertise a
specific listing. It does not verify ownership, title or legal rights.

## Seller routes

- `POST /api/v1/listings/drafts/:id/authority` uploads one PDF, JPEG or PNG
  document (maximum 5 MiB) and creates a pending authority submission for an
  owned listing draft. The seller must be an active, email-verified
  `OWNER`/`DEALER` with verified phone and identity. It requires a matching
  evidence type: property tax record, utility bill, sale-deed excerpt or
  allotment letter for `OWNER`; owner authorization for an authorized
  representative or dealer.
- `GET /api/v1/seller/listing-authorizations?listingId=:uuid` returns the
  caller's submission history and rejection reasons for an owned listing.

Uploads are written to the configured private bucket and the listing,
authorization, document metadata and audit event are committed together. A
failed database write triggers object cleanup; cleanup failure returns a
service error and logs a reconciliation key without logging document data.
Document filenames are normalized to a generated name. Aadhaar and unsupported
document types are not accepted.

## Administrator routes

All routes require an active administrator MFA session and a matching
`LISTING_MODERATION` grant. City-scoped grants are checked against the listing
location.

- `GET /api/v1/admin/listing-authorizations` returns a paginated queue, with an
  optional `PENDING` or `UNDER_REVIEW` status filter.
- `GET /api/v1/admin/listing-authorizations/:id/documents` lists metadata for
  current evidence without returning storage keys.
- `POST /api/v1/admin/listing-authorizations/:id/documents/:documentId/access`
  creates a signed download URL that expires after 60 seconds.
- `POST /api/v1/admin/listing-authorizations/:id/start-review` moves a pending
  submission to `UNDER_REVIEW`.
- `POST /api/v1/admin/listing-authorizations/:id/approve` records an approval
  after a current evidence document exists.
- `POST /api/v1/admin/listing-authorizations/:id/reject` records a rejection
  reason.

Queue reads, evidence metadata reads, document-access requests and decisions
are audited transactionally. Seller contact data and storage keys are not
included in API responses. Real consent wording/versioning, retention and
deletion policy, malware scanning, review expiry/revocation, additional
evidence replacement, and owner confirmation remain future work.
