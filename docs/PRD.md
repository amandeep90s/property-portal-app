# Pathankot Property Marketplace — Product Requirements Document

> This is the approved product baseline and roadmap. For the current implemented
> technical design, use [Architecture](./ARCHITECTURE.md),
> [Database](./DATABASE.md) and [API](./API.md). The architecture, database and
> endpoint sections later in this PRD preserve the original planning context;
> they are not a substitute for the current implementation references.

- **Version:** 1.4
- **Status:** Final founder-approved MVP baseline; launch gates pending
- **Founder approval:** 2026-12-02
- **Scale target:** Phased pilot to highly available enterprise production
- **Launch geography:** Pathankot, Punjab, India
- **Architecture:** Modular monolith / Turborepo
- **Product:** Property marketplace + local property service directory
- **Requirements review:** 2026-12-02

---

## Baseline approval and release gates

The founder approved the recommendations on 2026-12-02. This document is the approved baseline for development, not a declaration that legal review, production readiness or enterprise targets have already been achieved.

- **MVP:** Deliver the P0 property marketplace first; P1 items are optional follow-on features, not blockers to the pilot. Native apps and paid products remain outside the initial MVP.
- **Pilot:** Use the 90-day working targets in section 1; review them after the pilot with local operators.
- **Legal and privacy gate:** Before collecting or processing real verification documents, or launching publicly with personal data, an Indian legal professional must review and approve the applicable document, consent, data-retention and grievance policies. Use synthetic data until approved. Verification must never be represented as proof of ownership or title.
- **Deployment gate:** Start with a managed database and a small deployment. Document actual cost, availability and recovery limitations; validate enterprise targets before claiming them. The founder approves production spend.
- **Pricing gate:** Listings remain free during the pilot. Introduce paid promotions only after validating local demand and operating costs and receiving founder approval.
- **Mobile:** Reuse versioned REST APIs; native apps and mobile-specific authentication are deferred and must not delay the web MVP.
- **Change control:** The founder is the product decision-maker. Record proposed changes, rationale, effects on scope, cost, security and launch date, and founder approval in this document or the project's issue tracker before changing the baseline. Technical, operations and legal reviews remain launch gates; their approval is not implied by founder approval.
- **Phone verification channel (2026-12-04):** The user selected Meta's WhatsApp API for phone verification. Verify provider onboarding, template/consent requirements, costs and delivery limits before launch. The fallback for users without WhatsApp remains undecided; this selection does not imply legal or operational approval.

---

## 1. Product vision

Create a trusted, hyperlocal marketplace that helps people in Pathankot discover properties for sale, rent, lease and PG accommodation, connect with sellers whose identity, business credentials and listing authority are clearly labelled, and find local property-related service professionals.

The platform should be designed for Pathankot first, while supporting expansion to other cities and districts without architectural redesign.

### Product objectives

1. Build useful local property inventory.
2. Make discovery fast and mobile-friendly.
3. Improve trust through layered seller identity, dealer-business and listing-authority checks, moderation and reporting.
4. Generate measurable leads for property owners and dealers.
5. Give service professionals a discoverable local profile.
6. Establish monetization only after local traction.

### MVP success metrics

For the first 90 days after the pilot opens, the founder owns these working targets; review them with local operators after the pilot. They are directional goals, not guarantees or automatic launch criteria:

- **100 active listings** at day 90: published, available, not paused, expired or closed; exclude duplicates.
- **20 onboarded sellers** by day 90: distinct owners/dealers who passed applicable checks and have at least one approved listing.
- **50 valid enquiries** during the 90 days: enquiries associated with a published listing, excluding records identified as spam or duplicates; do not assume they led to a transaction.

Track the following supporting measures with denominators. Establish baselines during the pilot and agree numerical targets, windows and owners for the remaining measures before using them as success gates.

| Metric                   | Definition to instrument                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Active inventory         | Published listings not expired, paused or marked sold/rented, split by purpose/type and seller type                 |
| Listing completeness     | Share of published listings meeting required photo, price, area-basis, locality and purpose-specific fields         |
| Listing freshness        | Share of active listings whose seller availability confirmation is within the configured freshness window           |
| Search-to-detail rate    | Listing-detail sessions divided by search-result sessions                                                           |
| Contact conversion       | Valid enquiries/contact reveals divided by listing-detail sessions                                                  |
| Enquiry quality          | Share of enquiries sellers mark as relevant/valid, with spam/duplicate share reported separately                    |
| Duplicate-review quality | Candidate rate, confirmed-duplicate rate, authorized-co-listing rate and appeals that overturn a duplicate decision |
| Seller response          | Share of enquiries with a seller response status update within the target response window                           |
| Trust operations         | Report rate, median moderation time and median time to resolve safety reports                                       |
| Retention                | Returning search users within the chosen reporting window                                                           |
| Monetization             | Revenue and refund/dispute rate, measured only after paid products launch                                           |

---

## 2. MVP scope

### Included

P0 items in section 21 are required for the initial pilot. The P1 capabilities listed here are planned follow-ons and do not block pilot launch.

- Public property search and browse
- Property detail pages
- Buy, rent, lease and PG use cases
- Categories: plot/land, house, villa, apartment/flat, builder floor, studio, farmhouse, shop/showroom, office, warehouse, industrial, PG and other
- Owner and dealer registration; service-provider registration (P1)
- Email verification
- Seller mobile verification by OTP is required before a seller can publish listings (Meta WhatsApp API selected; fallback channel undecided)
- Identity document submission (Aadhaar excluded)
- Admin verification workflow
- Precisely scoped identity, dealer-business and listing-authority labels
- Seller phone and identity checks before seller listings can be published
- Listing-authority and dealer-business review, with distinct public verification labels
- Seller profile pages with unique username slug
- Listing create/edit/archive/delete (soft delete)
- Listing review and moderation
- Duplicate-listing detection with an admin review queue and seller appeal path
- Contact reveal gated by a short enquiry form
- Enquiry tracking and seller notifications
- One account can search as a customer and create an eligible seller/provider profile without a second login
- Rental and PG-specific pricing, availability and occupancy details
- Listing availability confirmation and stale-listing controls
- Listing expiry and seller close-as-sold/rented controls
- Service-provider profiles and service offerings (P1)
- Reviews/ratings with moderation (P1)
- Admin dashboard and audit logs
- SEO-friendly URLs and metadata
- Basic analytics
- Responsive mobile-first design
- English, Hindi and Punjabi customer-facing experience, with language preference retained
- Saved listings (P1) and saved-search alerts with user-controlled notification frequency (P1)
- Viewing requests with seller confirmation (P1)

### Excluded from initial MVP

- Native mobile apps
- In-app chat
- Property title/legal verification
- Rent collection, tenant background checks, rental agreement execution and property-management workflows
- Online booking or deposits for properties
- Automated brokerage/commission collection
- Advanced CRM
- AI property recommendations
- Complex bidding/auction
- Multi-city operational tooling (architecture supports it, launch UI focuses Pathankot)
- Automated identity verification vendor integration

### Market benchmark and product implications

Public product pages from established Indian portals show recurring expectations beyond a searchable listing catalogue: richer filters and alerts, map/location-led discovery, listing media and freshness cues, locality/property research, and adjacent rental or home services. These are directional patterns, not a feature-by-feature audit or a requirement to copy paid offerings. Prioritize local trust and inventory quality over parity.

| Observed market pattern                                                                                      | Requirement implication for this product                                                                                                                                        | Priority   |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 99acres describes detailed search filters, saved alerts and locality/property insights.                      | Add saved searches and opt-in alerts; show locality insights only when reliable local data exists.                                                                              | P1 / later |
| Housing.com promotes map-based property search, new-listing notifications and verified location/photos.      | Keep an approximate map view and explicit freshness/verification labels on the roadmap; do not imply identity checks verify property ownership.                                 | P1         |
| Magicbricks surfaces residential and commercial inventory, listing screening and property/locality research. | Make property purpose/type, area basis, possession/availability and listing completeness explicit; defer market-rate estimates until local data quality can support them.       | P0 / later |
| NoBroker combines direct owner/tenant discovery with rental agreements and property-management services.     | Make rental costs and terms transparent; keep transaction, agreement and property-management services out of MVP unless separately validated.                                   | P0 / later |
| Punjab RERA provides public search for registered projects and agents.                                       | For applicable new projects, capture an optional RERA registration reference and clearly label it as seller-provided unless independently checked against the authority record. | P1         |

Benchmark sources (public pages reviewed 2026-12-02):

- [99acres search guidance](https://www.99acres.com/articles/how-to-use-99acres-to-buy-your-dream-home-bgid.html) and [locality insights](https://www.99acres.com/real-estate-insights-irffid)
- [Housing.com property search](https://housing.com/in/buy/searches/M6)
- [Magicbricks](https://www.magicbricks.com/) and [listing help](https://www.magicbricks.com/help/category-detail/search-on-magicbricks)
- [NoBroker](https://www.nobroker.in/) and [rental property management](https://www.nobroker.in/prophub/property-management/rental-property-management/)
- [Punjab RERA registered project search](https://rera.punjab.gov.in/reraindex/PublicView/ProjectInfo)
- [Government of India DPDP Rules 2025 announcement](https://pib.gov.in/PressReleasePage.aspx?PRID=2190014)

---

## 3. Personas and roles

Accounts can hold customer capabilities and eligible seller/provider capabilities together. ADMIN remains a separate privileged role and must never be self-assigned.

| Account capability | Main capabilities                                                                                                                       |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| CUSTOMER (default) | Search, view listings, submit enquiries, save listings, submit reviews if eligible; remains available with seller/provider capabilities |
| OWNER              | Own profile, submit identity and listing-authority evidence, create/manage their own property listings                                  |
| DEALER             | Dealer profile, submit identity/business and listing-authority evidence, manage listings, view lead/analytics                           |
| SERVICE_PROVIDER   | Verification, manage services and service profile                                                                                       |
| ADMIN              | Manage users, verification, listings, reviews, reports, plans, payments, product-managed localities/categories and audit                |

### Role constraints

- A user may search, save and enquire as a customer while also managing an owner, dealer or service-provider profile on the same account; do not require a second login.
- Seller/provider capabilities are activated through onboarding and are distinct from privileged ADMIN access; an ADMIN account cannot hold seller/provider capabilities.
- Capability changes must be audited; users cannot grant themselves ADMIN or moderation permissions.
- Admin access is invitation/seed-only.
- Admin permissions must be least-privilege and optionally scoped by permitted cities/regions; every admin read of sensitive evidence and every mutation must be auditable.
- Ownership checks must be enforced server-side on every mutation.
- A dealer can manage only their own listings.
- An owner can manage only their own listings.
- A provider can manage only their own services.

---

## 4. User journeys

### 4.1 Customer property discovery

1. Open homepage.
2. Choose Buy / Rent / Lease / PG.
3. Choose property type.
4. Search by city/locality.
5. Set budget, area and relevant filters.
6. Browse result cards.
7. Open a listing.
8. View photos, price, description, locality, map, amenities and seller badge.
9. Click **Show Contact**.
10. Submit name, mobile and optional email/message; accept contact consent.
11. Save enquiry record.
12. Reveal seller contact details and WhatsApp link.
13. Optionally save listing or report listing.
14. Optionally save the search and choose whether to receive alerts for matching new or materially updated listings.
15. Where offered, request a viewing; the seller must confirm the appointment before it is treated as scheduled.

### 4.1.1 Rental and PG decision details

For rental listings, show monthly rent, deposit, maintenance (included/separate/unknown), brokerage (amount or none/unknown), availability date, furnishing and stated tenant preferences before contact. For PG listings, also show whether the price is per bed/room, sharing/occupancy, meals (included/optional/not provided), gender/guest rules where supplied, and any mandatory charges. Treat sensitive or discriminatory preferences as a policy/legal review item; do not infer them.

Display currency as INR (₹). A missing asking price means **Price on request**, not zero; distinguish a seller-disclosed zero charge from an unknown charge.

### 4.2 Owner onboarding

1. Register with email and password or passwordless email.
2. Verify email.
3. Select username and fill profile.
4. Verify the seller's mobile number and submit a permitted identity document (not Aadhaar).
5. Admin reviews identity evidence; approval grants only an **Identity Verified** status.
6. For each listing, submit a redacted document or other approved evidence that supports authority to advertise that property.
7. Admin reviews identity and listing-authority evidence separately; rejection includes a reason and resubmission path.
8. Create a listing draft, upload photos and property details, and submit it for moderation and duplicate checks.
9. Listing publishes after required seller verification, authority review and content moderation pass.
10. Owner edits, renews, marks sold/rented, expires or archives listing.
11. Owner periodically confirms availability and can pause a listing without losing its draft details.

### 4.3 Dealer onboarding

Same phone and identity verification flow as Owner, plus a review of dealer/business credentials and any applicable real-estate-agent registration. Each listing must also have evidence that the dealer is authorized to advertise it. Dealer-specific profile information:

- Business/dealer display name
- Optional office address
- About/bio
- Areas served
- Logo/profile image
- Contact preferences
- Username slug

RERA registration is checked when legally applicable to the dealer's activity; do not imply that every agent or transaction is subject to the same registration requirement.

Dealers can manage multiple property listings, within plan limits (limits can initially be unlimited or generous during launch).

### 4.4 Service provider onboarding

1. Register and verify email.
2. Create profile and username.
3. Select service categories (plumber, electrician, mason, carpenter, painter, etc.).
4. Add service area and description.
5. Submit identity document.
6. Admin verification.
7. Add service offerings, optional starting prices and photos.
8. Publish profile/service after moderation.

### 4.5 Admin workflows

- Review identity verification submissions.
- Review dealer/business credentials, applicable agent registration and listing-specific authority evidence.
- Approve/reject with audit trail and reason.
- Review listings.
- Resolve duplicate candidates, seller disputes and authorized co-listing exceptions; never auto-remove a listing based only on a similarity score.
- Reject misleading or spam content.
- Suspend users.
- Resolve reports.
- Moderate reviews.
- Manage product-managed locality/category data (not country/state/city catalogs).
- Review enquiries and marketplace analytics.
- Review abuse, privacy or safety escalations and record resolution.
- Manage paid promotions and payments after monetization is launched.

---

## 5. Verification and trust

### Identity verification statuses

`NOT_SUBMITTED → PENDING → UNDER_REVIEW → VERIFIED | REJECTED`

Use `EXPIRED` when evidence or a registration must be renewed; keep the prior decision in the audit history.

### Seller and listing verification levels

Verification must state exactly what was checked; do not use a generic **Verified Owner**, **Verified Dealer** or **Verified Property** badge.

| Check                            | Evidence and review                                                                                                                                                                                                                               | Public label                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Seller identity                  | Admin reviews a permitted government identity document; seller's mobile number is OTP-verified.                                                                                                                                                   | **Identity Verified**                                                                 |
| Dealer business                  | Admin reviews available business/firm evidence and records the business name/type. When applicable, match the dealer to the Punjab RERA public registry entry and confirm its current status; record registry, reference, result and review date. | **Dealer Business Checked**; show agent registration separately and only when checked |
| Authority to advertise a listing | For each listing, admin reviews an owner/authorized representative's redacted property evidence or written owner authorization and checks that it plausibly matches the listing.                                                                  | **Listing Authority Reviewed**                                                        |

Identity and dealer-business checks belong to the seller profile. Authority-to-advertise evidence is listing-specific and must be re-reviewed when the advertiser or property materially changes. Match the evidence to the claimant and property location/identifier; for representatives, confirm the owner's authorization or mandate. A utility bill, tax receipt, allotment/sale-deed excerpt or owner authorization may support an authority check, but none alone proves clear title or legal ownership. Keep self-declared seller type separate from these review labels.

Dealer business checks do not automatically authorize all the dealer's listings. Allow a listing to be marked as an authorized co-listing when the advertiser provides evidence of authority; do not silently merge its enquiries or hide it as a duplicate.

### Verification requirements

- Aadhaar must not be accepted as the identity document.
- Accept only configured document types, such as PAN, voter ID, driving licence or passport, subject to policy/legal review.
- Store documents in private object storage, not public URLs.
- Only authorized admin roles can access verification files.
- Use short-lived signed URLs for document review.
- Keep access and moderation audit logs.
- Document replacement should preserve history or create a new submission.
- Rejection must include a clear reason.
- Use only precise labels such as **Identity Verified**, **Dealer Business Checked** and **Listing Authority Reviewed**; never label a listing **Property Verified**.
- Identity verification does not prove ownership, title or legality of a property.
- Never display full submitted identity or property documents publicly. Permit the submitter to redact irrelevant identifiers; restrict access to authorized reviewers and log every view/download.
- Record verification type, evidence type, reviewer, result, reviewed date, expiry/recheck date and rejection reason. Notify sellers before expiry and provide a resubmission/appeal path.
- Show badge scope and review date on the profile or listing; remove/expire a badge when evidence expires, is revoked or can no longer be validated.
- Define retention and deletion policy for identity documents and consult Indian privacy/legal requirements before launch.
- Tell the submitter the purpose, access, retention period and support/grievance contact before document upload; collect only fields needed for the chosen check.
- Verification documents and customer enquiry/contact data must be deletable or retained only under a documented legal/operational basis and retention schedule.
- Keep listing-authority and project-registration indicators distinct from identity verification; show who checked it, what was checked and when. A seller-entered RERA number is not a verified badge.

---

## 6. Listing lifecycle

### Listing statuses

`DRAFT, PENDING_REVIEW, PUBLISHED, REJECTED, PAUSED, SOLD, RENTED, LEASED, EXPIRED, ARCHIVED`

Suggested transitions:

- Draft → Pending review
- Pending review → Published / Rejected
- Rejected → Draft (edit and resubmit)
- Published → Sold / Rented / Leased / Expired / Archived
- Published → Paused; Paused → Published only after seller reconfirms availability
- Published → Pending review when a credible duplicate report or new match requires adjudication; Pending review → Rejected only after human confirmation
- Expired → Draft (renew)
- Published → Pending review when material changes require moderation

### Listing moderation

For the MVP, listings should require admin approval before publication. Consider faster/automatic publishing for trusted users later, but keep high-confidence duplicate candidates and listing-authority checks in human review.

Moderation checks:

- Spam/scams
- Duplicate listings
- Misleading prices
- Wrong location
- Inappropriate images
- Missing critical information
- Prohibited content
- Contact details in descriptions (if contact reveal is intended to be gated)

### Duplicate detection and review

Run duplicate checks when a listing is submitted and after material edits. Use several signals, normalized and weighted together:

- Same or nearby location, locality and normalized address/plot/unit identifiers.
- Same purpose and property type, with similar area (compare using area basis), bedrooms/floors and other category-specific details.
- Similar title/description after text normalization, including common English, Hindi and Punjabi spellings.
- Reused listing photos detected with an internal perceptual-image hash.
- Seller/contact overlap as a supporting signal only; a dealer can legitimately advertise multiple properties.
- Price similarity as a weak signal only; prices change and are not a property identifier.

Use configurable thresholds calibrated against local reviewed listings. Exact repeat submissions by the same seller for the same property/unit should direct the seller to edit or renew the existing listing instead of publishing a second active copy. Cross-seller matches are only candidates: route them to human review, since a property can have an owner and authorized dealers/co-agents advertising it. Never auto-merge listings, expose another seller's private details, or reject/delete a cross-seller listing solely from a score or reused image.

Give admins matched-signal summaries and allow outcomes of **duplicate**, **not duplicate**, or **authorized co-listing**, with reviewer, reason and audit trail. Let sellers appeal a duplicate decision and let customers report suspected duplicates. After human confirmation, move duplicate listings to `REJECTED` with the duplicate reason so they leave active results; preserve their records and enquiries for audit. Permit appeal and admin correction of an incorrect decision.

### Expiry

- Default listing lifetime: configurable (e.g. 60–90 days).
- Send reminders before expiry.
- Expire automatically using a background job.
- Store `last_confirmed_available_at`; prompt sellers to reconfirm availability on a configurable cadence and stop presenting unconfirmed listings as freshly checked.
- Show publication/last-confirmed dates to customers; never reset freshness just because a listing was edited without confirming availability.
- Seller must renew or confirm availability.
- SOLD/RENTED listings should not appear in active search.
- Keep historical listing state for analytics and audit.

---

## 7. Search and listing data

### Property purposes

`SALE, RENT, LEASE, PG`

### Property categories

`PLOT_LAND, HOUSE, VILLA, APARTMENT, BUILDER_FLOOR, STUDIO, FARMHOUSE, SHOP, SHOWROOM, OFFICE, WAREHOUSE, INDUSTRIAL, PG, OTHER`

Use master-data tables for category labels and configurable attributes.
Only offer categories valid for the selected purpose; keep `OTHER` as a moderated fallback rather than a substitute for common inventory types.

### Search filters

- Purpose
- Property category
- City
- Locality
- Minimum/maximum price
- Area range and area unit
- Bedrooms/bathrooms
- Furnishing
- Facing
- Floor
- Parking
- Seller type (owner/dealer)
- Identity verified / dealer business checked / listing authority reviewed (distinct filters)
- Availability date and move-in timing for rentals
- Furnishing, deposit range, maintenance inclusion and brokerage disclosure for rentals
- PG occupancy/sharing, price basis (per bed/room) and meals where applicable
- Newest / price ascending / price descending
- Search by locality, landmark and common spelling/transliteration variants
- Map view with approximate listing locations (P1; do not expose exact private residential coordinates)
- Saved searches with email/in-app alert frequency controls (P1)

### Location master

Use the `country-state-city` npm package as the source for country, state and city selection. Do not create or seed database master tables for those package-provided values. Persist the selected country/state/city identifiers and display values on profiles and listings; use country and state ISO codes plus the city name as the stable location key, not package array positions or generated database IDs.

Localities and landmarks are not supplied by that package. Keep only the product-managed locality data needed for Pathankot search, aliases and coordinates; relate it to a city using the country/state codes and city name, not a city master-table foreign key. Seed and validate Pathankot localities with local knowledge. Support nearby villages/towns and district expansion later.
Allow locality/landmark discovery in English, Hindi and Punjabi spellings. Public pages and maps must not expose a precise private residential address or exact coordinates by default; show the seller-selected locality or an approximate map pin.

### Units

Support locally relevant area units: square feet, square yards, square metres, marla, kanal and acres. Record the original entered value and unit, plus area basis (carpet, built-up, super/built-up, plot or not specified). Normalize only using documented, configurable conversions validated for the locality and property context; do not silently assume one universal marla/kanal conversion.

---

## 8. Contact reveal and enquiries

Contact details should initially be hidden on listing detail pages.

### Contact reveal flow

1. Customer clicks Show Contact.
2. Form collects name and mobile, optional email/message.
3. Validate and rate-limit submission.
4. Record enquiry and consent timestamp.
5. Reveal contact details.
6. Send seller notification (email initially; WhatsApp later).
7. Record contact reveal analytics.

### Enquiry fields

- Listing ID
- Seller ID
- Optional customer account ID
- Customer name
- Mobile
- Email
- Message
- Consent
- Consent notice/version and purpose shown at submission
- Source (listing, search, campaign)
- Contact revealed timestamp
- Seller response status (new, contacted, viewing arranged, closed, spam)
- Created timestamp

Anti-abuse:

- Rate limit by IP and phone.
- CAPTCHA after suspicious activity.
- Duplicate enquiry suppression window.
- Optional phone OTP for higher-risk activity.
- Never expose seller phone numbers through APIs before the contact reveal is authorized.
- Make contact-reveal consent specific, unbundled from marketing, and withdrawable where applicable. Explain how enquiry data will be used and retained; provide a privacy/grievance contact and support deletion/correction requests subject to applicable law.
- Let sellers mute, block or report abusive leads without exposing customer data to other sellers.

Viewing requests are not bookings or guarantees. Capture requested time windows and seller confirmation; do not collect deposits or represent a viewing as confirmed until the seller accepts.

---

## 9. Reviews

- Rating: 1–5.
- Text review optional.
- Reviews must be moderated.
- One review per reviewer/reviewed-user relationship per configured context (define policy).
- Prefer requiring a recorded enquiry or other interaction to review.
- Users cannot review themselves.
- Admin can hide/reject reviews with an audit record.
- Aggregate rating/count should be cached or maintained transactionally.

---

## 10. Monetization

Do not charge for listings during the 90-day pilot. Focus on trust, local supply and qualified leads. After the pilot, offer paid promotions only after validating local demand and operating costs and receiving founder approval; the prices below are hypotheses, not approved rates.

### Revenue streams

1. Featured/boosted listings
2. Dealer subscription plans
3. Service-provider premium profiles
4. Lead/contact credits (only after lead quality is proven)
5. Local advertising (builders, home-loan agents, interiors, construction suppliers)
6. Sponsored locality/category placements

### Hypothesis pricing to validate locally

| Product                           |  Initial test price |
| --------------------------------- | ------------------: |
| Basic listing                     |                Free |
| Featured listing – 7 days         |           ₹199–₹399 |
| Featured listing – 30 days        |           ₹499–₹999 |
| Dealer Basic                      |          ₹499/month |
| Dealer Pro                        |          ₹999/month |
| Dealer Premium                    |        ₹1,999/month |
| Service provider featured profile |     ₹199–₹499/month |
| Qualified lead credit             | Experiment ₹25–₹100 |

These are test prices, not market research conclusions. Interview 10–20 local dealers and providers before introducing them.

### Dealer plan ideas

| Feature             | Free                                      | Basic           | Pro              |
| ------------------- | ----------------------------------------- | --------------- | ---------------- |
| Listing quota       | Limited                                   | Higher          | Highest          |
| Profile             | Standard                                  | Standard        | Premium          |
| Verification labels | Earned through applicable evidence review | Same            | Same             |
| Analytics           | Basic                                     | More            | Advanced         |
| Featured credits    | None                                      | Small allowance | Larger allowance |
| Lead tracking       | Basic                                     | Yes             | Yes              |

Identity verification should not be pay-to-verify.

---

## 11. Payment gateway

Recommended initial integration: **Razorpay**, subject to merchant onboarding and current terms. Evaluate Cashfree and PhonePe PG as alternatives.

When monetization is approved after the pilot, support:

- UPI
- Cards
- Net banking
- Payment status webhooks
- Refund support
- Receipts
- Payment history

### Payment abstraction

Implement a provider interface so business logic is not coupled to a single vendor:

```ts
interface PaymentProvider {
  createOrder(input: CreateOrderInput): Promise<PaymentOrder>;
  verifyPayment(input: VerifyPaymentInput): Promise<PaymentResult>;
  refund(input: RefundInput): Promise<RefundResult>;
}
```

### Payment rules

- Create a pending payment record before checkout.
- Verify payment server-side.
- Verify webhook signatures.
- Process webhooks idempotently.
- Never activate paid features solely from browser success.
- Keep gateway IDs, amount, currency, status, fees, timestamps and refund state.
- Use integer paise for money calculations; do not use floating-point for payment amounts.

---

## 12. Recommended architecture

### Pattern

**Modular monolith**: one API codebase and one authoritative relational database, with separate domain modules and background workers. Keep the web/API stateless so replicas can be added behind a load balancer; store durable state in PostgreSQL/object storage, not process memory or Redis. Use Redis for cache and rate-limit coordination, and pg-boss for PostgreSQL-backed durable jobs. Emit domain events through a transactional outbox so database updates and asynchronous work cannot silently diverge.

Scale web/API replicas, worker concurrency, database capacity and search infrastructure independently based on measured load and SLOs. Preserve module boundaries, but do not split into microservices until a measured scaling, reliability or team-ownership need justifies the added operational cost.

### System diagram

```mermaid
flowchart TD
    User[Customers / Owners / Dealers / Providers / Admin]
    User --> Web[Next.js Web App]
    Web --> API[NestJS REST API]

    API --> Auth[Auth Module]
    API --> Profiles[Profiles Module]
    API --> Verification[Verification Module]
    API --> Listings[Listings Module]
    API --> Properties[Property Module]
    API --> Services[Services Module]
    API --> Enquiries[Enquiry Module]
    API --> Reviews[Reviews Module]
    API --> Payments[Payments Module]
    API --> Admin[Admin Module]
    API --> Notifications[Notifications Module]

    Modules --> DB[(PostgreSQL + PostGIS + pg-boss)]
    API --> Redis[(Redis cache / rate limits)]
    Worker <--> DB
    API --> Storage[Private/Public Object Storage]
    Worker --> Email[Resend / Email]
    Worker --> WhatsApp[WhatsApp Provider]
    Payments --> Gateway[Razorpay]
```

### Backend modules

- `auth`
- `users`
- `profiles`
- `verification`
- `listings`
- `properties`
- `locations`
- `categories`
- `listing-images`
- `enquiries`
- `saved-searches`
- `viewing-requests` (P1)
- `reviews`
- `services`
- `search`
- `payments`
- `subscriptions`
- `promotions`
- `notifications`
- `privacy-requests`
- `reports`
- `admin`
- `analytics`
- `audit`
- `outbox` / event dispatch

Modules own their business logic and repositories. Avoid direct cross-module database access where possible; expose service methods or internal domain events.

### API conventions

- REST API under `/api/v1`
- Swagger/OpenAPI
- DTO validation
- Consistent error format
- Pagination (cursor pagination for high-volume feeds; page pagination initially acceptable)
- Rate limiting
- Per-account/IP quotas for expensive searches, uploads, OTP and contact reveals
- API request correlation ID
- Liveness/readiness endpoints, request timeouts and graceful shutdown for orchestration
- Authentication guard and role guard
- Ownership policies
- Idempotency keys for payment operations and retryable side-effecting mutations (enquiries, contact reveals, listing submissions and verification submissions)
- Backward-compatible API/schema changes and a documented deprecation policy for `/api/v1`
- Web and future mobile clients must use the same versioned business APIs and server-side authorization; do not make native mobile apps a web MVP dependency.
- Pre-signed, short-lived object-storage uploads for large media/documents; do not proxy large files through API instances
- Keep read-after-write operations (publish, moderation, enquiry state) on the authoritative database; document bounded eventual consistency for search indexes/caches
- Apply explicit timeouts and bounded retries with backoff to external services; surface unavailable dependencies rather than returning success-shaped fallbacks

---

## 13. Database design

Use PostgreSQL with Prisma. Use UUID primary keys. Add created/updated timestamps consistently. Use soft-delete for user-generated marketplace content where recovery/audit is needed.

### Core tables

#### `users`

- `id UUID PK`
- `email VARCHAR UNIQUE NULL`
- `phone VARCHAR UNIQUE NULL`
- `password_hash VARCHAR NULL`
- `status ENUM(ACTIVE, SUSPENDED, DELETED, PENDING)`
- `email_verified_at TIMESTAMPTZ NULL`
- `phone_verified_at TIMESTAMPTZ NULL`
- `created_at`
- `updated_at`

Require at least one verified sign-in method before activation. A customer capability is implicit; seller/provider capabilities are stored separately and may coexist. ADMIN is a server-controlled privileged role, never granted by ordinary onboarding.

#### `user_roles`

- `user_id UUID FK users`
- `role ENUM(OWNER, DEALER, SERVICE_PROVIDER, ADMIN)`
- `created_at`
- Unique `(user_id, role)`

Enforce ADMIN assignment through the invitation/seed workflow only, prohibit combining ADMIN with seller/provider roles, and audit every capability change.

#### `admin_access_scopes`

- `id UUID PK`
- `user_id UUID FK users`
- `permission ENUM(USER_SUPPORT, LISTING_MODERATION, SELLER_VERIFICATION, PRIVACY_REVIEW, BILLING, CONFIGURATION, AUDIT_READ)`
- `scope_type ENUM(GLOBAL, CITY)`
- `country_code CHAR(2) NULL`
- `state_code VARCHAR NULL`
- `city_name VARCHAR NULL`
- `granted_by UUID FK users`
- `expires_at TIMESTAMPTZ NULL`
- `created_at TIMESTAMPTZ`

Enforce city scope in every admin query and mutation, not only in the UI. Grant global scope only where operationally required; expire and review grants periodically.

#### `user_profiles`

- `user_id UUID PK/FK users`
- `username VARCHAR UNIQUE`
- `full_name VARCHAR`
- `profile_image_key VARCHAR NULL`
- `bio TEXT NULL`
- `address TEXT NULL`
- `country_code CHAR(2)`
- `country_name VARCHAR`
- `state_code VARCHAR`
- `state_name VARCHAR`
- `city_name VARCHAR`
- `locality_id UUID FK NULL`
- `business_name VARCHAR NULL` (dealer profile)
- `business_registration_reference VARCHAR NULL` (where applicable)
- `latitude DECIMAL NULL`
- `longitude DECIMAL NULL`
- `preferred_language ENUM(EN, HI, PA) DEFAULT EN`
- `created_at`
- `updated_at`

#### `user_verifications`

- `id UUID PK`
- `user_id UUID FK`
- `country_code`, `state_code`, `city_name` (immutable location snapshot, all nullable for legacy records)
- `verification_type ENUM(IDENTITY, DEALER_BUSINESS, RERA_AGENT_REGISTRATION)`
- `status ENUM(NOT_SUBMITTED, PENDING, UNDER_REVIEW, VERIFIED, REJECTED, EXPIRED)`
- `submitted_at`
- `reviewed_at NULL`
- `reviewed_by UUID FK users NULL`
- `rejection_reason TEXT NULL`
- `expires_at NULL`
- `consent_at NULL`, `consent_notice_version NULL` (not populated by the synthetic submission flow)
- `created_at`
- `updated_at`

Synthetic submission records a catalog-validated location snapshot and
`submitted_at` atomically with the transition to `PENDING`; later profile
changes do not change that snapshot.

#### `verification_documents`

- `id UUID PK`
- `verification_id UUID FK NULL`
- `listing_authorization_id UUID FK NULL`
- `document_type ENUM(configured identity document types, BUSINESS_REGISTRATION, RERA_CERTIFICATE, PROPERTY_TAX_RECORD, UTILITY_BILL, SALE_DEED_EXCERPT, ALLOTMENT_LETTER, OWNER_AUTHORIZATION, OTHER)`
- `storage_key VARCHAR`
- `original_filename VARCHAR`
- `mime_type VARCHAR`
- `file_size BIGINT`
- `document_number_encrypted VARCHAR NULL`
- `uploaded_at`
- `superseded_at NULL` (set when a draft document is replaced; prior rows and objects remain private)

Exactly one of `verification_id` or `listing_authorization_id` must be set.
The current upload API sets only `verification_id`; a database check for the
general invariant remains pending. Submitted synthetic verifications require
one current (`superseded_at IS NULL`) matching document. Documents are private.
Use signed, short-lived access URLs and strict admin authorization. Do not
accept Aadhaar.

#### `listing_authorizations`

- `id UUID PK`
- `listing_id UUID FK`
- `submitter_user_id UUID FK users`
- `authority_type ENUM(OWNER, AUTHORIZED_REPRESENTATIVE, AUTHORIZED_DEALER)`
- `status ENUM(PENDING, UNDER_REVIEW, APPROVED, REJECTED, REVOKED, EXPIRED)`
- `reviewed_by UUID FK users NULL`
- `reviewed_at TIMESTAMPTZ NULL`
- `expires_at TIMESTAMPTZ NULL`
- `owner_confirmation_at TIMESTAMPTZ NULL`
- `rejection_reason TEXT NULL`
- `created_at`
- `updated_at`

#### `localities`

- `id UUID PK`
- `country_code CHAR(2)`
- `state_code VARCHAR`
- `city_name VARCHAR`
- `name VARCHAR`
- `slug VARCHAR`
- `aliases JSONB` (known English, Hindi and Punjabi spellings and transliterations)
- `postal_code VARCHAR NULL`
- `latitude DECIMAL NULL`
- `longitude DECIMAL NULL`
- `is_active BOOLEAN`
- Unique `(country_code, state_code, city_name, slug)`

The locality read API returns active records in the requested canonical city,
including configured aliases; it does not seed this table. The admin catalog API
supports scoped creation, listing and updates, retaining immutable city and
slug identifiers. See [Admin catalog](./API.md#admin-catalog).

#### `property_types`

- `id UUID PK`
- `name VARCHAR`
- `slug VARCHAR UNIQUE`
- Allowed purposes are stored in the `property_type_purposes` relation.
- `attributes_schema JSONB`
- `sort_order INT`
- `is_active BOOLEAN`

Global configuration admins can create, list and update property types through
the admin catalog API. Slugs are immutable and writes are audited.

#### `property_type_purposes`

- `property_type_id UUID FK property_types`
- `purpose ENUM(SALE, RENT, LEASE, PG)`
- Primary key `(property_type_id, purpose)`

The admin API replaces the allowed-purpose set transactionally and refuses to
remove a purpose referenced by any listing.

#### `listings`

- `id UUID PK`
- `seller_user_id UUID FK users`
- `title VARCHAR`
- `slug VARCHAR`
- `description TEXT`
- `purpose ENUM(SALE, RENT, LEASE, PG)`
- `property_type_id UUID FK`
- `country_code CHAR(2)`
- `country_name VARCHAR`
- `state_code VARCHAR`
- `state_name VARCHAR`
- `city_name VARCHAR`
- `locality_id UUID FK NULL`
- `address TEXT NULL`
- `location GEOGRAPHY(POINT,4326) NULL` (PostGIS)
- `price BIGINT NULL` (asking amount in whole INR rupees; never paise)
- `price_type ENUM(TOTAL, MONTHLY, YEARLY, PER_UNIT, PER_BED_MONTH, PER_ROOM_MONTH)`
- `negotiable BOOLEAN`
- `area_value DECIMAL(14,2) NULL`
- `area_unit ENUM(SQFT, SQYD, SQM, MARLA, KANAL, ACRE) NULL`
- `area_basis ENUM(CARPET, BUILT_UP, SUPER_BUILT_UP, PLOT, UNSPECIFIED)`
- `area_sqm_normalized DECIMAL NULL`
- `bedrooms INT NULL`
- `bathrooms INT NULL`
- `furnishing ENUM(UNFURNISHED, SEMI_FURNISHED, FURNISHED, NOT_APPLICABLE) NULL`
- `status ENUM(DRAFT, PENDING_REVIEW, PUBLISHED, REJECTED, PAUSED, SOLD, RENTED, LEASED, EXPIRED, ARCHIVED)`
- `published_at TIMESTAMPTZ NULL`
- `expires_at TIMESTAMPTZ NULL`
- `last_confirmed_available_at TIMESTAMPTZ NULL`
- `sold_at TIMESTAMPTZ NULL`
- `created_at`
- `updated_at`
- `deleted_at NULL`

The draft API assigns the seller and `DRAFT` status server-side, keeps the slug
stable, stores prices as whole INR and area in the supplied unit, and does not
set normalized area. Draft reads and updates are restricted to the active
owner/dealer seller. Draft submission, scoped moderation and public listing
read endpoints are documented in [Listing submission, moderation and
discovery](./API.md#listing-submission-moderation-and-discovery); these APIs do
not replace the remaining image upload, listing-authority or full
status-lifecycle work.

Indexes should be driven by real filter combinations. Start with indexes on status, purpose, type, country/state/city/locality, price and created time; use composite indexes for common search patterns. Validate location fields against the selected values from `country-state-city` at input time; do not rely on a database foreign key to package data.

#### `property_details`

- `listing_id UUID PK/FK listings`
- `availability_date DATE NULL`
- `deposit_amount_inr BIGINT NULL`
- `maintenance_amount_inr BIGINT NULL`
- `maintenance_included BOOLEAN NULL`
- `brokerage_amount_inr BIGINT NULL`
- `brokerage_disclosure ENUM(NONE, AMOUNT, NEGOTIABLE, UNKNOWN)`
- `pg_price_basis ENUM(PER_BED, PER_ROOM, WHOLE_PROPERTY) NULL`
- `pg_sharing_capacity INT NULL`
- `pg_meals ENUM(INCLUDED, OPTIONAL, NOT_PROVIDED, UNKNOWN) NULL`
- `tenant_preferences JSONB NULL` (only seller-stated, policy-approved values)
- `rera_registration_number VARCHAR NULL` (seller-provided unless independently checked)
- `plot_dimensions VARCHAR NULL`
- `facing ENUM NULL`
- `road_width DECIMAL NULL`
- `floor_number INT NULL`
- `total_floors INT NULL`
- `construction_year INT NULL`
- `possession_status ENUM NULL`
- `parking BOOLEAN NULL`
- `gated_community BOOLEAN NULL`
- `additional_attributes JSONB`

Use dedicated columns for attributes frequently filtered; JSONB for uncommon category-specific attributes.
The private draft details API reads and partially updates the typed fields above,
except road width and the JSON fields. Money is transmitted as whole-INR
strings and availability as a calendar date. RERA data is seller-declared.
Road-width units, policy-approved tenant preferences, additional attributes and
mandatory PG charges remain pending; draft data is not publication validation.

#### `listing_images`

- `id UUID PK`
- `listing_id UUID FK`
- `storage_key VARCHAR`
- `sort_order INT`
- `is_cover BOOLEAN`
- `width INT NULL`
- `height INT NULL`
- `perceptual_hash VARCHAR NULL` (internal duplicate-detection signal; not displayed)
- `created_at`

Store media in object storage, not PostgreSQL. Generate resized variants and optimize uploads.

#### `listing_duplicate_candidates`

- `id UUID PK`
- `listing_id UUID FK listings`
- `candidate_listing_id UUID FK listings`
- `similarity_score DECIMAL`
- `matched_signals JSONB` (non-sensitive signal names/summaries only)
- `review_status ENUM(PENDING, DUPLICATE, NOT_DUPLICATE, AUTHORIZED_CO_LISTING)`
- `reviewed_by UUID FK users NULL`
- `review_reason TEXT NULL`
- `reviewed_at TIMESTAMPTZ NULL`
- `created_at`
- Unique unordered listing pair (store IDs in a consistent order)

Do not store raw identity/property-document contents or another seller's private contact information in candidate metadata.

#### `listing_features`

- `id UUID PK`
- `name VARCHAR`
- `slug VARCHAR UNIQUE`
- `category VARCHAR NULL`

#### `listing_feature_values`

- `listing_id UUID FK`
- `feature_id UUID FK`
- Composite unique `(listing_id, feature_id)`

#### `enquiries`

- `id UUID PK`
- `listing_id UUID FK`
- `seller_user_id UUID FK`
- `customer_user_id UUID FK NULL`
- `customer_name VARCHAR`
- `customer_phone VARCHAR`
- `customer_email VARCHAR NULL`
- `message TEXT NULL`
- `consent BOOLEAN`
- `consent_notice_version VARCHAR`
- `marketing_opt_in BOOLEAN DEFAULT FALSE`
- `contact_revealed_at TIMESTAMPTZ NULL`
- `seller_response_status ENUM(NEW, CONTACTED, VIEWING_ARRANGED, CLOSED, SPAM)`
- `source VARCHAR`
- `created_at`

#### `listing_views`

- `id UUID PK`
- `listing_id UUID FK`
- `user_id UUID NULL`
- `anonymous_id VARCHAR NULL`
- `session_id VARCHAR NULL`
- `source VARCHAR NULL`
- `created_at`

Use privacy-conscious analytics and avoid collecting more identifiers than necessary.
Treat view events as high-volume analytics data: partition/expire raw events by time according to a documented retention policy, and retain longer-lived aggregates separately. Never let event retention delete enquiries, audit evidence or other transactional records.

#### `saved_listings`

- `user_id UUID FK`
- `listing_id UUID FK`
- `created_at`
- Unique `(user_id, listing_id)`

#### `saved_searches` (P1)

- `id UUID PK`
- `user_id UUID FK`
- `criteria JSONB` (validated search filters)
- `alert_frequency ENUM(OFF, DAILY, WEEKLY)`
- `last_notified_at TIMESTAMPTZ NULL`
- `created_at`
- `updated_at`

#### `viewing_requests` (P1)

- `id UUID PK`
- `listing_id UUID FK`
- `customer_user_id UUID FK NULL`
- `seller_user_id UUID FK`
- `requested_time_windows JSONB`
- `status ENUM(REQUESTED, CONFIRMED, DECLINED, CANCELLED, COMPLETED)`
- `created_at`
- `updated_at`

Viewing requests are not reservations and must not accept deposits.
For charges, distinguish an explicitly disclosed zero/no charge from an unknown value; never render missing values as “free”.

#### `privacy_requests`

- `id UUID PK`
- `user_id UUID FK NULL`
- `request_type ENUM(ACCESS, CORRECTION, DELETION, CONSENT_WITHDRAWAL, GRIEVANCE)`
- `status ENUM(OPEN, IN_REVIEW, COMPLETED, REJECTED)`
- `created_at`
- `resolved_at TIMESTAMPTZ NULL`

#### `reviews`

- `id UUID PK`
- `reviewer_user_id UUID FK`
- `reviewed_user_id UUID FK`
- `listing_id UUID FK NULL`
- `rating SMALLINT CHECK (rating BETWEEN 1 AND 5)`
- `review TEXT NULL`
- `status ENUM(PENDING, APPROVED, REJECTED, HIDDEN)`
- `created_at`
- `updated_at`

Prevent self-reviews. Define one-review-per-context policy and preferably require an enquiry/interaction.

#### `service_categories`

- `id UUID PK`
- `name VARCHAR`
- `slug VARCHAR UNIQUE`
- `icon VARCHAR NULL`
- `is_active BOOLEAN`

#### `services`

- `id UUID PK`
- `provider_user_id UUID FK users`
- `category_id UUID FK service_categories`
- `title VARCHAR`
- `description TEXT`
- `price_type ENUM(FIXED, STARTING_AT, QUOTE, HOURLY, DAILY)`
- `starting_price BIGINT NULL`
- `service_area JSONB`
- `status ENUM(DRAFT, PENDING_REVIEW, PUBLISHED, REJECTED, ARCHIVED)`
- `created_at`
- `updated_at`

#### `reports`

- `id UUID PK`
- `reporter_user_id UUID FK NULL`
- `target_type ENUM(USER, LISTING, REVIEW, SERVICE)`
- `target_id UUID`
- `reason ENUM(configurable, including DUPLICATE_LISTING)`
- `description TEXT NULL`
- `status ENUM(OPEN, UNDER_REVIEW, RESOLVED, DISMISSED)`
- `reviewed_by UUID NULL`
- `reviewed_at NULL`
- `created_at`

#### `notifications`

- `id UUID PK`
- `user_id UUID FK`
- `channel ENUM(EMAIL, WHATSAPP, IN_APP)`
- `type VARCHAR`
- `payload JSONB`
- `status ENUM(PENDING, SENT, FAILED)`
- `sent_at NULL`
- `created_at`

#### `audit_logs`

- `id UUID PK`
- `actor_user_id UUID NULL`
- `action VARCHAR`
- `entity_type VARCHAR`
- `entity_id UUID NULL`
- `metadata JSONB`
- `ip_address INET NULL`
- `created_at`

Do not store secrets, passwords, OTP values or complete identity documents in audit metadata.
Treat audit logs as append-only; restrict access, redact personal data and define retention/export controls.

#### `outbox_events`

- `id UUID PK`
- `aggregate_type VARCHAR`
- `aggregate_id UUID`
- `event_type VARCHAR`
- `payload JSONB`
- `created_at TIMESTAMPTZ`
- `available_at TIMESTAMPTZ`
- `attempt_count INT`
- `processed_at TIMESTAMPTZ NULL`
- `last_error_code VARCHAR NULL`

Write an outbox event in the same database transaction as its business change. Workers publish/process events idempotently and retain failures for alerting and controlled replay.

#### `idempotency_keys`

- `id UUID PK`
- `actor_user_id UUID NULL`
- `scope_hash VARCHAR` (actor and operation scope)
- `key_hash VARCHAR`
- `operation VARCHAR`
- `response_reference VARCHAR NULL`
- `expires_at TIMESTAMPTZ`
- `created_at TIMESTAMPTZ`

Unique `(scope_hash, key_hash)`. Use for retryable API mutations; store a hash of the client key, not the raw key. Define retention by operation.

#### Monetization tables (phase 2)

`plans`

- `id`, `name`, `price`, `billing_period`, `listing_limit`, `featured_credits`, `features JSONB`, `is_active`

`subscriptions`

- `id`, `user_id`, `plan_id`, `status`, `starts_at`, `ends_at`, `provider_subscription_id`, `created_at`

`promotions`

- `id`, `listing_id`, `user_id`, `promotion_type`, `starts_at`, `ends_at`, `status`, `payment_id`

`payments`

- `id`, `user_id`, `provider`, `provider_order_id`, `provider_payment_id`, `amount_paise`, `currency`, `status`, `purpose`, `metadata JSONB`, `created_at`, `updated_at`

`refunds`

- `id`, `payment_id`, `provider_refund_id`, `amount_paise`, `status`, `reason`, `created_at`

`otp_requests`

- `id`, `user_id NULL`, `phone`, `purpose`, `provider`, `status`, `expires_at`, `attempt_count`, `created_at`

`refresh_tokens`

- `id`, `user_id`, `token_hash`, `device_label`, `expires_at`, `revoked_at`, `created_at`

---

## 14. Monorepo structure

Use pnpm workspaces and Turborepo.

```text
property-marketplace/
├── apps/
│   ├── web/                      # Next.js public + user dashboards
│   ├── api/                      # NestJS REST API
│   └── worker/                   # pg-boss workers
├── packages/
│   ├── ui/                       # Shared UI components
│   ├── config/                   # Shared eslint/tsconfig
│   ├── types/                    # Shared types (minimal)
│   ├── validation/               # Zod schemas
│   ├── api-client/               # Typed API client
│   ├── constants/                # Shared enums/constants
│   └── utils/                    # Pure shared utilities
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed/
├── docs/
│   ├── PRD.md
│   ├── architecture.md
│   ├── database.md
│   └── API.md
├── infra/
│   ├── docker/
│   └── deployment/
├── .github/
│   └── workflows/
├── docker-compose.yml
├── turbo.json
├── pnpm-workspace.yaml
├── package.json
└── README.md
```

### NestJS module pattern

Each module should follow a consistent pattern:

```text
listings/
├── listings.module.ts
├── listings.controller.ts
├── listings.service.ts
├── listings.repository.ts
├── dto/
│   ├── create-listing.dto.ts
│   ├── update-listing.dto.ts
│   └── search-listings.dto.ts
├── policies/
├── events/
├── tests/
└── domain/
```

Do not overabstract CRUD in the early stage. Add domain services and policies where business rules justify them.

### Frontend route structure

```text
apps/web/src/app/
├── (public)/
│   ├── page.tsx
│   ├── properties/
│   │   ├── page.tsx
│   │   └── [slug]/page.tsx
│   ├── dealers/[username]/page.tsx
│   ├── owners/[username]/page.tsx
│   ├── providers/[username]/page.tsx
│   └── services/page.tsx
├── (auth)/
│   ├── login/
│   ├── register/
│   └── verify/
├── dashboard/
│   ├── listings/
│   ├── enquiries/
│   ├── profile/
│   ├── verification/
│   └── services/
└── admin/
    ├── verifications/
    ├── listings/
    ├── users/
    ├── reports/
    └── dashboard/
```

Use server components for SEO-facing pages and data loading where practical. Use client components for interactive filters, forms, galleries and dashboard interactions.

---

## 15. API endpoints (illustrative)

Prefix: `/api/v1`

### Auth

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/refresh`
- `POST /auth/verify-email`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `POST /auth/otp/request` (required for seller mobile verification)
- `POST /auth/otp/verify` (required for seller mobile verification)

### Profiles

- `GET /profiles/:username`
- `PATCH /profiles/me`
- `GET /profiles/me`
- `POST /profiles/me/capabilities` (activate an owner, dealer or provider profile)

### Verification

- `POST /verifications`
- `POST /verifications/documents`
- `GET /verifications/me`
- `GET /admin/verifications`
- `POST /admin/verifications/:id/approve`
- `POST /admin/verifications/:id/reject`
- `POST /listings/:id/authorizations`
- `GET /listings/:id/authorizations/me`
- `GET /admin/listing-authorizations`
- `POST /admin/listing-authorizations/:id/approve`
- `POST /admin/listing-authorizations/:id/reject`
- `POST /admin/listing-authorizations/:id/revoke`

### Listings

- `GET /listings`
- `GET /listings/:slug`
- `POST /listings`
- `PATCH /listings/:id`
- `DELETE /listings/:id` (soft delete/archive)
- `POST /listings/:id/submit`
- `POST /listings/:id/renew`
- `POST /listings/:id/mark-sold`
- `POST /listings/:id/mark-rented`
- `POST /listings/:id/mark-leased`
- `POST /listings/:id/pause`
- `POST /listings/:id/confirm-availability`
- `POST /listings/:id/duplicate-appeals`
- `POST /listings/:id/duplicate-reports`
- `POST /listings/:id/contact-reveal`

### Enquiries

- `POST /enquiries`
- `GET /seller/enquiries`
- `GET /seller/enquiries/:id`
- `PATCH /seller/enquiries/:id/status`

### Discovery and viewing (P1)

- `GET /saved-listings`
- `POST /saved-listings`
- `DELETE /saved-listings/:listingId`
- `GET /saved-searches`
- `POST /saved-searches`
- `PATCH /saved-searches/:id`
- `DELETE /saved-searches/:id`
- `POST /listings/:id/viewing-requests`
- `GET /seller/viewing-requests`
- `PATCH /seller/viewing-requests/:id`

### Privacy

- `POST /privacy-requests`
- `GET /privacy-requests/me`

### Reviews

- `POST /reviews`
- `GET /profiles/:username/reviews`
- `GET /admin/reviews`
- `PATCH /admin/reviews/:id/status`

### Services

- `GET /services`
- `GET /services/:slug`
- `POST /services`
- `PATCH /services/:id`
- `DELETE /services/:id`

### Admin

- `GET /admin/dashboard`
- `GET /admin/users`
- `PATCH /admin/users/:id/status`
- `GET /admin/listings`
- `POST /admin/listings/:id/approve`
- `POST /admin/listings/:id/reject`
- `GET /admin/listing-duplicate-candidates`
- `POST /admin/listing-duplicate-candidates/:id/resolve`
- `GET /admin/reports`
- `POST /admin/reports/:id/resolve`
- `GET /admin/privacy-requests`
- `PATCH /admin/privacy-requests/:id`

### Payments (phase 2)

- `POST /payments/orders`
- `POST /payments/verify`
- `POST /payments/webhooks/razorpay`
- `GET /payments/me`
- `POST /payments/:id/refund`

---

## 16. Authentication and security

### Authentication

Initial recommendation:

- Email/password with Argon2id password hashing, or passwordless email login if desired.
- Email verification.
- Secure, HTTP-only, SameSite cookies for refresh/session tokens.
- Short-lived access tokens.
- Refresh-token rotation and revocation.
- Mobile OTP verification is required before a seller can publish. Use Meta's WhatsApp API as selected for delivery; determine a fallback for users without WhatsApp before launch.

Do not store access tokens in localStorage if a secure cookie-based architecture can be used.
Require MFA for all admin accounts; use phishing-resistant MFA where supported. Prohibit shared admin accounts and provide a separately audited break-glass process.

For a future native app, add a mobile-appropriate authentication flow before release: store refresh tokens in platform-secure storage, rotate and revoke them, use short-lived access tokens, and support device-session logout. Protect tokens in transit and do not hard-code secrets in the app. Mobile-specific authentication and push notification endpoints are deferred until native app development; they must not weaken web session security.

### Authorization

- Role guards.
- Ownership policies.
- Fine-grained admin permissions separated from ordinary roles, with city/region scope where appropriate and separation of duties for approvals.
- Verification-state checks on seller actions.
- Listing status transition rules.

### Security checklist

- DTO validation and input sanitization.
- Rate limits on auth, OTP, enquiries, reviews and contact reveal.
- CSRF protection where cookie-based auth requires it.
- CORS allowlist.
- Secure headers.
- File type and file size validation.
- Malware scanning for uploaded documents (consider a scanning worker).
- Private identity-document bucket.
- Private verification-document storage for identity, business and listing-authority evidence.
- Signed URL expiry.
- Encryption in transit and at rest; use managed key services and document key rotation/revocation procedures for sensitive evidence.
- Redact personal data, tokens, signed URLs and document contents from application logs, traces and analytics.
- SQL injection protection through ORM and parameterized queries.
- Secrets in environment/secret manager, never repository.
- Audit admin actions.
- Review privileged access periodically; revoke access promptly when roles change or staff leave.
- Backup and restore drills.
- Sentry/error alerting.
- Dependency and container vulnerability scanning.
- Secret scanning, static analysis and deploy-time image/configuration scanning in CI; run an independent security assessment before enterprise production.
- Privacy and consent policy, terms, listing policy and review policy.

---

## 17. Background jobs

Use pg-boss for PostgreSQL-backed background jobs. Keep Redis for cache and rate limiting; do not use Redis as the durable job store.

Jobs:

- Email verification
- Seller mobile OTP
- Password reset emails
- Duplicate candidate generation when listings are submitted or materially changed
- Verification expiry reminders and re-review queue notifications
- Seller enquiry notifications
- Listing expiry checks
- Expiry reminder notifications
- Seller availability reconfirmation reminders
- Saved-search alert delivery, respecting frequency and unsubscribe preferences
- Image resizing/optimization
- Document scanning
- Review/report notification
- Payment webhook retry processing
- Analytics aggregation
- Cleanup of expired OTPs and refresh tokens

Use retries with backoff and dead-letter handling. Jobs must be idempotent. Write domain changes and outbox records in the same PostgreSQL transaction, then dispatch outbox events to pg-boss with retryable, idempotent delivery and reconciliation for undispatched events. Monitor queue depth and oldest-job age, alert on dead letters, and support audited replay. Isolate latency-sensitive payment/verification work from bulk image and analytics queues. Do not put credentials, OTPs, identity documents or unnecessary personal data in job payloads.

---

## 18. Deployment

### Recommended initial production environment

Use Docker-based deployment for the pilot, but treat a single VPS or Compose host as a single point of failure, not an enterprise production topology. Avoid Kubernetes until operational needs justify it; managed container services or a VM group can provide replicas and autoscaling with less operational overhead.

**Pilot**

- Docker Compose or a small managed compute environment
- Managed PostgreSQL and Redis preferred; if self-hosting is temporarily necessary, document the availability and recovery limitations
- HTTPS reverse proxy, CDN/WAF and object storage

**Enterprise scale profile**

- Managed compute behind a load balancer, with at least two stateless web/API replicas across availability zones; scale workers separately by queue depth/age
- Managed PostgreSQL with high availability, point-in-time recovery and connection pooling; add read replicas for suitable read/analytics workloads
- Managed highly available Redis for cache and rate limits; PostgreSQL stores durable pg-boss job state
- Private networking for data services, CDN/WAF for public traffic, and object storage for media/documents
- Encrypted database backups replicated to a separate recovery location; use read replicas only for workloads that tolerate their documented replication lag
- Central logs, metrics, traces and alerting; infrastructure and environment configuration managed as code
- Choose region and recovery location based on latency, privacy/data-residency review and recovery requirements

Components:

- Caddy or Nginx reverse proxy with HTTPS
- Next.js container
- NestJS API container
- Worker container
- Managed PostgreSQL
- Managed Redis for cache and rate limits
- Cloudflare DNS/CDN/WAF
- Cloudflare R2 or equivalent object storage
- GitHub Actions CI/CD

### Target production topology

```mermaid
flowchart TD
    Internet[Internet]
    CF[Cloudflare DNS / CDN / WAF]
    LB[Load Balancer]
    Web[Next.js stateless replicas]
    API[NestJS stateless replicas]
    Worker[Independently scaled workers]
    DB[(Managed PostgreSQL HA primary + pg-boss)]
    Replica[(Read replica)]
    Redis[(Managed Redis HA)]
    R2[Object Storage]
    DR[Encrypted recovery location]
    Obs[Central logs metrics traces alerts]

    Internet --> CF --> LB
    LB --> Web
    LB --> API
    CF --> R2
    API -->|writes and consistent reads| DB
    DB --> Replica
    API -->|eligible reads| Replica
    API --> Redis
    API --> R2
    Worker <--> DB
    Worker --> R2
    DB --> DR
    R2 --> DR
    Web --> Obs
    API --> Obs
    Worker --> Obs
    DB --> Obs
    Redis --> Obs
```

### Deployment stages

**Development**

- Docker Compose
- Local PostgreSQL
- Local Redis
- Local MinIO (optional)
- Mailpit for email testing

**Staging**

- Separate database and storage
- Same Docker images as production
- Test migrations and payment webhook sandbox
- Synthetic or properly anonymized data only; never clone production identity/property documents into staging
- Restricted access

**Production**

- HTTPS
- Multi-zone application and managed database/Redis availability for the enterprise scale profile
- Database point-in-time recovery and encrypted, access-controlled backups
- Object storage backups/versioning
- Centralized monitoring, error tracking and alerting against service objectives
- CI/CD with rollback plan
- Secrets separated from application code

### Enterprise reliability, capacity and recovery objectives

Treat these as production acceptance targets, not a public SLA until measured and operationally supported:

| Objective    | Requirement                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Availability | 99.9% monthly availability for public search, listing detail and contact/enquiry APIs in the enterprise profile                                             |
| Latency      | Search API p95 ≤800 ms; other critical API p95 ≤500 ms under the agreed capacity test; public-page LCP ≤2.5 seconds at the 75th percentile on mobile        |
| Capacity     | Forecast 12-month traffic and inventory before launch; test with realistic data at 2× forecast peak traffic while meeting latency and error-rate objectives |
| Recovery     | Enterprise database RPO ≤15 minutes and RTO ≤4 hours, proven through scheduled restore/failover exercises                                                   |
| Resilience   | A single web/API/worker instance or availability-zone failure must not lose committed data or take down all public read traffic                             |

Define service-level indicators, error budgets, alert thresholds, runbooks and an incident owner for these objectives. The pilot may use a lower-cost topology, but must state its actual recovery and availability limits and must not claim enterprise SLOs prematurely.
Measure availability using successful valid requests and independent synthetic checks; exclude expected client errors (4xx) from server-availability calculations.

### Observability and operations

- Emit structured logs, metrics and distributed traces with a request/correlation ID across web, API, database-facing operations and workers.
- Track API latency/error rate, database saturation/connections, cache hit rate, queue depth/oldest-job age, duplicate/verification backlog, storage failures and business conversion metrics.
- Redact personal data, credentials and document contents; set retention by data class and restrict production-log access.
- Alert on SLO burn, stuck/dead-letter jobs, backup failures, database failover and security events; maintain actionable runbooks and an incident/escalation process.
- Exercise database restore, application rollback and zone-failure procedures at least quarterly for enterprise production.

### CI/CD workflow

1. Pull request
2. Lint
3. Typecheck
4. Unit tests
5. Integration and API contract tests
6. Static/dependency/secret/image scans
7. Build immutable container artifacts
8. Deploy staging
9. Smoke tests and migration compatibility checks
10. Load/security tests for release candidates and high-impact changes
11. Manual approval for production
12. Rolling/canary deploy with automated health checks and rollback

Use expand/contract database migration strategy to avoid breaking deploys.

---

## 19. SEO and performance

Property discovery is search-engine dependent.

### SEO

- Server-render public listing pages.
- Unique title/meta description.
- Canonical URL.
- Sitemap for published listings.
- Listing structured data where appropriate and truthful.
- Locality landing pages.
- Dealer/provider profile pages.
- Breadcrumbs.
- Noindex draft, rejected, expired and private dashboard pages.
- Handle sold/rented listings thoughtfully (historical page, status, redirect policy).

### Performance

- Image optimization and responsive sizes.
- CDN caching for public, cacheable content; never share-cache contact details, account data or private dashboards.
- Search result pagination.
- Avoid N+1 queries.
- Cache locality/category master data.
- Cache popular searches with bounded TTLs and explicit invalidation when listing visibility, price or status changes.
- Keep PostgreSQL as the source of truth; route analytics and eligible read-heavy workloads to replicas only when replication lag is acceptable.
- PostgreSQL full-text search initially.
- Add trigram indexes for typo-tolerant locality/title search.
- Adopt a dedicated search engine only if measured query volume/complexity or failure to meet the search SLO after query/index tuning justifies it. Keep it a rebuildable projection of PostgreSQL; use outbox-driven updates and document reindex/reconciliation procedures.
- Before launch, set and test capacity against the enterprise objectives above, including search API p95 at or below 800 ms and public-page LCP at or below 2.5 seconds at the 75th percentile on mobile.
- Make search and listing pages usable on low-bandwidth mobile connections; load non-critical media progressively.

---

## 20. Suggested implementation roadmap

### Phase 0 — Foundation

- Record the founder-approved MVP baseline and coordinate the legal/privacy review before any real verification documents or public launch.
- Repo setup: pnpm + Turborepo.
- Next.js app, NestJS app, worker app.
- PostgreSQL, Prisma, pg-boss and Redis (cache/rate limits).
- CI, lint, typecheck, Docker.
- Shared validation and API client.
- Environment configuration.
- Logging and error monitoring.
- Stateless web/API/worker design, health/readiness probes and environment-specific configuration.
- Transactional outbox, mutation idempotency and backward-compatible migration conventions.

### Phase 1 — Authentication and profiles

- Registration/login.
- Email verification.
- Refresh-token/session handling.
- Capability enforcement and seller/provider onboarding on an existing customer account.
- Username slug.
- Profile management.
- English/Hindi/Punjabi language preference and localized core customer-facing strings.
- Admin seed/invitation.

### Phase 2 — Verification and admin

- Document upload to private storage.
- Seller phone and identity verification.
- Dealer/business credential review and applicable agent-registration check.
- Admin verification queue.
- Approval/rejection.
- Audit log.
- Precisely scoped identity and business labels.

### Phase 3 — Property listings

- Property types and master data.
- Listing draft CRUD.
- Category-specific details.
- Rental/PG pricing, cost disclosure and occupancy fields.
- Image upload/gallery.
- Locality and map coordinates.
- Listing-specific authority-to-advertise evidence and review.
- Listing moderation.
- Duplicate candidate detection, manual resolution and seller appeal.
- Publish/reject.
- Listing status lifecycle.
- Availability confirmation, pause/resume and expiry/renewal jobs.

### Phase 4 — Public discovery

- Homepage.
- Search and filters.
- Listing cards.
- Listing detail SEO pages.
- Dealer and owner public profile.
- Scoped seller/listing verification labels and review dates.
- Contact reveal form.
- Enquiries.
- Seller notifications.
- Search by landmark and common locality spellings; approximate map view (P1).
- Saved listings/search alerts (P1).
- Viewing requests with seller confirmation (P1).

### Phase 5 — Service providers

- Provider profile.
- Service categories.
- Service CRUD.
- Search by category/locality.
- Provider verification.
- Moderation.

### Phase 6 — Reviews and trust

- Reviews and ratings.
- Review moderation.
- Reports.
- Saved listings.
- User/listing abuse controls.

### Phase 7 — Launch hardening

- SEO.
- Analytics.
- Capacity forecast and load tests at 2× projected peak for the selected deployment profile.
- SLO dashboards, alerting, runbooks and incident ownership.
- Security review.
- Backup restore, database failover and application rollback tests; confirm RPO/RTO for the chosen profile.
- Verify enterprise multi-zone failover before claiming enterprise availability objectives.
- Admin dashboard.
- Terms/privacy policies and privacy request, consent withdrawal and grievance workflows.
- Confirm independent legal approval of verification documents, seller authorization, consent, retention and grievance policies before processing real documents or public launch; check applicable DPDP commencement dates.
- Production deployment.
- Seed Pathankot locality/category data.
- Onboard first dealers and property owners.

### Phase 8 — Monetization

- Payment integration.
- Featured listing products.
- Subscription plans.
- Payment webhook processing.
- Receipts/refunds.
- Seller analytics.
- Pricing experiments.

---

## 21. Suggested MVP priority

### P0 — Must launch

- Auth and role system
- Owner/dealer profiles
- Identity verification
- Seller mobile OTP verification before publishing
- Dealer/business credential and listing-authority review
- Property listing CRUD
- Listing moderation
- Duplicate detection, human review before publication and seller appeal
- Property search and detail pages
- Contact reveal + enquiry capture
- Admin
- Locality/category master data
- Email notifications
- Listing expiry
- Listing renewal
- Availability reconfirmation and paused/stale listing behavior
- Transparent rental and PG pricing, area basis and key cost fields
- Punjabi/English customer-facing core journeys
- Consent notice and privacy/grievance contact for enquiry and verification data
- Instrumentation for the founder-approved 90-day pilot targets and supporting metric definitions
- Operational SLOs, capacity/load test and recovery targets for the deployment profile; do not claim enterprise SLOs until validated
- SEO
- Responsive UX

### P1 — Strongly recommended

- Service provider directory
- Service-provider profiles and registration
- Reviews
- Saved properties
- WhatsApp contact links
- Reports/abuse
- Seller analytics
- Customer duplicate reports
- Saved searches and configurable alerts
- Approximate map-based discovery
- Seller-confirmed viewing requests
- Optional seller-provided RERA reference for applicable projects

### P2 — After traction

- Paid boosts
- Dealer subscriptions
- Lead credits
- Payment gateway
- Advanced map search
- Recommendations
- Multi-city support
- CRM features
- Locality price insights (only with a trustworthy, current local data source)
- Rental agreements, rent collection, tenant screening and property-management services (validate legal and operational requirements first)

---

## 22. Key architectural decisions (ADRs)

| Decision         | Choice                                                                | Reason                                                                                  |
| ---------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Architecture     | Modular monolith                                                      | Simple deployment, clear domain boundaries                                              |
| Monorepo         | Turborepo + pnpm                                                      | Shared tooling and packages                                                             |
| Frontend         | Next.js                                                               | SEO and server rendering                                                                |
| Backend          | NestJS                                                                | Modular structure, DI, guards, testing                                                  |
| Database         | PostgreSQL                                                            | Relational consistency, reporting                                                       |
| ORM              | Prisma                                                                | Type safety and migrations                                                              |
| Geo              | PostGIS                                                               | Radius/geo search when needed                                                           |
| Cache/rate limit | Redis                                                                 | Cache and rate limits                                                                   |
| Job queue        | PostgreSQL + pg-boss                                                  | Durable background jobs using the existing database                                     |
| Storage          | Object storage                                                        | Images/documents outside DB                                                             |
| Search           | PostgreSQL initially                                                  | Lower cost and operational simplicity                                                   |
| Payments         | Razorpay abstraction                                                  | Indian payment ecosystem                                                                |
| Deployment       | Docker                                                                | Portable, reproducible deploys                                                          |
| Initial scale    | Single active region, multi-zone enterprise profile, modular monolith | Scale replicas independently; add cross-region recovery before active-active complexity |

---

## 23. Risks and mitigations

| Risk                                  | Mitigation                                                                                                        |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Fake listings or impersonated sellers | Seller phone/identity review, dealer credential checks, listing-specific authority review, moderation and reports |
| False duplicate matches               | Multi-signal candidate scoring, human review, authorized co-listing outcome, appeals and quality metrics          |
| Stale inventory                       | Expiry, reminders, seller confirmation                                                                            |
| Dealer resistance                     | Free onboarding, lead analytics, local outreach                                                                   |
| Low customer traffic                  | SEO, local community, WhatsApp sharing, partnerships                                                              |
| Spam enquiries                        | Rate limits, CAPTCHA, OTP escalation                                                                              |
| Identity document exposure            | Private storage, signed URLs, strict access, retention policy                                                     |
| Poor search relevance                 | Curated locality master, PostgreSQL indexes, analytics                                                            |
| Traffic or inventory growth           | Stateless replicas, load testing, database pooling/read replicas and measured search-engine migration gates       |
| Zone/region outage                    | Multi-zone enterprise topology, point-in-time recovery, replicated backups and scheduled recovery exercises       |
| Unbounded analytics/event growth      | Time partitioning, retention limits, aggregation and storage/queue monitoring                                     |
| Payment disputes                      | Server-side verification, idempotent webhooks, clear terms                                                        |
| Single-person operations              | Admin tools, queue dashboard, documented workflows                                                                |
| Premature complexity                  | No microservices, no Kubernetes, no dedicated search engine initially                                             |

---

## 24. Recommended development order

Build the product in vertical slices rather than creating every module's CRUD in isolation:

1. Authentication → profile → role authorization.
2. Seller identity/business submission → admin review → scoped verification status.
3. Listing draft → listing-authority evidence → duplicate checks → moderation → published listing.
4. Public search → listing detail → contact reveal → enquiry.
5. Seller dashboard → enquiry management → sold/rented/expiry.
6. Service provider profile → categories → services → public discovery.
7. Reviews → reports → admin moderation.
8. SEO, analytics, security and production deployment.
9. Monetization/payment flows.

This order produces a usable end-to-end product early and makes it possible to test with real Pathankot dealers before building monetization.

---

## 25. Final recommendation

Build a **Pathankot-first property and services marketplace** using:

- Turborepo + pnpm
- Next.js + TypeScript
- NestJS + TypeScript
- PostgreSQL + Prisma + PostGIS
- PostgreSQL + pg-boss for durable background jobs; Redis for cache and rate limits
- Cloudflare R2 (or equivalent object storage)
- Resend
- Razorpay when monetization begins
- Docker + GitHub Actions with managed container/VM compute
- Managed PostgreSQL HA, managed Redis HA, CDN/WAF and monitored object storage for enterprise production
- A VPS is acceptable only for a cost-limited pilot with its availability and recovery limits documented

The biggest product differentiator should not initially be the number of features. It should be **trustworthy local inventory, verified sellers, accurate localities, fresh listings and high-quality enquiries**.

Launch free, manually onboard a small group of reputable Pathankot dealers and owners, collect feedback, and only introduce paid boosts after the platform consistently delivers leads.

---

## 26. Application development flow and completion tracker

Start with Step 0 and move through the phases in order. Each phase has a completion checkbox and a list of acceptance items. Check acceptance items as they are verified; check the phase only when every required item is complete. Nested **source implementation** checkboxes record code that has been written, not verified or release-ready functionality. Record the completion date and evidence (such as a PR, test report, decision or approval) next to the phase. Keep unchecked items visible as the work progresses. A legal, security, operations or founder approval remains its own gate and must not be inferred from completing another phase.

### Step 0 — Project kickoff and PRD confirmation

- [ ] **Step complete**
- [ ] Confirm this PRD is the working product baseline and identify the founder/product decision-maker.
- [ ] Confirm the initial pilot is the Pathankot P0 web MVP; P1 and post-MVP items remain out of launch scope unless explicitly approved.
- [ ] Agree the first release goals, success metrics, pilot timeline, owners and expected spend.
- [ ] Record open product decisions, risks and external dependencies; assign an owner and due date to each.
- [ ] Confirm the legal/privacy review required before processing real verification documents or launching publicly with personal data. Use synthetic data until approved.

### Step 1 — Development foundation

- [ ] **Step complete**
- [ ] Verify developers can install dependencies and run the web app, API and required local services using documented setup steps.
- [x] Establish environment configuration and secret handling; do not commit secrets. (2026-12-03: `.env.example`, `.gitignore`, and README setup guidance.)
- [ ] Establish database schema, migration and seed workflow; verify against a clean development database.
  - [x] Initial schema and migration implemented; the user confirmed the initial migration worked on another machine.
  - [x] The user confirmed the later admin MFA migration ran successfully on another machine.
  - [x] Source implementation: loopback-only local setup/reset commands and idempotent property-type plus synthetic locality seeds.
  - [ ] Verify trigger behavior and the complete clean-database workflow against local PostgreSQL.
- [ ] Establish pull-request CI for lint, typecheck, tests and build. (CI is deferred until the end of app development.)
- [ ] Implement shared request validation, API error conventions, health/readiness checks and privacy-safe structured logs.
  - [x] Source implementation: shared Zod contracts and request validation, typed API client, standard success envelopes, Problem Details API errors, server-generated request IDs, liveness/database readiness endpoints, and structured HTTP logging with sensitive header redaction. See [API client and response conventions](./API.md#typed-api-client).
  - [x] Verify API error and success envelopes with focused API and client contract tests (2026-12-04).
- [ ] Validate Swagger/OpenAPI documentation against the running API.
  - [x] Source implementation: interactive documentation and contract-derived schemas for implemented routes, including authentication and Problem Details responses.
  - [x] The user confirmed Swagger and the build pass on another machine.
  - [ ] Run the OpenAPI regression test and restrict documentation access before public deployment.
- [x] Source foundation: independent pg-boss worker runtime, retry/dead-letter queue, outbox dispatcher and transaction-scoped `appendOutboxEvent` helper; domain event handlers and operational queue monitoring/replay remain pending.
- [ ] Establish development and staging environments using synthetic or properly anonymized data.

### Step 2 — Accounts, profiles and access control

- [ ] **Step complete**
- [ ] Implement registration, login, email verification and secure session handling.
  - [x] Source implementation: email registration and verification, password login and reset, refresh-token rotation, logout, and protected access tokens.
  - [ ] Run build, API and integration tests; validate deployment-level session and rate-limit protections.
- [ ] Implement customer, owner, dealer, service-provider and admin capabilities with server-side authorization.
  - [x] Source implementation: authenticated seller/provider capability activation with profile and admin-role checks, plus audit records for new capability grants.
  - [x] Source implementation: admin grant introspection and database predicates for current MFA sessions, permissions, expiry and global/city scope.
  - [ ] Apply the predicates to every future privileged resource query and mutation, add the associated audit records, and verify authorization boundaries with PostgreSQL integration tests.
- [ ] Implement profile management and unique seller username slugs; allow eligible users to add a seller/provider capability without a second account.
  - [x] Source implementation: current and public profile reads, profile create/update, unique usernames and capability activation.
  - [ ] Verify the API and complete the associated user-facing workflows.
- [ ] Implement English/Hindi/Punjabi language preference and localized core customer-facing strings. (Hindi is already scaffolded in the web locale files; persist `HI` in the profile preference.)
  - [x] Source implementation: profile contracts and persistence support `EN`, `HI` and `PA` preferences.
  - [ ] Complete and verify localized core user-facing strings.
- [ ] Establish and verify a controlled admin invitation/bootstrap process.
  - [x] Source implementation: offline MFA provisioning helper and TOTP admin login with 15-minute non-refreshable sessions, replay protection, account attempt limits and revocation. See [Admin authentication and permissions](./API.md#admin-authentication-and-permissions).
  - [ ] Validate bootstrap and security boundaries on a working database; admin invitations and recovery codes remain pending. The user confirmed the MFA migration, build and existing tests passed on another machine.

### Step 3 — Verification and administration

- [ ] **Step complete**
- [ ] Implement private document upload and access controls; verify documents are not publicly accessible or available to unauthorized accounts.
  - [x] Source foundation: disabled-by-default synthetic draft upload, private S3 configuration checks, scoped reviewer URL issuance and audit records. See [Verification documents](./API.md#verification-documents).
  - [x] Source foundation: synthetic draft document replacement retains prior versions and restricts reviewer access to the current version.
  - [ ] Validate migration, build, API and PostgreSQL tests and a private bucket with synthetic data. Malware scanning, actual-download audit, reconciliation, retention, privacy review and production enablement remain pending.
- [ ] Implement seller phone and identity verification, excluding Aadhaar as specified in this PRD.
  - [x] Source implementation: authenticated first-time WhatsApp phone OTP request and verification, consent recording, bounded attempts and shared database request limits. See [Phone verification](./API.md#phone-verification).
  - [ ] Apply and test the OTP migration, run PostgreSQL integration tests, validate Meta delivery and consent with an authorized test account, and decide a fallback channel. Identity evidence review is still pending.
  - [x] Source implementation: authenticated, paginated `GET /api/v1/verifications/me` returns only the current user's stored verification history and excludes document data.
  - [x] Source foundation: synthetic submission requires a verified phone, matching current evidence and a catalog-validated profile location; it snapshots the location and audits the pending transition.
  - [ ] Verify the history and submission endpoints, complete consent and identity evidence review, and validate phone verification.
- [ ] Implement dealer/business credential review separately from listing-authority review.
- [ ] Implement the admin review queue with approve/reject outcomes, reasons, timestamps and audit history.
  - [x] Source implementation: MFA-protected, city-scoped queue, start-review and rejection with transactional audit records; verification location is a fixed submission snapshot.
  - [ ] Validate the new migration and review workflows with PostgreSQL integration tests. Approval remains disabled until evidence review, phone verification and legal/privacy prerequisites are complete.
- [ ] Display only precisely scoped verification labels; do not imply identity or listing checks prove ownership or title.
- [ ] Do not enable real-document collection until the legal/privacy review in Step 0 is approved.

### Step 4 — Property listings and moderation

- [ ] **Step complete**
- [ ] Implement locality/property-type master data and validated drafts for P0 property categories and purposes.
  - [x] Source foundation: paginated active catalog reads and private owner/dealer draft create, read and edit with server-side ownership, canonical locations and transactional audit.
  - [x] Source implementation: MFA-protected admin catalog list/create/update with global property-type or city-scoped locality configuration permissions and transactional write audits. See [Admin catalog](./API.md#admin-catalog).
  - [ ] Validate admin catalog build, API and PostgreSQL scope/conflict tests on a configured machine.
  - [ ] Validate build and PostgreSQL/API tests; configure managed catalog data, category-specific completeness, moderation and publication. See [Listing catalogs and drafts](./API.md#listing-catalogs-and-drafts).
- [ ] Implement category-specific details, including rental/PG pricing, cost disclosure and occupancy fields.
  - [x] Source foundation: private draft details read and partial update for rental costs, PG basis/sharing/meals and typed property attributes; audit and owner/draft checks use the existing transaction.
  - [ ] Run API and PostgreSQL tests; implement category/purpose completeness, mandatory PG charges and policy-reviewed preferences before publication. See [Listing catalogs and drafts](./API.md#listing-catalogs-and-drafts).
- [ ] Implement listing image upload and gallery handling; keep non-public evidence private.
- [ ] Implement listing-authority review, moderation, duplicate-candidate review and seller appeals.
  - [x] Source implementation: verified sellers can submit complete drafts; MFA-protected, city-scoped moderators can view the queue and review details, start review, approve or reject with transactional audit. Submission and approval recheck phone, identity, approved authority and photo requirements. See [Listing submission, moderation and discovery](./API.md#listing-submission-moderation-and-discovery).
  - [ ] Implement listing-authority evidence submission/review, image upload/review access, duplicate-candidate review and seller appeals.
  - [x] Source implementation: synthetic-only owner/dealer submissions attach one type-matched document to an owned draft; MFA-protected city-scoped moderators can inspect metadata, request a 60-second private URL, start review, approve or reject with an audited reason. See [Listing authority evidence](./API.md#listing-authority-evidence).
  - [ ] Approve privacy/legal notices and retention policy before real evidence collection; add consent versioning, owner confirmation where applicable, scanning, document replacement/renewal, expiry/revocation, duplicate-candidate review and seller appeals.
- [ ] Implement listing status transitions, soft deletion, expiry/renewal and seller availability confirmation.
  - [x] Source implementation: authenticated seller-owned draft soft deletion with transactional audit; deleted drafts are excluded from draft reads and edits. See [Listing drafts](./API.md#listing-catalogs-and-drafts).
  - [x] Source implementation: draft submission transitions to `PENDING_REVIEW`; moderation transitions through `UNDER_REVIEW` to `PUBLISHED` or `REJECTED`; published listing reads exclude deleted, expired and inactive-seller listings. See [Listing submission, moderation and discovery](./API.md#listing-submission-moderation-and-discovery).
  - [ ] Validate draft deletion build, API and PostgreSQL tests; implement deletion and lifecycle actions for non-draft listings.
- [ ] Verify only eligible, approved listings can be published and that listing changes follow moderation rules.
  - [x] Source implementation: submission and approval enforce current phone, identity, listing-authority and photo gates in transactional server-side checks.
  - [ ] Validate the gates and moderation transitions with PostgreSQL/API tests; implement change resubmission and re-moderation rules.

### Step 5 — Public discovery and enquiries

- [ ] **Step complete**
- [ ] Implement responsive Pathankot homepage, public search, P0 filters, listing cards and detail pages.
  - [x] Source implementation: public API search and slug detail endpoints return currently published listings with purpose, property type, location, price, area and bedroom filters; private address and seller contact fields are omitted. See [Listing submission, moderation and discovery](./API.md#listing-submission-moderation-and-discovery).
  - [ ] Implement the customer-facing homepage, search UI, complete P0 filters, image delivery and listing detail pages.
- [ ] Implement SEO metadata and human-readable listing/locality URLs without exposing private data.
- [ ] Implement contact reveal with the required enquiry form, validation, abuse controls and rate limits.
- [ ] Implement enquiry persistence, seller notifications and a seller view for managing enquiries.
- [ ] Implement seller actions to pause, close as sold/rented or renew; do not show expired/unavailable listings as active.
- [ ] Test customer search-to-enquiry and seller notification-to-enquiry-management journeys end to end.

### Step 6 — Launch-critical trust and operations

- [ ] **Step complete**
- [ ] Implement admin reporting/moderation workflows and audit coverage for sensitive administrative actions.
  - [x] Source foundation: admin dashboard API returns permission- and city-scoped verification queue and listing status counts, with transactional view audit. See [Dashboard and user support](./API.md#dashboard-and-user-support).
  - [x] Source foundation: global user-support list and audited suspend/reactivate endpoints, with session-version invalidation. See [Dashboard and user support](./API.md#dashboard-and-user-support).
  - [ ] Apply the session-version migration, deploy compatible authentication code to all API instances, and validate user-management and session concurrency on PostgreSQL.
  - [ ] Validate dashboard build, API and PostgreSQL scope/revocation tests; implement the remaining operational and marketplace metrics.
- [ ] Implement required privacy request, consent withdrawal and grievance workflows.
- [ ] Seed and validate Pathankot locality/category data; use only authorized, consented listing inventory.
- [ ] Onboard pilot owners/dealers and verify they can complete listing and enquiry workflows.
- [ ] Confirm P1 service-provider features, reviews, saved listings/search alerts and viewing requests are not silently treated as MVP launch blockers.

### Step 7 — Release readiness

- [ ] **Step complete**
- [ ] Complete unit, integration, API contract and end-to-end testing for critical P0 flows and authorization boundaries.
- [ ] Complete security, dependency, secret and container checks; resolve or document approved exceptions to release-blocking findings.
- [ ] Run realistic capacity/performance tests for the selected pilot profile and record results and known limits.
- [ ] Verify monitoring, alerting, incident ownership and operational runbooks.
- [ ] Test database backup restoration and application rollback; document actual recovery limits.
- [ ] Complete staging smoke tests, migration compatibility checks and production configuration review.
- [ ] Record required founder, legal, security and operations approvals and approvers.

### Step 8 — Pilot launch and review

- [ ] **Step complete**
- [ ] Deploy the approved release and verify health checks, critical user journeys, alerts and rollback readiness.
- [ ] Verify no synthetic test accounts/documents are presented as real users or listings.
- [ ] Open the Pathankot pilot and monitor inventory quality, valid enquiries, moderation workload and incidents.
- [ ] Review agreed success metrics on the scheduled dates; record findings and approve follow-up scope.

### Step 9 — Approved post-MVP work

- [ ] **Step complete**
- [ ] Prioritize P1 service-provider discovery, reviews, saved listings/search alerts and viewing requests based on pilot findings.
- [ ] Validate local demand, costs and operational support before enabling paid promotions or subscriptions.
- [ ] Implement payments, webhook idempotency, receipts/refunds and seller analytics only after founder approval.
- [ ] Reassess capacity, recovery and enterprise reliability objectives using measured production traffic before making enterprise availability claims.
