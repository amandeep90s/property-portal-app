# Listing submission, moderation and discovery

This API slice adds a gated path from a seller draft to public listing reads.
It uses the existing listing states and does not accept image or authority
evidence uploads. Use only synthetic data until the privacy and security
reviews in the marketplace plan are complete.

## Seller submission

`POST /api/v1/listings/drafts/:id/submit` requires an active, email-verified
owner or dealer account with a verified phone. The listing must include a
description of at least 20 characters, price, area and unit, a specified area
basis, and locality. It must also have an unexpired verified identity record,
an approved unexpired listing-authority record submitted by that seller, and
at least one listing image. The API reports missing requirements in the
standard problem response's `errors` array without changing the draft. A
successful submission changes `DRAFT` to
`PENDING_REVIEW` and writes an audit record in the same transaction.

The current API supports the synthetic-only listing-authority submission and
review flow described in [Listing-authority evidence API](listing-authorizations.md).
It does not yet provide listing image upload; a photo record must be provisioned
through an approved development fixture before a draft can pass the photo gate.
Real authority documents remain disabled until privacy/legal approval. An admin
approval cannot bypass seller verification, authority evidence, or image
requirements.

## Administrator moderation

The `/api/v1/admin/listings` routes require an active administrator MFA session
and an applicable `LISTING_MODERATION` grant. City grants only see and act on
listings in their granted city; global grants cover all cities.

- `GET /api/v1/admin/listings` returns a paginated queue. `status` optionally
  filters to `PENDING_REVIEW` or `UNDER_REVIEW`.
- `GET /api/v1/admin/listings/:id` returns review fields for a listing in the
  moderator's scope, including its address and photo count. It does not return
  seller contact details or private evidence documents.
- `POST /api/v1/admin/listings/:id/start-review` moves a pending listing to
  `UNDER_REVIEW`.
- `POST /api/v1/admin/listings/:id/approve` publishes a listing under review
  only if phone, identity, authority and image gates still pass.
- `POST /api/v1/admin/listings/:id/reject` moves a listing under review to
  `REJECTED` and records the moderator's reason in the audit log.

Queue and review-detail reads and decisions are audited. Queue responses contain
listing summary fields; only the scoped review-detail route includes the exact
address. Neither response includes seller contact information or private
evidence documents. Image upload and review access URLs are not implemented
yet. Rejected listing editing and resubmission are also not included yet.

## Public discovery

- `GET /api/v1/listings` returns paginated, currently published listings and
  supports purpose, property type, location, locality, bedrooms, price range,
  and newest/price sorting filters.
- `GET /api/v1/listings/:slug` returns one currently published listing.

Public reads omit seller contact information, exact address, location
coordinates, and private evidence. Listings that are not `PUBLISHED`, have
been deleted, have expired, or belong to an inactive seller are excluded.
Image delivery, richer listing details, saved search, and enquiry workflows
remain separate work.
