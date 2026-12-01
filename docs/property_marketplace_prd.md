# Pathankot Property Marketplace — PRD & Solution Architecture

**Version:** 1.0  
**Status:** MVP planning  
**Launch geography:** Pathankot, Punjab, India  
**Architecture:** Modular monolith / Turborepo  
**Product:** Property marketplace + local property service directory

---

## 1. Product vision

Create a trusted, hyperlocal marketplace that helps people in Pathankot discover properties for sale, rent, lease and PG accommodation, connect with verified owners/dealers, and find local property-related service professionals.

The platform should be designed for Pathankot first, while supporting expansion to other cities and districts without architectural redesign.

### Product objectives

1. Build useful local property inventory.
2. Make discovery fast and mobile-friendly.
3. Improve trust through seller identity verification, moderation and reporting.
4. Generate measurable leads for property owners and dealers.
5. Give service professionals a discoverable local profile.
6. Establish monetization only after local traction.

### MVP success metrics

- Published, active listings
- Listings with complete photos and location
- Monthly active search users
- Listing detail views
- Contact reveals / enquiries
- Enquiry-to-contact conversion
- Verified owner/dealer/provider profiles
- Listing freshness and expired listing rate
- Report rate and moderation turnaround
- Returning users
- Revenue from promotions (once monetization is enabled)

---

## 2. MVP scope

### Included

- Public property search and browse
- Property detail pages
- Buy, rent, lease and PG use cases
- Categories: plot/land, house, apartment/flat, shop, office, PG and other
- Owner, dealer and service-provider registration
- Email verification
- Optional WhatsApp/mobile verification (phase after initial email flow)
- Identity document submission (Aadhaar excluded)
- Admin verification workflow
- Verified badges
- Seller profile pages with unique username slug
- Listing create/edit/archive/delete (soft delete)
- Listing review and moderation
- Contact reveal gated by a short enquiry form
- Enquiry tracking and seller notifications
- Listing expiry and seller close-as-sold/rented controls
- Service-provider profiles and service offerings
- Reviews/ratings with moderation
- Admin dashboard and audit logs
- SEO-friendly URLs and metadata
- Basic analytics
- Responsive mobile-first design

### Excluded from initial MVP

- Native mobile apps
- In-app chat
- Property title/legal verification
- Online booking or deposits for properties
- Automated brokerage/commission collection
- Advanced CRM
- AI property recommendations
- Complex bidding/auction
- Multi-city operational tooling (architecture supports it, launch UI focuses Pathankot)
- Automated identity verification vendor integration

---

## 3. Personas and roles

Each account has exactly one role. Do not allow a user to share multiple roles.

| Role | Main capabilities |
|---|---|
| CUSTOMER | Search, view listings, submit enquiries, save listings, submit reviews if eligible |
| OWNER | Own profile, submit identity documents, create/manage their own property listings |
| DEALER | Dealer profile, verification, manage listings, view lead/analytics |
| SERVICE_PROVIDER | Verification, manage services and service profile |
| ADMIN | Manage users, verification, listings, reviews, reports, plans, payments, master data and audit |

### Role constraints

- `role` is a single enum on the user.
- Role changes require an admin-controlled migration/workflow; do not expose role editing in ordinary profile settings.
- Admin access is invitation/seed-only.
- Ownership checks must be enforced server-side on every mutation.
- A dealer can manage only their own listings.
- An owner can manage only their own listings.
- A provider can manage only their own services.
- CUSTOMER accounts cannot create seller listings unless their role is changed through an explicit admin process.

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

### 4.2 Owner onboarding

1. Register with email and password or passwordless email.
2. Verify email.
3. Select username and fill profile.
4. Upload permitted identity document (not Aadhaar).
5. Verification status becomes `PENDING`.
6. Admin reviews the document.
7. Admin approves or rejects with a reason.
8. On approval, show identity-verified badge.
9. Owner creates listing draft.
10. Upload images, location and property details.
11. Submit for listing moderation.
12. Listing becomes published on approval.
13. Owner edits, renews, marks sold/rented, expires or archives listing.

### 4.3 Dealer onboarding

Same verification flow as Owner, with dealer-specific profile information:
- Business/dealer display name
- Optional office address
- About/bio
- Areas served
- Logo/profile image
- Contact preferences
- Username slug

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
- Approve/reject with audit trail and reason.
- Review listings.
- Reject misleading, duplicate or spam content.
- Suspend users.
- Resolve reports.
- Moderate reviews.
- Manage locality/category master data.
- Review enquiries and marketplace analytics.
- Manage paid promotions and payments after monetization is launched.

---

## 5. Verification and trust

### Identity verification statuses

`NOT_SUBMITTED → PENDING → UNDER_REVIEW → VERIFIED | REJECTED`

Optional `EXPIRED` if the platform later requires document renewal.

### Verification requirements

- Aadhaar must not be accepted as the identity document.
- Accept only configured document types, such as PAN, voter ID, driving licence or passport, subject to policy/legal review.
- Store documents in private object storage, not public URLs.
- Only authorized admin roles can access verification files.
- Use short-lived signed URLs for document review.
- Keep access and moderation audit logs.
- Document replacement should preserve history or create a new submission.
- Rejection must include a clear reason.
- The badge should say **Identity Verified**, not **Property Verified**.
- Identity verification does not prove ownership, title or legality of a property.
- Define retention and deletion policy for identity documents and consult Indian privacy/legal requirements before launch.

---

## 6. Listing lifecycle

### Listing statuses

`DRAFT, PENDING_REVIEW, PUBLISHED, REJECTED, SOLD, RENTED, LEASED, EXPIRED, ARCHIVED`

Suggested transitions:

- Draft → Pending review
- Pending review → Published / Rejected
- Rejected → Draft (edit and resubmit)
- Published → Sold / Rented / Leased / Expired / Archived
- Expired → Draft (renew)
- Published → Pending review when material changes require moderation

### Listing moderation

For the MVP, listings should require admin approval before publication. Consider faster/automatic publishing for trusted users later.

Moderation checks:
- Spam/scams
- Duplicate listings
- Misleading prices
- Wrong location
- Inappropriate images
- Missing critical information
- Prohibited content
- Contact details in descriptions (if contact reveal is intended to be gated)

### Expiry

- Default listing lifetime: configurable (e.g. 60–90 days).
- Send reminders before expiry.
- Expire automatically using a background job.
- Seller must renew or confirm availability.
- SOLD/RENTED listings should not appear in active search.
- Keep historical listing state for analytics and audit.

---

## 7. Search and listing data

### Property purposes

`SALE, RENT, LEASE, PG`

### Property categories

`PLOT_LAND, HOUSE, APARTMENT, SHOP, OFFICE, PG, OTHER`

Use master-data tables for category labels and configurable attributes.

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
- Identity-verified seller
- Newest / price ascending / price descending
- Map/location bounds (later)

### Location master

Use `cities` and `localities` tables, not free-text locality fields for canonical search. Keep an optional display address separately.

Seed and validate Pathankot localities with local knowledge. Support nearby villages/towns and district expansion later.

### Units

Support locally relevant area units: square feet, square yards, square metres, marla, kanal and acres. Store normalized area value/unit and consider a normalized square-metre value for comparisons.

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
- Source (listing, search, campaign)
- Contact revealed timestamp
- Created timestamp

Anti-abuse:
- Rate limit by IP and phone.
- CAPTCHA after suspicious activity.
- Duplicate enquiry suppression window.
- Optional phone OTP for higher-risk activity.
- Never expose seller phone numbers through APIs before the contact reveal is authorized.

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

Do not charge during the initial inventory-building period. Launch with free listings and focus on trust, local supply and qualified leads.

### Revenue streams

1. Featured/boosted listings
2. Dealer subscription plans
3. Service-provider premium profiles
4. Lead/contact credits (only after lead quality is proven)
5. Local advertising (builders, home-loan agents, interiors, construction suppliers)
6. Sponsored locality/category placements

### Hypothesis pricing to validate locally

| Product | Initial test price |
|---|---:|
| Basic listing | Free |
| Featured listing – 7 days | ₹199–₹399 |
| Featured listing – 30 days | ₹499–₹999 |
| Dealer Basic | ₹499/month |
| Dealer Pro | ₹999/month |
| Dealer Premium | ₹1,999/month |
| Service provider featured profile | ₹199–₹499/month |
| Qualified lead credit | Experiment ₹25–₹100 |

These are test prices, not market research conclusions. Interview 10–20 local dealers and providers before introducing them.

### Dealer plan ideas

| Feature | Free | Basic | Pro |
|---|---|---|---|
| Listing quota | Limited | Higher | Highest |
| Profile | Standard | Standard | Premium |
| Verified badge | Earned through verification | Same | Same |
| Analytics | Basic | More | Advanced |
| Featured credits | None | Small allowance | Larger allowance |
| Lead tracking | Basic | Yes | Yes |

Identity verification should not be pay-to-verify.

---

## 11. Payment gateway

Recommended initial integration: **Razorpay**, subject to merchant onboarding and current terms. Evaluate Cashfree and PhonePe PG as alternatives.

MVP payment methods:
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

**Modular monolith**: one API deployment and one database, with separate domain modules and background workers. This avoids microservice overhead while retaining boundaries that can be extracted later.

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

    Modules --> DB[(PostgreSQL + PostGIS)]
    API --> Redis[(Redis)]
    Redis --> Worker[BullMQ Worker]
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
- `reviews`
- `services`
- `search`
- `payments`
- `subscriptions`
- `promotions`
- `notifications`
- `reports`
- `admin`
- `analytics`
- `audit`

Modules own their business logic and repositories. Avoid direct cross-module database access where possible; expose service methods or internal domain events.

### API conventions

- REST API under `/api/v1`
- Swagger/OpenAPI
- DTO validation
- Consistent error format
- Pagination (cursor pagination for high-volume feeds; page pagination initially acceptable)
- Rate limiting
- API request correlation ID
- Authentication guard and role guard
- Ownership policies
- Idempotency keys for payment-related operations

---

## 13. Database design

Use PostgreSQL with Prisma. Use UUID primary keys. Add created/updated timestamps consistently. Use soft-delete for user-generated marketplace content where recovery/audit is needed.

### Core tables

#### `users`

- `id UUID PK`
- `email VARCHAR UNIQUE NULL`
- `phone VARCHAR UNIQUE NULL`
- `password_hash VARCHAR NULL`
- `role ENUM(CUSTOMER, OWNER, DEALER, SERVICE_PROVIDER, ADMIN)`
- `status ENUM(ACTIVE, SUSPENDED, DELETED, PENDING)`
- `email_verified_at TIMESTAMPTZ NULL`
- `phone_verified_at TIMESTAMPTZ NULL`
- `created_at`
- `updated_at`

Enforce one role per account. Require at least one verified sign-in method before activation.

#### `user_profiles`

- `user_id UUID PK/FK users`
- `username VARCHAR UNIQUE`
- `full_name VARCHAR`
- `profile_image_key VARCHAR NULL`
- `bio TEXT NULL`
- `address TEXT NULL`
- `city_id UUID FK`
- `locality_id UUID FK NULL`
- `latitude DECIMAL NULL`
- `longitude DECIMAL NULL`
- `created_at`
- `updated_at`

#### `user_verifications`

- `id UUID PK`
- `user_id UUID FK`
- `verification_type ENUM(IDENTITY)`
- `status ENUM(NOT_SUBMITTED, PENDING, UNDER_REVIEW, VERIFIED, REJECTED, EXPIRED)`
- `submitted_at`
- `reviewed_at NULL`
- `reviewed_by UUID FK users NULL`
- `rejection_reason TEXT NULL`
- `expires_at NULL`
- `created_at`
- `updated_at`

#### `verification_documents`

- `id UUID PK`
- `verification_id UUID FK`
- `document_type ENUM(configured allowed types)`
- `storage_key VARCHAR`
- `original_filename VARCHAR`
- `mime_type VARCHAR`
- `file_size BIGINT`
- `document_number_encrypted VARCHAR NULL`
- `uploaded_at`

Documents are private. Use signed, short-lived access URLs and strict admin authorization. Do not accept Aadhaar.

#### `cities`

- `id UUID PK`
- `name VARCHAR`
- `district VARCHAR`
- `state VARCHAR`
- `country_code CHAR(2)`
- `slug VARCHAR UNIQUE`
- `is_active BOOLEAN`

#### `localities`

- `id UUID PK`
- `city_id UUID FK`
- `name VARCHAR`
- `slug VARCHAR`
- `postal_code VARCHAR NULL`
- `latitude DECIMAL NULL`
- `longitude DECIMAL NULL`
- `is_active BOOLEAN`
- Unique `(city_id, slug)`

#### `property_types`

- `id UUID PK`
- `name VARCHAR`
- `slug VARCHAR UNIQUE`
- `purpose_support JSONB` or a relation to allowed purposes
- `attributes_schema JSONB`
- `sort_order INT`
- `is_active BOOLEAN`

#### `listings`

- `id UUID PK`
- `owner_user_id UUID FK users`
- `title VARCHAR`
- `slug VARCHAR`
- `description TEXT`
- `purpose ENUM(SALE, RENT, LEASE, PG)`
- `property_type_id UUID FK`
- `city_id UUID FK`
- `locality_id UUID FK NULL`
- `address TEXT NULL`
- `location GEOGRAPHY(POINT,4326) NULL` (PostGIS)
- `price BIGINT` (store paise for payments; property price policy may use rupee integer—document units consistently)
- `price_type ENUM(FIXED, MONTHLY, YEARLY, PER_UNIT, NEGOTIABLE)`
- `negotiable BOOLEAN`
- `area_value DECIMAL`
- `area_unit ENUM(SQFT, SQYD, SQM, MARLA, KANAL, ACRE)`
- `area_sqm_normalized DECIMAL NULL`
- `bedrooms INT NULL`
- `bathrooms INT NULL`
- `furnishing ENUM(UNFURNISHED, SEMI_FURNISHED, FURNISHED, NOT_APPLICABLE) NULL`
- `status ENUM(DRAFT, PENDING_REVIEW, PUBLISHED, REJECTED, SOLD, RENTED, LEASED, EXPIRED, ARCHIVED)`
- `published_at TIMESTAMPTZ NULL`
- `expires_at TIMESTAMPTZ NULL`
- `sold_at TIMESTAMPTZ NULL`
- `created_at`
- `updated_at`
- `deleted_at NULL`

Indexes should be driven by real filter combinations. Start with indexes on status, purpose, type, city/locality, price and created time; use composite indexes for common search patterns.

#### `property_details`

- `listing_id UUID PK/FK listings`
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

#### `listing_images`

- `id UUID PK`
- `listing_id UUID FK`
- `storage_key VARCHAR`
- `sort_order INT`
- `is_cover BOOLEAN`
- `width INT NULL`
- `height INT NULL`
- `created_at`

Store media in object storage, not PostgreSQL. Generate resized variants and optimize uploads.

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
- `contact_revealed_at TIMESTAMPTZ NULL`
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

#### `saved_listings`

- `user_id UUID FK`
- `listing_id UUID FK`
- `created_at`
- Unique `(user_id, listing_id)`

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
- `reason ENUM(configurable)`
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
│   └── worker/                   # BullMQ workers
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
- `POST /auth/otp/request` (later)
- `POST /auth/otp/verify` (later)

### Profiles
- `GET /profiles/:username`
- `PATCH /profiles/me`
- `GET /profiles/me`

### Verification
- `POST /verifications`
- `POST /verifications/documents`
- `GET /verifications/me`
- `GET /admin/verifications`
- `POST /admin/verifications/:id/approve`
- `POST /admin/verifications/:id/reject`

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
- `POST /listings/:id/contact-reveal`

### Enquiries
- `POST /enquiries`
- `GET /seller/enquiries`
- `GET /seller/enquiries/:id`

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
- `GET /admin/reports`
- `POST /admin/reports/:id/resolve`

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
- Optional WhatsApp OTP for mobile verification.

Do not store access tokens in localStorage if a secure cookie-based architecture can be used.

### Authorization

- Role guards.
- Ownership policies.
- Admin permissions separated from ordinary roles.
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
- Signed URL expiry.
- SQL injection protection through ORM and parameterized queries.
- Secrets in environment/secret manager, never repository.
- Audit admin actions.
- Backup and restore drills.
- Sentry/error alerting.
- Dependency and container vulnerability scanning.
- Privacy and consent policy, terms, listing policy and review policy.

---

## 17. Background jobs

Use Redis + BullMQ.

Jobs:
- Email verification
- Password reset emails
- Seller enquiry notifications
- Listing expiry checks
- Expiry reminder notifications
- Image resizing/optimization
- Document scanning
- Review/report notification
- Payment webhook retry processing
- Analytics aggregation
- Cleanup of expired OTPs and refresh tokens

Use retries with backoff and dead-letter handling. Jobs must be idempotent.

---

## 18. Deployment

### Recommended initial production environment

A simple Docker-based deployment on a reputable cloud VPS is sufficient for the MVP. Avoid Kubernetes until you have operational need.

Components:
- VPS/compute: DigitalOcean, AWS Lightsail, Hetzner (compare India latency, support and compliance)
- Docker Compose initially
- Caddy or Nginx reverse proxy with HTTPS
- Next.js container
- NestJS API container
- Worker container
- Managed PostgreSQL preferred
- Managed Redis preferred, or Redis container for early MVP with appropriate persistence/backups
- Cloudflare DNS/CDN/WAF
- Cloudflare R2 or equivalent object storage
- GitHub Actions CI/CD

### Production topology

```mermaid
flowchart TD
    Internet[Internet]
    CF[Cloudflare DNS / CDN / WAF]
    Proxy[Reverse Proxy + HTTPS]
    Web[Next.js Container]
    API[NestJS Container]
    Worker[Worker Container]
    DB[(Managed PostgreSQL)]
    Redis[(Redis)]
    R2[Object Storage]

    Internet --> CF --> Proxy
    Proxy --> Web
    Proxy --> API
    API --> DB
    API --> Redis
    API --> R2
    Redis --> Worker
    Worker --> DB
    Worker --> R2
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
- Restricted access

**Production**
- HTTPS
- Managed DB backups
- Object storage backups/versioning
- Monitoring
- Error tracking
- CI/CD with rollback plan
- Secrets separated from application code

### CI/CD workflow

1. Pull request
2. Lint
3. Typecheck
4. Unit tests
5. Build
6. Integration tests
7. Container build
8. Deploy staging
9. Smoke tests
10. Manual approval for production
11. Deploy
12. Health checks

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
- CDN caching.
- Search result pagination.
- Avoid N+1 queries.
- Cache locality/category master data.
- Cache popular search pages carefully.
- PostgreSQL full-text search initially.
- Add trigram indexes for typo-tolerant locality/title search.
- Consider dedicated search engine only after search complexity/scale warrants it.

---

## 20. Suggested implementation roadmap

### Phase 0 — Foundation

- Confirm product requirements and local marketplace policies.
- Repo setup: pnpm + Turborepo.
- Next.js app, NestJS app, worker app.
- PostgreSQL, Prisma, Redis.
- CI, lint, typecheck, Docker.
- Shared validation and API client.
- Environment configuration.
- Logging and error monitoring.

### Phase 1 — Authentication and profiles

- Registration/login.
- Email verification.
- Refresh-token/session handling.
- Role enforcement.
- Username slug.
- Profile management.
- Admin seed/invitation.

### Phase 2 — Verification and admin

- Document upload to private storage.
- Verification workflow.
- Admin verification queue.
- Approval/rejection.
- Audit log.
- Verified badge.

### Phase 3 — Property listings

- Property types and master data.
- Listing draft CRUD.
- Category-specific details.
- Image upload/gallery.
- Locality and map coordinates.
- Listing moderation.
- Publish/reject.
- Listing status lifecycle.
- Expiry/renewal jobs.

### Phase 4 — Public discovery

- Homepage.
- Search and filters.
- Listing cards.
- Listing detail SEO pages.
- Dealer and owner public profile.
- Verified badge.
- Contact reveal form.
- Enquiries.
- Seller notifications.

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
- Performance tests.
- Security review.
- Backup restore test.
- Admin dashboard.
- Terms/privacy policies.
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
- Owner/dealer/provider profiles
- Identity verification
- Property listing CRUD
- Listing moderation
- Property search and detail pages
- Contact reveal + enquiry capture
- Admin
- Locality/category master data
- Email notifications
- Listing expiry
- SEO
- Responsive UX

### P1 — Strongly recommended

- Service provider directory
- Reviews
- Saved properties
- WhatsApp contact links
- Reports/abuse
- Seller analytics
- Listing renewal

### P2 — After traction

- Paid boosts
- Dealer subscriptions
- Lead credits
- Payment gateway
- WhatsApp OTP
- Advanced map search
- Recommendations
- Multi-city support
- CRM features

---

## 22. Key architectural decisions (ADRs)

| Decision | Choice | Reason |
|---|---|---|
| Architecture | Modular monolith | Simple deployment, clear domain boundaries |
| Monorepo | Turborepo + pnpm | Shared tooling and packages |
| Frontend | Next.js | SEO and server rendering |
| Backend | NestJS | Modular structure, DI, guards, testing |
| Database | PostgreSQL | Relational consistency, reporting |
| ORM | Prisma | Type safety and migrations |
| Geo | PostGIS | Radius/geo search when needed |
| Cache/queue | Redis + BullMQ | Jobs, rate limits, cache |
| Storage | Object storage | Images/documents outside DB |
| Search | PostgreSQL initially | Lower cost and operational simplicity |
| Payments | Razorpay abstraction | Indian payment ecosystem |
| Deployment | Docker | Portable, reproducible deploys |
| Initial scale | Single region / modular monolith | Avoid premature distributed systems |

---

## 23. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Fake listings | Verification, moderation, reports, duplicate checks |
| Stale inventory | Expiry, reminders, seller confirmation |
| Dealer resistance | Free onboarding, lead analytics, local outreach |
| Low customer traffic | SEO, local community, WhatsApp sharing, partnerships |
| Spam enquiries | Rate limits, CAPTCHA, OTP escalation |
| Identity document exposure | Private storage, signed URLs, strict access, retention policy |
| Poor search relevance | Curated locality master, PostgreSQL indexes, analytics |
| Payment disputes | Server-side verification, idempotent webhooks, clear terms |
| Single-person operations | Admin tools, queue dashboard, documented workflows |
| Premature complexity | No microservices, no Kubernetes, no dedicated search engine initially |

---

## 24. Recommended development order

Build the product in vertical slices rather than creating every module's CRUD in isolation:

1. Authentication → profile → role authorization.
2. Verification submission → admin review → verified badge.
3. Listing draft → image upload → moderation → published listing.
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
- Redis + BullMQ
- Cloudflare R2 (or equivalent object storage)
- Resend
- Razorpay when monetization begins
- Docker + GitHub Actions
- Cloudflare + reverse proxy + VPS/managed database

The biggest product differentiator should not initially be the number of features. It should be **trustworthy local inventory, verified sellers, accurate localities, fresh listings and high-quality enquiries**.

Launch free, manually onboard a small group of reputable Pathankot dealers and owners, collect feedback, and only introduce paid boosts after the platform consistently delivers leads.
