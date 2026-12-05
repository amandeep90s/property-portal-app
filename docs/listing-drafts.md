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
- `DELETE /api/v1/listings/drafts/:id` soft deletes one owned draft and
  returns 204 with no body. A nonexistent, already deleted, non-owned or
  non-draft listing returns 404.
- `GET /api/v1/listings/drafts/:id/details` returns saved property details,
  or `null` in the response envelope's `data` when none have been saved.
- `PATCH /api/v1/listings/drafts/:id/details` creates or partially updates the
  details. Omitted fields are unchanged; nullable fields can be cleared with
  `null`. At least one field is required.

These routes require authentication and return `Cache-Control: no-store` on
success. Non-owned, deleted or non-draft listings are not exposed through
these routes. Seller ID, status and slug are controlled by the server; a
draft's slug is stable when its title changes. Creation and updates have
transactional audit records without field values.
Deletion retains the listing and its details in the database, sets `deletedAt`,
and commits a deletion audit record in the same transaction. Deleted drafts
are excluded from all draft reads and edits. There is no restore or permanent
deletion endpoint in this slice.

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

## Property details

The details endpoint accepts `availabilityDate` (a calendar date in
`YYYY-MM-DD` form), `depositAmountInr`, `maintenanceAmountInr`,
`maintenanceIncluded`, `brokerageAmountInr`, `brokerageDisclosure`,
`pgPriceBasis`, `pgSharingCapacity`, `pgMeals`, `reraRegistrationNumber`,
`plotDimensions`, `facing`, `floorNumber`, `totalFloors`, `constructionYear`,
`possessionStatus`, `parking` and `gatedCommunity`. Money amounts are
non-negative whole-INR strings within the PostgreSQL BIGINT range; `null`
means unknown or unset and `"0"` remains an explicit zero. A negative floor
number may represent a basement; sharing capacity must be positive. RERA
numbers are seller-provided and not verified.

Details are private and updated under the same seller, draft-status and
soft-deletion checks as the draft. Updates and field-name-only audit records
commit together. The separate `listings.updated_at` is refreshed when details
change. Existing draft response shapes are unchanged.

Drafts may be incomplete: the API validates individual field types and ranges
but does not enforce category or purpose applicability, combinations such as
brokerage disclosure versus amount, or publication completeness. Such rules
must be enforced by the future submission workflow. Tenant preferences and
guest/gender rules are not accepted pending policy/legal review. Road width is
not accepted until its unit is specified. Additional attributes and mandatory
PG charges are not implemented.

See [Listing submission, moderation and discovery](listing-publication.md) for
the gated publication workflow and public listing reads. Listing authority and
image upload APIs are still not implemented. IP limits are process-local;
shared abuse controls and trusted proxies are still required before deployment.

## Validation

Build the workspace before running API tests. Set
`LISTING_DRAFT_INTEGRATION_DATABASE_URL` only to a disposable database with
all migrations applied to enable the PostgreSQL draft tests; fixtures run in
a transaction that rolls back. The normal tests mock dependencies and do not
need catalog seed data.
