# Listings and discovery requirements

Requirements for property inventory, moderation, customer search and listing
freshness. Current API behavior is documented in
[Listing submission, moderation and discovery](../API.md#listing-submission-moderation-and-discovery).

## Inventory

- **LST-01 — Purposes:** Support sale, rent, lease and PG.
- **LST-02 — Categories:** Support plot/land, house, villa, apartment/flat,
  builder floor, studio, farmhouse, shop/showroom, office, warehouse,
  industrial, PG and a moderated “other” category.
- **LST-03 — Location:** Launch in Pathankot. Use product-managed localities
  and aliases; do not expose exact private addresses or coordinates publicly.
- **LST-04 — Area:** Preserve entered amount, unit and basis. Support sq ft,
  sq yd, sq m, marla, kanal and acres. Do not apply a universal marla/kanal
  conversion without validated local rules.
- **LST-05 — Pricing:** Store whole INR asking amounts. Missing price means
  “Price on request,” not zero. Distinguish zero/no charge from unknown.
- **LST-06 — Rental/PG:** Show rent, deposit, maintenance, brokerage and
  availability. For PG, show price basis, occupancy/sharing, meals and required
  charges where supplied. Do not infer sensitive tenant preferences.
- **LST-07 — Media:** Show listing photos while keeping verification evidence
  private. Public gallery access is limited to eligible published listings.

## Lifecycle and moderation

Valid statuses include `DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `REJECTED`,
`PAUSED`, `SOLD`, `RENTED`, `LEASED`, `EXPIRED` and `ARCHIVED`.

- Require moderator approval before initial publication.
- Moderation covers scams/spam, duplicates, misleading prices, location,
  images, completeness, prohibited content and contact details that bypass
  contact reveal.
- Seller may pause, confirm availability, close as sold/rented/leased, or renew
  an expired listing to draft for resubmission and moderation.
- A paused listing resumes only after availability is reconfirmed.
- Published listings expire after a configured lifetime (currently 60–90 days,
  default 90). Do not treat edits alone as availability confirmation.
- Exclude unpublished, deleted, expired, unavailable and inactive-seller
  listings from active public results.
- Keep listing history and moderation decisions auditable.

## Duplicate review

- Generate candidates on submission and material edits using location,
  property details, normalized text and image similarity. Seller/contact overlap
  is supporting evidence; price is weak evidence.
- Calibrate thresholds against reviewed local inventory. Same-seller exact
  repeats should direct sellers to edit or renew the existing listing.
- Cross-seller matches are candidates only. A human must decide duplicate,
  not-duplicate or authorized co-listing; never auto-merge or reject solely on
  a score or reused image.
- Keep matched-signal summaries free of private contact and document data.
- Preserve decisions and reasons, allow sellers to appeal, and allow customers
  to report suspected duplicates.

The API accepts customer and visitor duplicate reports at
`POST /listings/:id/duplicate-reports`; reports enter the existing moderator
queue. Listing submission now generates bounded candidates from matching
location/category, normalized text, area and image hashes, but does not
automatically reject or merge listings. Matching thresholds still require
calibration against reviewed local inventory, and regeneration after material
edits is not yet implemented.

## Discovery

P0 search covers purpose, type, city/locality, price, area and relevant
property-specific fields; sorting includes newest and price order. Distinct
trust filters must not conflate identity, dealer business and listing
authority. Support common locality spellings and transliterations.

P1: saved listings, saved searches/alerts, and seller-confirmed viewing
requests. Viewing requests are not reservations and must not accept deposits.

Saved-listing API support is implemented for authenticated users: users can
save, list and remove their own currently public listings. Listings that are no
longer publicly eligible are omitted from saved-list responses. Saved-search
CRUD is implemented for authenticated users using validated public listing
filters; saved criteria are account-scoped and alerts default to `OFF`.
Customers may opt into daily or weekly email digests of newly published,
currently public matching listings. Alert delivery requires the saved-search
migration and worker email configuration. The initial public discovery web
implementation is in progress:
search filters and sorting are URL-backed, public listing results are shown
with loading, empty and error states, and property-type/locality options come
from the API catalog. The current public listing API does not support area
range filters, so that acceptance item remains outstanding. Saved-listing,
saved-search, listing-detail and contact/enquiry screens remain unimplemented.

Public pages should be mobile-friendly, index only eligible listings, use
truthful structured data and metadata, and never expose private addresses,
coordinates, seller contact or evidence before authorization.

The public discovery experience should follow the product's premium,
approachable visual direction and make filters and sorting usable on mobile.
Search filters and sorting should be reflected in the URL so a result page can
be refreshed or shared without losing its criteria. Discovery user-facing
copy is part of the Punjabi, English and Hindi P0 localization scope.

## Acceptance outcomes

- Invalid or incomplete submissions remain private drafts and return actionable
  validation errors.
- Only eligible, authorized and moderated listings can become public.
- A confirmed duplicate is removed from active results without destroying its
  history; an authorized co-listing remains distinct.
- Public search results respect lifecycle, privacy and location-precision
  rules.
- Availability and expiry transitions are visible to sellers and consistently
  reflected in public search.
