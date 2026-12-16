# Listings and discovery requirements

Requirements for property inventory, moderation, customer search and listing
freshness. Current API behavior is documented in
[Listing submission, moderation and discovery](../API.md#listing-submission-moderation-and-discovery).

## Inventory

- **LST-01 — Purposes:** Support sale, rent, lease and PG.
- **LST-02 — Categories:** Support plot/land, house, villa, apartment/flat,
  builder floor, studio, farmhouse, shop/showroom, office, warehouse,
  industrial, PG and a moderated “other” category.
- **LST-03 — Location:** The product's geographic target is Punjab-wide property
  discovery across supported cities and localities; the initial launch is
  Pathankot only. Use product-managed location data and aliases; do not expose
  exact private addresses or coordinates publicly. The development seed
  includes 39 active Pathankot localities for this pilot. Locality coverage for
  other cities is not an initial-launch requirement. District-level browsing is
  excluded from scope.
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

Valid statuses include `DRAFT`, `PENDING_REVIEW`, `UNDER_REVIEW`, `PUBLISHED`,
`REJECTED`, `PAUSED`, `SOLD`, `RENTED`, `LEASED`, `EXPIRED` and `ARCHIVED`.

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
automatically reject or merge listings. Draft changes to matching fields or
photos increment a matching revision. On resubmission, previously reviewed
pairs affected by a change receive a new pending generation, preserving the
old decision and appeal links; existing pending pairs are retained even if
they no longer match. Outdated signals are identified in the moderator queue.
A pending appeal for a pair prevents its new review from being created and
blocks submission until the appeal is resolved. When a confirmed duplicate is
reviewed again, its rejected listing returns to moderation, not publication.
Superseded decisions cannot receive new appeals. Deploy the duplicate-generation and matching-revision
migrations and regenerate the Prisma client. Existing drafts with reviewed
pairs receive a conservative revision bump because older edit history cannot
reliably establish whether they changed. Local PostgreSQL/API validation
passed on 2026-12-16; browser validation remains outstanding. Threshold
calibration against reviewed local inventory remains outstanding.

Visitors and signed-in users can report a possible duplicate from the public
listing detail page. The optional description may include a link to the other
listing and is limited to 2,000 characters; the form advises against sharing
personal information. Reports use a feature-owned server action and the shared
API client. The API checks listing eligibility, rejects reports by the seller,
and applies rate limits. The interface confirms submission without claiming
that a listing has been removed. Runtime and browser validation remain
outstanding; moderator report queues are separate work. The listing detail page
shows paginated approved customer reviews and an average/count derived only
from approved reviews. Public seller profiles show approved reviews and provide
a `USER`-context submission form; eligibility, self-review prevention and
moderation remain enforced by the API. Profile and listing review runtime and
browser validation remain outstanding; service-review validation is also
pending.

The admin `/admin/duplicates/candidates` and `/admin/duplicates/appeals` pages
provide separate grant-scoped tables with filters and advisory signals.
Moderators can open a pair comparison with details and photos for both sides,
including published, rejected and soft-deleted listings. The comparison and
photo endpoints enforce scope for both listings and audit access. Photos use
short-lived signed URLs and require configured listing-image storage.
For pending candidates, moderators can return a published listing to
moderation, reject an eligible listing as a duplicate, or record a
not-duplicate or authorized-co-listing decision. Pending appeals can be upheld
or overturned with a replacement decision; an overturn returns the listing to
moderation, not publication. Each action requires a reason. The API remains
authoritative for scope, eligibility and concurrent changes.
Local PostgreSQL/API integration validation passed on 2026-12-16;
authenticated browser and responsive validation of the comparison and decision
workflows remain outstanding.

## Discovery

Homepage, property results and saved properties share the image-led
`ListingCard`: a 16:11 preview, purpose/type, title/location, compact
specifications and a bottom-aligned price with price basis. Result pages use
one/two/three/four columns at the default/`md`/`lg`/`xl` breakpoints, with
matching image-shaped skeletons. Saved properties use up to three columns
inside the protected workspace. Save/View/Remove controls stay outside the
main card link, avoiding nested interactive elements; heading levels remain
appropriate to each page. Photo eligibility, localized labels, URL filters
and loading/error/empty states are unchanged. Rendered responsive and keyboard
validation of this presentation change remains pending.

MVP property search covers purpose, type, city/locality, price, area and relevant
property-specific fields; sorting includes newest and price order. Price sorts
keep listings without an asking price after listings with a numeric price.
Invalid price, area and bedroom filters show localized, field-level feedback.
Distinct trust filters must not conflate identity, dealer business and listing
authority. Support common locality spellings and transliterations.
Field-level validation also applies to invalid numeric values loaded from a
shared search URL; invalid criteria must not trigger a results request.

The current MVP also includes saved listings, saved searches/alerts, and
seller-confirmed viewing requests. Viewing requests are not reservations and
must not accept deposits.

Saved-listing API support is implemented for authenticated users: users can
save, list and remove their own currently public listings. Listings that are no
longer publicly eligible are omitted from saved-list responses. Saved-search
CRUD is implemented for authenticated users using validated public listing
filters; saved criteria are account-scoped and alerts default to `OFF`.
Customers may opt into daily or weekly email digests of newly published,
currently public matching listings. Alert delivery requires the saved-search
migration and worker email configuration. The initial public discovery web
implementation includes normalized area-range, search and sorting filters in
the URL, public listing results with loading, empty and error states, and
property-type/locality options from the API catalog. Public summaries do not
include photo URLs. Search, saved-listing and homepage cards load gallery
previews only while near the viewport, reusing the detail gallery's query cache,
server action, eligibility refresh policy and cover-first ordering. Eligible
photos take precedence; records without photos show explicitly labeled local
property illustrations alongside their real details, as requested by the
owner. Detail galleries still show eligible API photos when supplied;
successful empty galleries and failed individual images show the same labeled
placeholder with a no-photo/failure notice. API errors remain explicit rather
than being presented as empty galleries. Offscreen previews pause fetching;
photo load failures can recover on the next eligibility refresh.

WEB-05 now includes authenticated saved-listing and saved-search screens. Public
search results expose a save action below the price and property features;
saved listings reuse the same responsive listing card as public search, adding
view and remove actions. Customers can review and remove saved listings, and
create, edit or delete searches with alerts off by default. Removing a saved
listing or deleting a saved search requires confirmation.
Discovery URL filters seed the saved-search form so shared criteria are
preserved. Daily and weekly digest preferences are available only as opt-in
settings; delivery still requires the saved-search migration and worker email
configuration. The developer reported saved searches working in browser testing
on a separate machine; broader WEB-05 validation remains outstanding.

Viewing requests are available from the public listing detail page to signed-in
customers. The form accepts up to three future time windows within the next 30
days. Customers can review requests at `/viewing-requests`, cancel a requested
or confirmed request, and mark a confirmed viewing complete. Sellers can
review and confirm or decline their own pending requests at
`/seller/viewing-requests`. The UI does not treat requests as reservations,
collect deposits, or expose customer contact details. Responsive and
runtime/browser validation remain outstanding. Customer and seller request
lists are invalidated after create or status mutations settle so ambiguous
outcomes can be reconciled against the server.
Listing enquiry and viewing request dialogs remain open while a submission is
pending so its result is not lost.

Implemented public pages share a cohesive responsive visual system: a spacious
discovery introduction and bordered filter panel, scannable listing rows, and
consistent listing-detail and seller-profile surfaces. Styling uses the shared
warm ivory and forest-green theme and semantic tokens. Listing results do not invent property
photography or other data that the public listing summary does not provide.
View-listing actions use the primary button style in public and saved results.
Listing detail uses emphasized secondary actions for the seller profile and
the customer's viewing requests. The asking price, consented enquiry and
viewing-request actions appear ahead of the gallery and detailed information,
including on mobile; the viewing action uses a secondary outline style.

### Public listing and seller pages

Search result cards link to `/listings/:slug`. Listing detail and
`/sellers/:username` public profile pages use server-side, non-cached API reads
for their HTML and metadata. Listing and seller metadata includes Open Graph
and Twitter title/description previews. JSON-LD identifies listings and seller
profiles using only public contract fields; listing location data is limited
to city, state and country, with no exact address or signed photo
URLs. Short-lived signed gallery URLs are not used as social images. Invalid
identifiers and API 404 responses use localized unavailable pages; other
failures use an error boundary with retry.
Loading states, responsive layouts and Punjabi, English and Hindi copy are
included. Seller profiles and unavailable/error pages provide a link back to
public discovery. Only fields supplied by the public contracts are shown:
listing price and basis, negotiability, area and basis, bedrooms, bathrooms,
furnishing, description, coarse location, publication date, and available
rental/PG details such as deposit, maintenance, brokerage, availability,
sharing and meals. Unknown amounts are not rendered as zero; absent and unknown
optional values are omitted. Tenant preferences and other private draft details
are not exposed.

The detail API now includes a nullable public seller reference containing only
username and display name. Public profiles show the existing public name,
biography, city/state/country, business information and capability labels;
storage keys and contact details are not rendered. Capability labels are not
verification badges. Public APIs do not expose current verification statuses,
so pages do not infer identity, business or listing-authority checks from
publication or roles.

Read-only browser validation on 2026-12-14 loaded `/listings/demo-listing-000001`
and its linked `/sellers/demo-seller-001` profile. Public listing fields,
seller name/username/location, the role disclaimer and empty biography/review
states rendered. Invalid listing and seller URLs showed localized unavailable
pages in Punjabi and Hindi. Open Graph, Twitter and JSON-LD metadata were
present; structured data did not include exact addresses, contact details or
signed photo URLs. Both routes had no horizontal overflow at 320, 390, 768,
1024 and 1440 px. Gallery controls were not exercised because photos are
unavailable for this launch environment; the detail page displayed its
unavailable-photo message. Gallery, image retry and API failure behavior
remain unvalidated.

### Visual system refresh

The shared web palette uses soft neutral surfaces, forest-green primary
actions, charcoal text and quiet green-gray supporting surfaces in both light
and dark themes. Geist Sans is used for interface and display text; Geist Mono
is reserved for aligned numeric or technical values. Public discovery uses an
editorial two-column introduction, a structured search surface and refined
text-first property cards. Search results remain text-first because the public
summary contract does not provide photos. This is a foundation and
representative-route pass; full route-by-route visual review, responsive
browser review and acceptance remain in progress in the
[web UI plan](../web-ui-plan.md).

The client gallery uses the public image endpoint, orders the cover first,
supports swipe and keyboard navigation, and provides empty, unavailable,
failed-image and retry states. A polite live announcement identifies the
selected photo when the gallery has multiple images. Signed image URLs are
fetched with `no-store`, are not passed through the Next.js image optimizer,
are refreshed every 40 seconds while the page is active and on window focus, and are removed
from the React Query cache when unused. The gallery requires the existing
listing-image storage configuration. The detail page also provides the
consented enquiry flow described in [Enquiries and privacy](./enquiries-and-privacy.md).
Workspace type-check/build and the API test suites passed on 2026-12-16;
configured listing-image storage and browser verification remain outstanding.

Public search and gallery requests call listing-owned Next.js server actions.
Listing detail, seller profile and metadata use server-only listing methods.
Both paths use the shared typed API client on the web server; browser code
does not know the API origin or send API requests directly.

State, city, purpose, property type, locality and sort use searchable shadcn comboboxes
instead of native selects. Optional filters retain their "Any" choice;
clearing sort restores newest-first order. Catalog loading and locality
availability still disable the corresponding controls, and no-match feedback
is localized in Punjabi, English and Hindi. In public discovery, locality
matching includes the catalog's configured aliases as well as the displayed
name; selecting an alias still applies the corresponding locality ID. The
save-search link preserves the selected state and an explicitly empty city
rather than reverting to the Pathankot default.
When a selected city has no configured localities, discovery explains that
city-wide search remains available; this does not imply the city has no
listings.

### Seller listing drafts (WEB-08)

The seller workspace at `/seller/listings/drafts` lists the signed-in seller's
private drafts and provides create, edit and soft-delete actions. Draft forms
use shared listing contracts and server actions for API access, load active
property-type and locality catalogs, and support core location, pricing, area
and property fields. Draft photos can be uploaded, removed and selected as the
cover image; signed image URLs are refreshed while the editor is open.
Deleting a draft or removing a photo requires confirmation.
Draft creation and editing use `/seller/listings/new` and
`/seller/listings/:id`.
Exact addresses remain in the private draft API and are not rendered on public
pages. Listing-authority evidence upload is intentionally unavailable in the
web UI while real evidence processing remains gated by privacy, legal and
operational safeguards. The editor reports localized field-specific errors
for title, property type, city, price, area and room counts; field errors and
save feedback clear when a seller edits the form. Before a draft is created,
the editor explains that saving it enables photo uploads. The upload control
has a visible focus-within outline. Browser, keyboard and configured-storage
validation remain outstanding.

### Seller listing lifecycle (WEB-09)

The seller workspace separates `/seller/listings/in-review`,
`/seller/listings` (published, paused, expired and closed listings), and
`/seller/listings/appeals` from the drafts page. The API filters each listing
group before pagination. Sellers can submit drafts, pause or confirm
availability for published listings, close eligible listings according to
purpose, renew expired listings, and appeal eligible duplicate decisions.
Renewal returns the listing to a private draft for review and resubmission; it
never publishes directly. Publication remains moderator-controlled. Submission
requirements are shown only in the draft workflow. All browser calls use
seller-listing server actions and the server-only API client.

### Administrator listing moderation (WEB-18)

The admin workspace exposes `/admin/listings` to accounts with an active
`LISTING_MODERATION` grant. The paginated queue filters pending and under-review
listings in a data table; each review page shows the API-authorized listing details, private
address, verification/authority checks and temporary signed listing photos.
The UI permits starting review, approving a listing under review, or rejecting
it with a required reason. The API independently enforces city/global scope,
audits reads and decisions, and rechecks publication prerequisites. Seller
contact details and verification documents are not displayed. All browser
requests use feature-owned server actions and the server-only API client.
Signed photo URLs are refreshed while the review is active and are not
persistently cached; failed photos can be retried on a later refresh. Empty
queue pages retain navigation to earlier pages. Successful approval or rejection
shows confirmation before returning to the queue; failed decisions leave the
review and any rejection reason available for retry.
Punjabi, English and Hindi messages and loading, empty, retry and permission
states are included. Read-only browser validation on 2026-12-14 loaded the
queue and confirmed the empty state for Pending review, Under review and All
statuses. Responsive overflow checks passed at 320, 390, 768, 1024 and 1440 px.
No detail or decision was available to inspect. Mutation, photo and keyboard
validation remain outstanding. Moderation queries and review transitions rely
on the `UNDER_REVIEW` status included in the consolidated
`20261214132207_app_schema` migration (applied locally) and the regenerated
Prisma client.

### Administrator catalog configuration (WEB-16)

The admin workspace at `/admin/configuration` manages property types and
localities used by listing forms and search. It lists active and inactive
records, supports creation and edits, and uses deactivation rather than
deletion. Property-type changes are available only with a global
`CONFIGURATION` grant; locality lists and writes remain scoped by the API to
global or matching city grants. Locality city identifiers and slugs are
immutable after creation. All catalog reads and writes go through the
server-only API client and feature-owned server actions. Read-only browser
validation on 2026-12-14 loaded active property types, localities and service
categories. Responsive overflow checks passed on all three pages at 320, 390,
768, 1024 and 1440 px. No create, edit or deactivate action was submitted, so
mutation and API scope checks remain outstanding. The admin locality catalog
was populated although the public search locality selector had appeared
disabled in the separate dealer pass; that discrepancy remains unresolved.

Discovery and saved-search forms default to Punjab and Pathankot and use
`country-state-city` for Indian state and dependent city choices. Users can
choose all cities in a state or all Indian states. Changing state clears the
city and locality; changing city clears the locality. Existing locations absent
from the catalog remain visible when editing or revisiting a search. Localities
come from the product-managed catalog for the selected location and may be
empty. The product's intended geographic scope is Punjab, with Pathankot as the
initial launch city. The Pathankot catalog is populated; coverage for other
cities is a future expansion and is not a launch gate. Selectable locations do
not establish inventory or validated geographic coverage. Other Indian states
may be selectable in the shared location control, but are outside current
product scope.

Public pages should be mobile-friendly, index only eligible listings, use
truthful structured data and metadata, and never expose private addresses,
coordinates, seller contact or evidence before authorization.

The public discovery experience uses the shared design system and Tailwind CSS,
with standard Card, Badge, Alert, Empty and Skeleton
components rather than page-specific themes or decorative surfaces. Keep
filters and sorting usable on mobile. Prefer data-led layouts and a consistent
typographic hierarchy across search, detail and seller profile pages.
Search filters and sorting should be reflected in the URL so a result page can
be refreshed or shared without losing its criteria. Discovery user-facing
copy is part of the Punjabi, English and Hindi P0 localization scope. See the
[design system](../design-system.md) for shared visual conventions.

The loopback-only database seed creates synthetic, published listings and
seller profiles for public-page previews. These records are clearly labeled
as demo data, their generated sellers have no login credentials or photos, and
are not reviewed or production inventory. See
[Database](../DATABASE.md#migrations-and-local-database-commands)
for the configurable count and safety limits.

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
