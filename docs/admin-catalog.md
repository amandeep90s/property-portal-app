# Admin catalog API

These endpoints manage product-owned property types and localities, not the
country/state/city catalog. All require an active admin MFA session and
`CONFIGURATION` permission checked in the database. Property types require a
GLOBAL grant. Localities require a GLOBAL grant or a CITY grant matching the
canonical country, state and city. A city grant does not authorize property
types. Lists are scoped and return an empty list when nothing is accessible;
an inaccessible or nonexistent record returns 404 on update. Creation without
the required permission returns 403. Successful responses use the standard
data/meta envelope and `Cache-Control: no-store`.

## Routes

- `GET /api/v1/admin/property-types` lists active and inactive property types.
- `POST /api/v1/admin/property-types` creates a type.
- `PATCH /api/v1/admin/property-types/:id` updates a type.
- `GET /api/v1/admin/localities` lists active and inactive accessible localities.
- `POST /api/v1/admin/localities` creates a locality.
- `PATCH /api/v1/admin/localities/:id` updates a locality.

Lists accept `page` (1–10,000, default 1) and `pageSize` (1–50, default 20)
and return `items`, `page`, `pageSize` and `hasMore` in `data`. A conflicting
slug returns 409. Creates require every field in these examples:

```json
{
  "name": "Synthetic property type",
  "slug": "synthetic-property-type",
  "sortOrder": 10,
  "isActive": true,
  "purposes": ["SALE", "RENT"]
}
```

```json
{
  "countryCode": "IN",
  "stateCode": "PB",
  "cityName": "Pathankot",
  "name": "Synthetic locality",
  "slug": "synthetic-locality",
  "aliases": ["Synthetic area"],
  "postalCode": null,
  "isActive": true
}
```

City values are resolved against `country-state-city` and stored canonically.
Slugs use lowercase ASCII letters, numbers and single hyphens; names and
aliases may use local languages. At most 30 aliases are accepted. Property
types must have at least one unique purpose from SALE, RENT, LEASE and PG.
PATCH accepts any non-empty subset of the mutable fields. `postalCode` may be
cleared with `null`; `aliases` and `purposes` replace their respective lists.
Slugs and locality city identifiers cannot be edited after creation, preventing
existing references from silently changing location or URL identity. To
relocate a locality, create a separate record and handle affected listings
through an explicit future workflow.

Removing a purpose used by any existing listing, including deleted or
historical listings, returns 409. Deactivation is allowed and hides the record
from active public catalog reads; existing drafts referencing it must replace
or clear that reference before they can be edited. The API does not delete
records, manage coordinates or edit the property type's attributes schema.
Audit records for successful writes commit in the same transaction and record
the actor, record ID and updated field names, not values.

## Validation

Build the workspace and run the API tests on a configured machine. To enable
the scoped PostgreSQL tests, set `ADMIN_AUTH_INTEGRATION_DATABASE_URL` to a
disposable database with all migrations applied. Fixtures run in a rollback
transaction. Scope and revocation are evaluated at the start of each database
statement; stricter serialization with concurrent grant changes requires
additional coordination before deployment.
