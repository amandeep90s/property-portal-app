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
Before implementation, product planning should select the initial goods
categories, confirm whether sale and rent launch together, define required
category attributes and rental terms, and identify the applicable trust,
moderation, privacy and operational gates. The first implementation plan should
then be recorded in `docs/web-ui-plan.md` and the corresponding API/database
work tracked with the feature.
