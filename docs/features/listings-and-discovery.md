# Listings and discovery requirements

Requirements for property inventory, moderation, discovery and freshness.
Current API behavior is in [API](../API.md); web status is in the
[Web UI plan](../web-ui-plan.md).

## Inventory

- **LST-01 — Purposes:** Support sale, rent, lease and PG.
- **LST-02 — Categories:** Support plot/land, house, villa, apartment/flat,
  builder floor, studio, farmhouse, shop/showroom, office, warehouse,
  industrial, PG and a moderated "other" category.
- **LST-03 — Location:** Product scope is Punjab-wide discovery; initial launch
  is Pathankot only. Use product-managed locations and aliases; do not expose
  exact addresses or coordinates publicly. Locality coverage for other cities
  and district-level browsing are not launch requirements.
- **LST-04 — Area:** Preserve entered amount, unit and basis. Support sq ft,
  sq yd, sq m, marla, kanal and acres. Do not apply universal conversions
  without validated local rules.
- **LST-05 — Pricing:** Store whole INR asking amounts. Missing price means
  "Price on request", never zero. Distinguish zero/no charge from unknown.
- **LST-06 — Rental/PG:** Show rent, deposit, maintenance, brokerage and
  availability. For PG show price basis, occupancy/sharing, meals and charges
  where supplied. Do not infer sensitive tenant preferences.
- **LST-07 — Media:** Keep draft and moderation-stage listing photos in private
  listing-image storage and verification evidence in separate private storage.
  Copy photos to public media only when a listing is published; public gallery
  access is limited to eligible published listings, then remove the private
  originals after publication commits. Move the public copy back to private
  storage before pausing a listing or returning it to moderation. Renewing an
  expired listing clears its old photos and requires a fresh upload and review.
  Expiry snapshots image IDs and queues bucket cleanup through the worker
  outbox, so retries cannot remove images uploaded after renewal. Seller
  avatars are explicitly public profile media. Use the configured media domain
  rather than exposing private buckets or the `r2.dev` endpoint.

## Lifecycle and moderation

Valid statuses are `DRAFT`, `PENDING_REVIEW`, `UNDER_REVIEW`, `PUBLISHED`,
`REJECTED`, `PAUSED`, `SOLD`, `RENTED`, `LEASED`, `EXPIRED` and `ARCHIVED`.

- Human moderator approval is required before initial publication. Moderation
  covers scams/spam, duplicates, misleading prices/location, images,
  completeness, prohibited content and contact-detail bypasses.
- Sellers can pause, confirm availability to resume, close as
  sold/rented/leased, or renew an expired listing to draft for resubmission and
  moderation.
- Published listings expire after a configured lifetime (60–90 days, default
  90). Edits alone are not availability confirmation.
- Exclude unpublished, deleted, expired, unavailable and inactive-seller
  listings from active public results.
- Keep listing history, moderation reasons and decisions auditable.
- Drafts may be incomplete but must validate field types/ranges. Submission
  requires the seller to declare that they own the property or have the
  owner's permission to advertise it. This declaration is recorded with a
  version and timestamp; it is not independent verification of ownership or
  authority. Admin approval cannot bypass seller, phone, identity, declaration,
  image or moderation prerequisites.

## Duplicate review

- Generate candidates on submission and material edits using location,
  property details, normalized text and image similarity. Seller/contact
  overlap is supporting evidence; price is weak evidence.
- Calibrate thresholds against reviewed local inventory. Same-seller repeats
  should direct sellers to edit or renew.
- Cross-seller matches are candidates only. A human decides duplicate,
  not-duplicate or authorized co-listing; never auto-merge or reject on a score
  or reused image alone.
- Keep matched-signal summaries free of private contact/evidence data. Preserve
  decisions and reasons, allow seller appeals of their own rejected listings,
  and allow visitors/customers to report suspected duplicates.
- Recheck changed pairs without destroying historical decisions; pending
  appeals block new review generation for that pair. An overturned appeal
  returns a listing to moderation, not publication. Customer reports enter the
  moderation queue and do not automatically change the target.

## Discovery

- Public search covers purpose, property type, city/locality, price, area,
  bedrooms and sorting (newest/price), with invalid numeric/URL filters
  rejected before requesting results. Price sorts keep listings without an
  asking price after numeric-price listings.
- Support common locality spellings and aliases. Field-level validation and
  clear URL-backed filter state are required.
- When no locality options are configured for the selected city, show a
  localized info popover beside the locality label explaining that city-wide
  search is still available.
- Do not conflate identity, dealer-business and seller authority declarations
  in trust labels. Grihzo connects customers with sellers and does not
  verify ownership or authority to advertise. Customers should check property
  details and documents directly with the seller. Expose only public contract fields; exact addresses,
  coordinates, contact details, verification statuses and evidence remain
  private.
- Public listing detail includes only approved public seller/profile and
  rental/PG fields. Unknown optional values are omitted, not rendered as zero.
- Public seller profile inventory is scoped by the viewed profile username and
  includes only that active seller's published, undeleted, unexpired listings.
  It uses the homepage property card and paginates the eligible results.
- Saved listings are idempotent, owner-scoped and omit listings that are no
  longer publicly eligible.
- Listing search cards show authenticated customers a circular save icon at
  the top-right of the image, with a localized save tooltip. Visitors who are
  signed out do not see the control. Saved-listing cards omit the separate
  view button and place the remove action in the same top-right image overlay,
  with a localized tooltip and confirmation dialog; the circular arrow still
  opens the listing.
- Saved searches reuse public listing filters, require at least one non-sort
  filter and default alerts to `OFF`. Optional daily/weekly email digests
  include only newly published, currently public matches.
- Viewing requests allow one to three future windows within 30 days. Sellers
  confirm or decline their own requests; customers cancel or mark confirmed
  viewings completed. Requests are not reservations and do not expose customer
  contact details or collect deposits.
- Public pages must be mobile-friendly, index only eligible listings, use
  truthful metadata/structured data and never expose private data before
  authorization.
- Search filters and sorting remain shareable in the URL. User-facing
  discovery copy is localized in Punjabi, English and Hindi.
- Property filters are available in the shared filter drawer at every
  viewport size. Compact viewports use a bottom drawer; desktop viewports use
  a right-side drawer with apply and clear actions kept visible while filter
  fields scroll.

## Acceptance outcomes

- Invalid/incomplete submissions stay private drafts with actionable errors.
- Only eligible, declaring and moderated listings become public; a declaration
  does not establish ownership or legal authority.
- Confirmed duplicates leave active results without destroying history;
  authorized co-listings remain distinct.
- Public results obey lifecycle, privacy and location-precision rules.
- Availability/expiry transitions are visible to sellers and reflected in
  public search.
- Sellers can manage only their own listings, leads and appeals.
