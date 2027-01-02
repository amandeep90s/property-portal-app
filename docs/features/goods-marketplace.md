# Goods marketplace requirements

A separate, contact-led marketplace for vehicles and household/personal goods
for sale or rent. It is distinct from property listings and the service
provider directory. Current API behavior is in [API](../API.md); web status is
in the [Web UI plan](../web-ui-plan.md).

## Product intent

Help people discover local goods and contact the owner directly. The portal
provides listing discovery and privacy-aware introductions; owners and
customers handle negotiation, inspection, payment, collection and rental
handover themselves. The portal is not merchant of record, does not hold or
transfer money, reserve items, arrange delivery or confirm that a sale or rental
occurred.

## Scope

- **GDS-01 — Separate vertical:** Goods have their own discovery and seller
  management and do not appear in property search, property details, property
  saved searches or service discovery.
- **GDS-02 — Categories:** Support vehicles (cars, motorcycles/scooters,
  tractors) plus furniture, appliances, electronics and tools. Categories must
  be administrable without conflating them with property or service categories.
- **GDS-03 — Sale and rent:** Show clearly distinguished sale asking prices and
  rental rates with time basis (`DAY`/`WEEK`/`MONTH`) and optional deposit.
  Rental period cannot combine with sale offers. Listed rental rates are not
  normalized across periods.
- **GDS-04 — Item details:** Include title, description, category, coarse
  location, price/terms, condition, photos when supported and applicable
  category-specific attributes. Property fields do not apply.
- **GDS-05 — Vehicle details:** Version 1 supports optional make, model, year,
  mileage in km and fuel/power type. Do not expose registration, identity or
  document data publicly.
- **GDS-06 — Other goods:** Support category-fit attributes such as brand,
  dimensions or working condition without forcing vehicle/property fields.
- **GDS-07 — Owner contact:** Customers contact the owner after consent and
  contact reveal succeed. Do not publish private phone numbers in public
  listing data; record consent and apply privacy/ownership/abuse controls.
- **GDS-08 — No transaction processing:** No cart, checkout, escrow, booking,
  reservation, delivery fulfilment or transaction-completion claims. A rental
  listing is an offer, not a reservation.
- **GDS-09 — Search:** Separate goods search with category, sale/rental type,
  location, price and category-specific filters. Filters/sorting are shareable
  through URL state. State and city filters accept replacement text after
  clearing and prioritize exact location matches. Vehicle-only filters reject
  non-vehicle categories.
- **GDS-10 — Seller workflow:** Owners create/edit drafts, manage photos when
  supported, submit for moderation and manage availability. They can pause,
  resume after eligibility recheck, report sold/rented, or return expired/
  rejected items to draft for resubmission. State changes must not imply
  verified transfer or handover.
- **GDS-11 — Moderation and trust:** Human moderation covers prohibited or
  misleading content, spam, suspicious pricing, contact bypasses and duplicates.
  Show only claims backed by goods-specific checks and trusted server data.
  Advisory duplicate suggestions never block publication or change status.
- **GDS-12 — Localized accessible experience:** Provide Punjabi, English and
  Hindi copy, accessible mobile search/forms/contact actions, and loading,
  empty, error and success states.

## Contact decisions

- Visitors and signed-in users may submit an enquiry.
- After consent and successful enquiry persistence, reveal only the seller's
  verified phone number; do not offer a WhatsApp link.
- Seller-owned goods enquiries use a separate seller inbox/page. Leads and
  status updates are seller-scoped and audited.
- Queue minimal seller email notifications transactionally without customer
  contact details or message text.
- Approved consent copy, retention and privacy policies remain prerequisites
  for real-data use; these decisions are not that approval.

## Architecture and release constraints

Use a separate feature-oriented module and `GoodsListing` persistence, not an
extension of property `Listing`. Reuse accounts, location catalog,
authentication/authorization, server-only API integration, outbox and shared
UI primitives where boundaries fit. Category attributes must be typed and
validated by shared contracts with a versioned category schema.

Publication requires owner/dealer capability, verified email/phone, active
profile and scoped human moderation. Published/paused goods expire after 90
days and are excluded from public reads/enquiries when expired. Goods photos
use private storage and signed URLs; only eligible published goods return
photo URLs. Local SVG placeholders remain visibly labeled where a listing has
no available photo. Release also depends on privacy and operational gates in
[Launch readiness](../launch-readiness.md).

## Acceptance outcomes

- Customers can browse goods without property/service results and distinguish
  sale from rental offers.
- Results/details show accurate supplied category, condition, location, price
  basis and attributes without fabricating details.
- Owners can create, submit, moderate and manage their own goods through a
  dedicated workflow.
- Customers consent before contact reveal; public responses never expose
  private phone/contact details.
- The app never claims to book, guarantee or process a sale or rental.
- Lifecycle and moderation decisions are auditable and enforced by the API.
- UI is localized, responsive, accessible and covers loading, empty,
  validation, failure and success states.
- Goods filters use the shared drawer at every viewport size, with a bottom
  drawer in compact viewports and a right-side drawer on desktop. Apply and
  clear actions remain visible while filter fields scroll.
