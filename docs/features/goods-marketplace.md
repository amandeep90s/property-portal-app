# Goods marketplace requirements

This document defines a separate, contact-led marketplace for owners to
advertise vehicles and household or other personal goods for sale or rent. It
is distinct from property listings and the service-provider directory. This is
a proposed follow-on product vertical; it does not change the founder-approved
P0 property marketplace baseline.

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

This is a proposed follow-on vertical, separate from P0 property launch scope.
The initial API scope includes cars, motorcycles/scooters, tractors, furniture,
appliances, electronics and tools for sale and rent. Rental rates are per day,
week or month, with an optional deposit. Publication requires an owner or
dealer capability, a verified phone and human moderation. These are goods
publication requirements, not a claim that the checks are implemented yet.
Privacy, consent, retention, moderation operations and release approval remain
gates before processing real data or launching the vertical.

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
   Apply the goods drafts migration and regenerate the Prisma client before
   deploying. Database/API validation remains outstanding. An administrable
   category catalog, photos and submission are pending; verified-phone and
   moderation checks must be enforced before publication is implemented.
3. **Pending:** scoped human moderation, duplicate handling, audit records,
   seller lifecycle and expiry; then isolated public search and detail.
4. **Pending:** consented contact reveal, abuse controls, seller-scoped leads
   and transactional notifications. Integrate privacy and retention policy
   before real-data release.

The category endpoint persists no data. Drafts are private, and there is no
goods publication or contact-reveal endpoint yet. Local type-check, migration
and API tests require installed workspace dependencies and remain unverified
in this environment.

### Web implementation

The protected `/seller/goods` workspace lists owner/dealer drafts, with
dedicated create and edit routes at `/seller/goods/new` and
`/seller/goods/:id`. Draft deletion and all form requests use feature-owned
server actions. The form uses the goods category and draft contracts, supports
the version-1 optional category attributes and both offer types, and keeps
drafts private. New drafts use a city-level location; editing preserves an
existing locality when the location is unchanged. The screen does not offer
photos or publication.
Draft deletion requires confirmation.
Punjabi, English and Hindi copy is included. Authenticated API, responsive,
accessibility and browser validation remain outstanding; the goods migration
and regenerated Prisma client are required for the API.

The UI delivery sequence and dependency gates are tracked under WEB-29 in
[Web UI plan](../web-ui-plan.md).
