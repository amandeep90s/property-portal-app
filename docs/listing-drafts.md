# Listing draft API

This is a private draft foundation, not a publication workflow. Use synthetic
data until the applicable privacy and security reviews are complete. No route
here publishes listings, accepts evidence or images, or exposes drafts in
public search.

## Catalog reads

- `GET /api/v1/property-types?purpose=SALE&page=1&pageSize=20` returns active
  property types and their supported purposes. `purpose` is optional and may
  be `SALE`, `RENT`, `LEASE` or `PG`.
- `GET /api/v1/localities?countryCode=IN&stateCode=PB&cityName=Pathankot`
  returns active localities for a recognized city, including configured
  aliases. Both catalog routes are paginated with `page` and `pageSize`;
  page size is at most 50.

Country/state/city names and codes come from `country-state-city`. Localities
and property types are product-managed records; these routes do not seed them.
They can therefore return empty results until test or managed data exists.

## Seller drafts

An active, email-verified account with an `OWNER` or `DEALER` capability can
create and manage only its own drafts. An admin account cannot use these
routes. A verified phone and identity are not required merely to create a
draft; they remain prerequisites for the future publishing workflow.

- `POST /api/v1/listings/drafts` creates a draft.
- `GET /api/v1/listings/drafts` lists the caller's drafts; it accepts `page`
  and `pageSize`, with a maximum page size of 50.
- `GET /api/v1/listings/drafts/:id` reads one owned draft.
- `PATCH /api/v1/listings/drafts/:id` updates one owned draft.

These routes require authentication and return `Cache-Control: no-store` on
success. Non-owned, deleted or non-draft listings are not exposed through
these routes. Seller ID, status and slug are controlled by the server; a
draft's slug is stable when its title changes. Creation and updates have
transactional audit records without field values.

For example, the minimum create body is:

```json
{
  "title": "Synthetic plot",
  "description": "",
  "purpose": "SALE",
  "propertyTypeId": "<property-type-uuid>",
  "countryCode": "IN",
  "stateCode": "PB",
  "cityName": "Pathankot",
  "priceType": "TOTAL"
}
```

The selected type must be active and support the purpose. An optional
`localityId` must be active and belong to the canonical city. The API derives
country and state display names from the location catalog, rather than trusting
client-supplied names. If a referenced type or locality is later deactivated,
an edit must replace or clear the inactive reference.

Optional fields include `address`, `price`, `negotiable`, `areaValue`,
`areaUnit`, `areaBasis`, `bedrooms`, `bathrooms` and `furnishing`. Send whole
INR `price` as a decimal string, or `null` for price on request; `"0"` remains
an explicit zero. Send `areaValue` as a positive decimal string with at most
two fractional digits, together with `areaUnit`, or clear both with `null`.
Responses also use strings for price and area to avoid numeric precision loss.
Area normalization is not performed; edits to area or location clear any
previous normalized value.

Draft validation does not establish publication completeness or enforce
category-specific rental/PG rules. Property details, images, draft deletion,
listing authority, moderation, publication and public listing reads are not
implemented in this slice. IP limits are process-local; shared abuse controls
and trusted proxies are still required before deployment.

## Validation

Build the workspace before running API tests. Set
`LISTING_DRAFT_INTEGRATION_DATABASE_URL` only to a disposable database with
all migrations applied to enable the PostgreSQL draft tests; fixtures run in
a transaction that rolls back. The normal tests mock dependencies and do not
need catalog seed data.
