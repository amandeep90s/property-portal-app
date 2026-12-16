# Goods marketplace requirements

This document defines a separate, contact-led marketplace for owners to
advertise vehicles and household or other personal goods for sale or rent. It
is distinct from property listings and the service-provider directory, and is
included in the current MVP scope.

## Product intent

Help people discover locally available goods and contact the owner directly.
The portal provides listing discovery and a privacy-aware introduction. The
owner and customer handle questions, negotiation, inspection, payment,
collection or delivery, and any rental handover directly with each other.

The portal does not sell goods on an owner's behalf, act as merchant of record,
collect or transfer money, reserve or book an item, arrange delivery, or confirm
that a sale or rental was completed.

## Scope

- **GDS-01 — Separate vertical:** Goods must have their own discovery and
  seller-management experience. Goods must not appear in property search,
  property listing details, property saved searches, or the service-provider
  directory.
- **GDS-02 — Categories:** Support vehicles such as cars, motorcycles/scooters
  and tractors, plus household and personal goods such as furniture, appliances,
  electronics and tools. Category administration must allow future goods
  categories without treating them as property types or service categories.
- **GDS-03 — Sale and rent:** An owner may advertise an item for sale or rent.
  Sale and rental offers must be clearly distinguished in search results and
  details. Sale price is an asking price. Rental price must show its time basis
  (for example, per day, week or month) and may include a stated deposit.
- **GDS-04 — Item details:** A listing includes title, description, category,
  coarse location, asking price/terms, condition, photos and availability
  information where applicable. Category-specific details are validated and
  presented according to that category; property area, room, furnishing and
  property-purpose fields do not apply.
- **GDS-05 — Vehicle details:** Vehicle categories may capture relevant fields
  such as make, model, year, mileage, fuel/power type and condition. Sensitive
  registration, identity or document data must not be exposed in public
  responses. The first release must define which fields are supported per
  vehicle category before implementation.
- **GDS-06 — Household and other goods:** Goods other than vehicles must not
  be forced into vehicle or property attributes. Their category-specific
  details should fit the item (for example, brand, dimensions or working
  condition where relevant) and remain optional unless the category requires
  them.
- **GDS-07 — Owner contact:** Customers contact the owner directly after the
  portal's applicable consent and contact-reveal step succeeds. Do not publish
  private phone numbers in unauthenticated listing data. Contact reveal must
  record the customer's consent and follow the existing enquiry privacy,
  ownership and abuse-control principles, adapted for goods listings.
- **GDS-08 — No transaction processing:** Do not add cart, checkout, online
  payment, escrow, booking/reservation, delivery fulfilment, rental scheduling
  or transaction-completion claims to this vertical. A rental listing describes
  an offer and lets the customer contact the owner; it does not reserve the
  item or guarantee availability.
- **GDS-09 — Search:** Provide a separate goods search with category, sale/rent
  type, coarse location, price and relevant category-specific filters. Filters
  and sorting must be shareable through URL state. Search must not mix goods
  results into property results.
- **GDS-10 — Seller workflow:** Owners can create and edit drafts, upload and
  order photos, submit listings for moderation, and manage published listing
  availability. They can pause, mark sold/rented/unavailable, or renew an
  expired listing for review. State changes must not imply that the portal
  verified a transfer or rental handover.
- **GDS-11 — Moderation and trust:** Apply human moderation for prohibited or
  misleading content, spam, suspicious pricing, unsafe contact bypasses and
  duplicate goods listings. Show only trust or verification claims backed by
  goods-specific checks and trusted server data. Do not imply that the portal
  has inspected an item, verified ownership, or guaranteed its condition unless
  a future approved process actually does so.
- **GDS-12 — Localized, responsive experience:** Follow the shared web design
  system and localization approach, including Punjabi, English and Hindi for
  core discovery, seller and contact journeys. Provide accessible mobile search,
  forms and contact actions, with loading, empty, error and success states.

## Architecture direction

The current public goods contracts contain no photo URLs. At the owner's
request, goods search cards, detail pages and homepage cards use a shared
local SVG placeholder with a visible localized illustration caption and
accessible description. This is not a photo of the advertised item and
does not imply ownership or condition checks; item details and prices remain
API-backed. Public goods photo delivery remains separate work.
The public goods result grid uses one/two/three/four columns at the default,
`md`, `lg` and `xl` breakpoints respectively, with wrapping labels.
Search uses shared React Hook Form controls and nuqs-backed draft/apply URL
state. Apply and Clear reset the page and push non-shallow navigation so server
results refresh and history restores the applied values. Clear means all
locations; missing location parameters retain the Pathankot default, while a
state-only URL searches all cities in that state.

Implement this as a feature-oriented module in the existing application, not
as an extension of the property `Listing` domain and not as a new microservice
by default. Give goods its own persistence model, API routes and contracts,
category catalog, search criteria, seller workflow, public detail pages,
moderation behavior and status transitions. Keep its web routes and feature
code separate from property listing features and service-provider features.

Reuse shared capabilities where their boundaries support it: user accounts and
seller capabilities, location catalog, authentication and authorization,
server-only Web-to-API integration, image processing/storage, notification
outbox, and general UI components. Existing property image, duplicate,
moderation and enquiry implementations are references, not automatically
goods-compatible APIs; generalize a capability only when it has a clear shared
contract and authorization boundary.

Category attributes should be typed and validated by shared API contracts.
The implementation should choose and document a versioned category schema or
equivalent design before storing dynamic attributes; do not expose arbitrary
unvalidated JSON as public listing data. Keep the goods schema independent of
property-specific fields and enums.

## Acceptance outcomes

- A customer can browse goods without seeing property or service results, and
  can identify whether an offer is for sale or rent.
- Search results and details show accurate category, item condition, location,
  photos, price basis and relevant item attributes without fabricating missing
  details.
- An owner can create, submit, moderate and manage their own goods listing
  through a dedicated seller workflow.
- A customer can consent to contact reveal and then contact the owner using
  the available verified contact method; the public listing response does not
  expose private contact details.
- The application does not claim to complete, guarantee, book or process a
  sale or rental, and does not collect transaction payments.
- Goods lifecycle and moderation decisions are auditable and enforced by the
  API, not only hidden or enabled in the UI.
- The UI is localized, responsive and accessible, and includes relevant
  loading, empty, validation, failure and success states.

## Release planning

This is an MVP vertical, separate from the property marketplace and service
directory. The initial API scope includes cars, motorcycles/scooters, tractors,
furniture, appliances, electronics and tools for sale and rent. Rental rates
are per day, week or month, with an optional deposit. Publication requires an
owner or dealer capability, a verified phone and human moderation. These are
goods publication requirements, not a claim that the checks are implemented
yet. Privacy, consent, retention, moderation operations and release approval
remain gates before processing real data or launching the vertical.

### API implementation

1. **Started:** shared version-1 category attributes and sale/rental offer
   contracts, plus `GET /goods/categories`. The initial catalog is
   code-defined; administrative category management is not implemented.
   Version 1 accepts optional make, model, year, mileage in kilometres and
   power type for each vehicle category; optional brand and dimensions for
   furniture; and optional brand and working condition for appliances,
   electronics and tools. Unknown fields and other schema versions are
   rejected. Sale asking prices and rental rates/deposits are non-negative
   whole-INR strings; rental rates require a period.
2. **Started:** goods-specific draft persistence and owner/dealer-scoped
   create, list, read, update and soft-delete APIs. Stored category attributes
   and offers are validated on writes and reads; mutations are audited.
   Apply the app schema migration and regenerate the Prisma client before
   deploying. PostgreSQL/API integration validation passed locally on a fresh
   disposable database on 2026-12-16; configured-environment and browser
   validation remain outstanding. An administrable category catalog and photos
   are pending. Submission transitions a draft to
   `PENDING_REVIEW` only for an owner/dealer with a verified phone and a
   description of at least 20 characters.
3. **Started:** scoped human moderation and isolated public search/detail
   endpoints are implemented behind the goods domain. Moderation decisions
   require an active `LISTING_MODERATION` grant, remain city-scoped, and are
   audited. Publication rechecks that the seller is active, has a profile,
   verified email and phone, and an owner/dealer capability. Public
   search/detail only return `PUBLISHED`, non-deleted listings whose sellers
   still meet those account and capability requirements. Sellers can pause
   published goods, resume paused goods after an eligibility recheck, and
   report sale items sold or rental items rented. These transitions are
   owner-scoped and audited; closed items cannot currently be reopened.
   Publication sets a 90-day expiry. The worker expires published and paused
   goods; public search, details and enquiries exclude expired goods even
   before the worker runs. An owner can return an expired item to draft for
   editing and resubmission; renewal does not publish it. Existing active
   goods receive a fresh 90-day lifetime when the expiry migration runs.
   Target environments still need the migration, generated client and worker
   deployment; local PostgreSQL/API integration validation of goods expiry,
   lifecycle and moderation passed on 2026-12-16. Browser validation remains
   outstanding.
   Public search supports optional `q`, category, offer type, rental period,
   condition, state code, city, inclusive whole-INR price bounds, exact
   case-insensitive vehicle make or goods brand, vehicle model, fuel/power
   type, inclusive vehicle year bounds and maximum vehicle mileage. Vehicle
   filters (model, power type, year and mileage) apply to vehicle categories
   only; when no category is selected they match vehicles across categories.
   Rental period applies only to rental offers and cannot be combined with sale
   offers. Condition matches all categories. Prices are compared as listed,
   without normalizing rental periods.
   The API also accepts a maximum vehicle mileage in kilometres; it excludes
   vehicles without mileage and does not apply to non-vehicle categories.
   The web search exposes all of these filters. Text filters are trimmed,
   non-empty exact matches of up to 120 characters, compared case-insensitively.
   The keyword field is trimmed and limited to 120 characters. It matches one
   literal case-insensitive substring in either title or description, combined
   with all other filters and public-eligibility rules. Percent, underscore
   and backslash are ordinary characters, not wildcards. The adapter forwards
   `q` and pagination preserves it. No schema migration is required.
   Focused source/adapter tests cover URL location semantics and forwarding;
   real contract, database, nuqs history and rendered UX validation remain
   pending on a dependency-equipped testing machine.
   A separate, grant-scoped duplicate queue suggests pairs with matching
   case-insensitive, whitespace-normalized exact titles or similar titles,
   category, offer type and city. Similar titles need at least two shared
   distinct words of three or more characters, representing at least two-thirds
   of each title's eligible words. A pending item is compared with other pending, published or paused
   items. Moderators can record a reasoned same-item/different-items
   assessment; this does not change listing status or block publication.
   Reviews are tied to both listing versions and are audited. This exact-title
   heuristic is advisory, not exhaustive and does not use photos. Its local
   PostgreSQL/API integration validation passed on 2026-12-16; browser
   validation and an enforced duplicate-review gate remain pending.
4. **Started:** guest and signed-in goods enquiries, consented phone reveal,
   shared phone-rate limits, seller-scoped lead reads and status updates, and
   an email outbox handler are implemented in source. Local PostgreSQL/API
   integration validation passed on 2026-12-16. Validate the API and web
   journeys in configured/browser environments and integrate privacy and
   retention policy before real-data release.

### Goods contact decisions

- Visitors and signed-in users may submit an enquiry.
- After consent and successful enquiry recording, reveal the seller's verified
  phone number only; do not offer a WhatsApp link.
- Seller-owned goods enquiries belong on a separate seller page.
- Send a seller email through the existing notification system.
- Approved consent copy, retention and privacy policies remain prerequisites
  for real-data use; these decisions do not constitute that approval. The API
  has no launch flag, so deployment access must be restricted until approval.

The category endpoint persists no data. Drafts are private. Local type-check,
migration and API tests remain unverified in this environment.

### Web implementation

The protected `/seller/goods` workspace lists owner/dealer drafts, with
dedicated create and edit routes at `/seller/goods/new` and
`/seller/goods/:id`. Draft deletion and all form requests use feature-owned
server actions. The form uses the goods category and draft contracts, supports
the version-1 optional category attributes and both offer types, and keeps
drafts private. New drafts use a city-level location; editing preserves an
existing locality when the location is unchanged. The screen does not offer
photos or direct publication.
Draft deletion requires confirmation.
The dedicated `/admin/goods` workspace provides a paginated, grant-scoped
review queue and lets moderators publish or reject with a reason. The review
shows the stored item details and notes that goods photos are not available.
The separate `/seller/goods/reviews` screen shows the seller's submitted
statuses and rejection reasons. A seller can return an owned rejected item to
draft, edit it and resubmit it for review. The return is audited; the
rejection reason remains stored until resubmission. The separate
`/seller/goods/listings` screen manages published, paused and seller-reported
sold or rented goods with confirmation. Paused and closed items disappear from
public search and detail; resuming requires current seller eligibility.
Reported outcomes are not platform-verified transactions. Expired goods can be
returned to draft for editing and resubmission; browser validation remains pending.
The separate `/admin/goods-duplicates` workspace compares suggested pairs
and records reasoned moderator assessments. It is advisory and does not
replace a publication or rejection decision in `/admin/goods`. Both
workspaces display listing IDs to help moderators identify the same item.
The public goods search exposes these filters and sorting in shareable URLs;
pagination retains them. State and city use searchable `country-state-city`
comboboxes, defaulting to Punjab and Pathankot; users can choose all states and
all cities. Invalid filter combinations show an error instead of silently
broadening results. While the model, power type, year and mileage filters
apply only to vehicles, the search also exposes exact, case-insensitive
condition and make/brand filters, plus rental period for rental offers.
Mileage filtering excludes listings without a stated mileage, and
category-specific attribute filters exclude listings that do not supply the
matched attribute.
Visitors can reach goods discovery from the shared site header's desktop and
mobile/account navigation and from the shared footer.
Search cards show the supplied condition and category-specific attributes,
and label sale prices and rental rates without implying that they are final.
Search and detail pages provide localized loading and retry states. Invalid
item IDs and API 404 responses show an unavailable-item page linking back to
goods search; other errors remain failures rather than empty results.
The public detail page shows supplied version-1 category attributes and
explicitly labels the asking price or rental rate. It shows a rental deposit
only when supplied, including a zero deposit. Its container layout separates
the item description and specifications from the offer and seller contact
panel, without placeholder imagery.
The goods detail page offers consented phone reveal; `/seller/goods-enquiries`
is a separate seller-scoped inbox for customer details and response status.
After a successful enquiry, the contact card shows the seller or dealer name,
phone number and call action; Goods does not offer a WhatsApp action.
Both flows and notification delivery require validation before use.
The local demo seed creates one synthetic published item and enquiry each for
the demo owner and dealer. It does not enqueue notifications for those
fixtures. Their fictional phone numbers must not be called or messaged.
Punjabi, English and Hindi copy is included. Authenticated API, responsive,
accessibility and browser validation remain outstanding; the app schema migration
and regenerated Prisma client are required for the API.

The UI delivery sequence and dependency gates are tracked under WEB-29 in
[Web UI plan](../web-ui-plan.md).
