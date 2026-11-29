# Product Requirements Document (PRD)
## Pathankot Property Portal & Local Home Services Marketplace

**Repository:** https://github.com/amandeep90s/property-portal-app  
**Version:** 1.0 | **Status:** MVP planning | **Launch geography:** Pathankot, Punjab, India  
**Platform:** Responsive web application | **Stack:** pnpm/Turborepo, Next.js, NestJS, Prisma, PostgreSQL

---

## 1. Executive Summary

Property Portal is a hyperlocal marketplace for people in Pathankot to discover, advertise, enquire about, and manage residential and commercial properties, and to find local construction and home-service professionals. It aims to organize inventory and contacts currently fragmented across messaging groups, social media, dealer networks, and word of mouth.

**Value proposition:** Find property. Connect with local experts. Get work done.

Primary verticals:
- **Buy:** houses, flats, plots, shops, offices and commercial property.
- **Rent:** houses, flats, rooms/PG, shops, offices, warehouses and commercial spaces.
- **List:** owners, dealers and builders publish and manage listings.
- **Professionals:** contractors, architects, civil engineers, masons, carpenters, electricians, plumbers, painters, interior designers, shuttering workers and related trades.

Business model: hybrid—free basic listings, dealer/provider subscriptions, promoted listings, project promotions, local ads, and eventually qualified-lead products.

## 2. Product Goals

### Business goals
- Establish a useful and trusted property marketplace in Pathankot.
- Build sufficient fresh inventory for meaningful search.
- Onboard local owners, dealers, builders and professionals.
- Generate measurable enquiries and demonstrate value to listing providers.
- Validate recurring revenue without blocking basic marketplace participation.
- Expand only after local supply and operations are healthy.

### User goals
- Find properties by purpose, type, budget and locality.
- Compare listings and see essential information before contacting providers.
- Contact owners/dealers/builders easily.
- Advertise a property with a simple flow.
- Manage listings and enquiries from a dashboard.
- Discover professionals and compare services, areas, experience and portfolios.

### Pilot validation targets (not forecasts)
- 300–500 active sale/rent listings.
- 20 onboarded dealers.
- 50 usable professional profiles.
- 100 legitimate enquiries in the first 8–12 weeks after launch.
- Track freshness, enquiry conversion, response rate and moderation time. Revisit targets after interviews and pilot data.

## 3. Problem Statement

**Property seekers:** inventory is scattered; availability is unclear; listing details are inconsistent; users repeatedly contact providers to establish basic suitability.

**Owners/dealers:** limited digital reach, manually maintained inventory, need enquiries and credibility, and need to manage spam and stale leads.

**Builders:** local projects lack a structured discovery and lead channel.

**Customers needing services:** finding reliable tradespeople depends on referrals; skills, coverage, experience and work samples are hard to compare.

**Professionals:** many local workers lack a website or marketing channel and need discoverability, portfolios and leads.

## 4. Target Geography and Market

Launch in Pathankot city, with locality data maintained centrally. Add surrounding towns/villages through controlled admin-managed expansion. Localities should be structured (city, locality, optional sub-locality, postal code, optional coordinates, active status), not free-text only. Admins can add, edit, merge or deactivate entries.

## 5. User Roles and Account Model

- **Visitor/property seeker:** browse and search; can contact/enquire. Authentication may be required to save favorites or submit structured enquiries.
- **Registered customer:** profile, favorites, enquiries and listing creation.
- **Owner/landlord/seller:** publish own property, manage availability and enquiries.
- **Dealer/broker/agency:** manage multiple listings, business profile and lead inbox.
- **Builder/developer:** manage project profile and project listings (later phase).
- **Professional/provider:** services, service areas, portfolio and enquiries.
- **Admin/moderator:** user/listing/profile review, categories, localities, reports, promotions and operations.

A single user account can have multiple capabilities. Avoid separate accounts for buyer, owner, dealer and professional; use capability/profile records and permissions.

## 6. Scope

### MVP — Must Have
**Property marketplace:** homepage entry points (Buy, Rent, List, Professionals); search/results; filters; details pages; enquiry form; phone/WhatsApp actions subject to privacy settings; share; published/availability status; SEO-friendly URLs.

**Authentication/profile:** registration/sign-in; selected Google auth; secure session handling; profile basics; verification strategy; sign-out.

**Listings:** draft/create/edit; sale or rent; category-specific details; locality; multiple photos; submit for moderation; status dashboard; sold/rented/unavailable/archive; expiry policy.

**Enquiries:** listing enquiry, persisted data, recipient notification, owner dashboard and status management; abuse protection.

**Admin:** dashboard; pending moderation; approve/reject with reason; suspend/remove fraudulent content; user management; locality/category masters; reports.

**Professionals:** categories; provider profile and editing; services; service areas; portfolio; discovery/filtering; enquiry/contact; moderation.

### Should Have (MVP 1.1)
Favorites, recently viewed, listing report, dealer public profile, freshness confirmation, basic admin analytics, email notifications, WhatsApp click-to-contact, dealer inventory dashboard, basic SEO/sitemap, featured listing support with manual administration.

### Later
Subscriptions/self-service billing, payment gateway, paid lead credits, saved-search alerts, map search, comparison, builder projects, reviews, provider booking, messaging, automated WhatsApp, dealer CRM/analytics, document verification, rental agreements/partners, locality insights, multi-city and mobile apps if validated.

### Out of scope initially
Property transaction/escrow, legal title certification, guaranteed valuation, loan processing, service booking/payment, real-time chat, automated background checks, nationwide inventory and microservices.

## 7. Information Architecture

**Public navigation:** Home · Buy · Rent · Professionals · List Property · Login/Sign up

**Public routes:** `/properties/buy`, `/properties/rent`, `/properties/[slug]`, `/professionals`, `/professionals/[category]`, `/professionals/[slug]`, `/dealers/[slug]`.

**User area:** `/dashboard`, `/dashboard/profile`, `/dashboard/listings`, `/dashboard/listings/new`, `/dashboard/enquiries`, `/dashboard/favorites`, `/dashboard/professional-profile`.

**Admin:** `/admin`, `/admin/listings`, `/admin/users`, `/admin/professionals`, `/admin/reports`, `/admin/localities`, `/admin/categories`, `/admin/promotions`, `/admin/settings`.

## 8. Core User Journeys

### A. Buy search
1. Open home and choose Buy.
2. Select type/locality and optionally budget.
3. Browse results and refine filters/sort.
4. Open detail, review images, price, area, features, location and provider.
5. Call, WhatsApp or submit enquiry; optionally save.

### B. Rent search
Choose Rent, filter type/locality/rent and relevant needs; inspect deposit, furnishing, bedrooms, availability and lease details where available; contact provider.

### C. Owner listing
Sign in → choose List Property → sale/rent → type → details/location → photos/contact/privacy → preview → submit → moderation → approval/rejection notification → published listing → receive/manage enquiries → update status.

### D. Dealer inventory
Create dealer profile → verification request → add listings → manage pending/active/expired inventory → receive/manage leads → confirm freshness → later purchase subscription/promotion.

### E. Professional discovery
Browse category → filter service area → profile and portfolio → enquiry/contact → provider follow-up → future review after service.

### F. Moderation
Admin reviews queue, content/photos/contact/duplicates → approve, reject with reason or request correction → action audited → user notified; later respond to reports.

## 9. Functional Requirements

Priority: **P0** launch-critical; **P1** next; **P2** later.

### Authentication
| ID | Requirement | Priority |
|---|---|---|
| AUTH-01 | Supported sign-up/sign-in and secure session. | P0 |
| AUTH-02 | Sign-out. | P0 |
| AUTH-03 | API enforces authorization. | P0 |
| AUTH-04 | User can update profile. | P0 |
| AUTH-05 | Verification state stored/displayed accurately. | P0 |
| AUTH-06 | Account deactivation request. | P1 |
| AUTH-07 | Multiple user capabilities/profile types. | P1 |

### Property discovery
| ID | Requirement | Priority |
|---|---|---|
| SEARCH-01 | Separate sale/rent searches. | P0 |
| SEARCH-02 | Locality filter. | P0 |
| SEARCH-03 | Property category filter. | P0 |
| SEARCH-04 | Price/rent range. | P0 |
| SEARCH-05 | Area range/unit. | P1 |
| SEARCH-06 | Bedrooms/bathrooms where relevant. | P1 |
| SEARCH-07 | Owner/dealer/builder source filter. | P1 |
| SEARCH-08 | Verification/featured filters. | P1 |
| SEARCH-09 | Newest and price sorting. | P0 |
| SEARCH-10 | Pagination; preserve filters in URL. | P0 |
| SEARCH-11 | Default excludes unpublished, unavailable, suspended and expired records. | P0 |
| SEARCH-12 | Empty state and clear filters. | P0 |

### Listings
| ID | Requirement | Priority |
|---|---|---|
| LIST-01 | Create draft. | P0 |
| LIST-02 | Sale/rent intent. | P0 |
| LIST-03 | Category-specific attributes. | P0 |
| LIST-04 | Locality and optional coordinates. | P0 |
| LIST-05 | Multiple media upload. | P0 |
| LIST-06 | Preview. | P0 |
| LIST-07 | Submit for moderation. | P0 |
| LIST-08 | Owner edit. | P0 |
| LIST-09 | Mark sold/rented/unavailable. | P0 |
| LIST-10 | Admin approve/reject/suspend. | P0 |
| LIST-11 | Expiry/freshness policy. | P1 |
| LIST-12 | Report listing. | P0 |
| LIST-13 | Duplicate warning/detection. | P1 |
| LIST-14 | View tracking. | P1 |
| LIST-15 | Promotion support. | P1 |

**Common listing data:** id, slug, intent, type/subtype, title, description, price/rent, negotiable, price period, area value/unit, locality, optional address/coordinates, location privacy, furnishing, availability, source type (OWNER/DEALER/BUILDER/REPRESENTATIVE), owner/profile, listing status, moderation status, published/expiry/last-confirmed dates, media and timestamps.

**Type-specific data:** bedrooms, bathrooms, balconies, floors, parking, plot/built-up area, facing, age, furnishing, amenities, commercial frontage/access, rental deposit/maintenance/lease terms and other applicable attributes.

Area units: sq ft, sq yd, sq m, marla, kanal and regionally relevant units. Preserve entered unit/value and store normalized value for filtering.

### Enquiries/leads
| ID | Requirement | Priority |
|---|---|---|
| LEAD-01 | Submit enquiry on a listing. | P0 |
| LEAD-02 | Persist listing, sender, message and contact. | P0 |
| LEAD-03 | Route to owner/dealer. | P0 |
| LEAD-04 | Provider dashboard view. | P0 |
| LEAD-05 | Update enquiry status. | P1 |
| LEAD-06 | Notify recipient. | P0 |
| LEAD-07 | Rate limit and spam controls. | P0 |
| LEAD-08 | Admin abuse review. | P1 |

Suggested statuses: NEW, CONTACTED, IN_PROGRESS, CLOSED, SPAM.

### Favorites
| ID | Requirement | Priority |
|---|---|---|
| FAV-01 | Authenticated user save/unsave. | P1 |
| FAV-02 | Saved listings page. | P1 |
| FAV-03 | Clearly show removed/expired items. | P1 |

### Professionals
| ID | Requirement | Priority |
|---|---|---|
| PROF-01 | Admin-managed service categories. | P0 |
| PROF-02 | Provider create/edit profile. | P0 |
| PROF-03 | Name/business, description and contact preferences. | P0 |
| PROF-04 | Select services. | P0 |
| PROF-05 | Service-area selection. | P0 |
| PROF-06 | Portfolio uploads. | P0 |
| PROF-07 | Browse/search/filter directory. | P0 |
| PROF-08 | Enquiry/contact provider. | P0 |
| PROF-09 | Admin moderation. | P0 |
| PROF-10 | Accurate verification badges only. | P0 |
| PROF-11 | Reviews with moderation. | P2 |
| PROF-12 | Experience, availability and price filters. | P1 |

### Dealer/builder profiles
P1: business name, logo, about, contacts, office locality, public profile, portfolio listings, verification status, lead inbox and subscription/promotion status. Team accounts may be deferred.

### Admin/moderation
| ID | Requirement | Priority |
|---|---|---|
| ADM-01 | Dashboard metrics. | P0 |
| ADM-02 | Pending listing queue. | P0 |
| ADM-03 | Approve/reject with reason. | P0 |
| ADM-04 | Suspend/unpublish. | P0 |
| ADM-05 | User/provider management. | P0 |
| ADM-06 | Locality/category masters. | P0 |
| ADM-07 | Report review. | P0 |
| ADM-08 | Audit sensitive actions. | P0 |
| ADM-09 | Promotions management. | P1 |
| ADM-10 | Controlled export. | P2 |

### Notifications
MVP email: welcome; enquiry recipient notification and sender acknowledgement; listing submission/approval/rejection; provider profile decision. Later freshness/expiry reminders, SMS and WhatsApp. Domain modules should use a notification abstraction rather than vendor-specific code.

## 10. Verification and Trust

Badge types should distinguish **Contact Verified**, **Identity Verified**, **Business Verified**, **Property Details Reviewed**, and **Featured**. Featured means paid promotion, not verification. Each verification stores type, status (NOT_STARTED/PENDING/VERIFIED/REJECTED/EXPIRED), reviewer, date, expiry if applicable, restricted evidence reference, internal notes and audit history. Do not claim title, legal or physical verification without actually performing and documenting that process; never expose sensitive identity documents publicly.

## 11. Monetization

- **Free tier:** basic account, configurable basic listing limit, free professional profile, standard visibility.
- **Dealer plans (later):** Free/Starter/Growth/Premium, with configurable listing caps, enhanced profile, lead tools and analytics. Pricing to be validated locally.
- **Featured listings:** time-bound, clearly labeled promotion, admin override, start/end scheduling, impression/click/enquiry tracking.
- **Professional plans:** profile enhancement, portfolio capacity, category visibility and analytics.
- **Local ads:** materials, paints, tiles, hardware, furniture, loans, movers and suppliers.
- **Later lead credits:** only after lead quality and user willingness to pay are validated.

Payment safeguards: create payment records server-side; verify webhook signatures; idempotency; webhook-authoritative status; track failure/refund; separate entitlements from transactions. Payment integration is not required for initial MVP if promotion is manually sold.

## 12. Data Model Overview

**Identity:** User, UserProfile, capability/role relations, session/auth records, VerificationRequest.

**Marketplace:** PropertyListing, PropertyDetails/subtypes, PropertyMedia, Amenity, PropertyAmenity, Locality, PropertyFavorite, ListingReport.

**Leads:** Enquiry, EnquiryEvent/LeadActivity.

**Professionals:** ProfessionalProfile, ServiceCategory, ProfessionalService, ServiceArea, ProfessionalMedia, ProfessionalEnquiry, Review (later).

**Dealer/builder:** DealerProfile, BuilderProfile, Project, ProjectInventory (later).

**Monetization:** Plan, Subscription, Promotion, PromotionOrder, Payment, Invoice (later).

**Operations:** Notification, Report, AuditLog, AppSetting, AdminAction.

Principles: relational constraints and indexes; deliberate enums/statuses; soft deletion where useful; public/private data separation; media metadata in DB and files in object storage; locality master; separate moderation and listing status.

## 13. Lifecycle Workflows

**Listing:** `DRAFT → PENDING_REVIEW → PUBLISHED → SOLD | RENTED | UNAVAILABLE | EXPIRED | SUSPENDED | ARCHIVED`. Edits to sensitive fields may require review. Suspension overrides public visibility.

**Professional:** `DRAFT → PENDING_REVIEW → ACTIVE → SUSPENDED | ARCHIVED`.

**Enquiry:** `NEW → CONTACTED → IN_PROGRESS → CLOSED`; spam may be separate or terminal.

**Promotion:** `PENDING_PAYMENT → SCHEDULED → ACTIVE → COMPLETED/CANCELLED`; manual-admin path may be supported.

## 14. API and Module Design

Use a NestJS modular monolith; modules own their domain logic and data access.

Suggested modules: Auth, Users, Profiles, Verification, Localities, PropertyListings, PropertySearch, PropertyMedia, Favorites, Enquiries, Professionals, ServiceCategories, Reviews (later), Dealers, Builders (later), Promotions, Billing (later), Notifications, Mail, Moderation, Reports, Admin, Analytics, Health.

API conventions: `/api/v1`; REST resources; Zod/request validation; consistent errors; pagination metadata; API-side authorization; Swagger; rate limits on auth/enquiry/report/upload.

Example endpoints:
- Auth: `POST /auth/register`, `POST /auth/login` (if password auth), `GET /auth/google`, `GET /auth/google/callback`, `POST /auth/logout`, `GET /auth/me`.
- Properties: `GET /properties`, `GET /properties/:slug`, `POST /properties`, `PATCH /properties/:id`, `POST /properties/:id/submit`, `POST /properties/:id/status`, `DELETE /properties/:id` (archive/soft delete).
- Leads: `POST /properties/:id/enquiries`, `GET /me/enquiries`, `GET /me/listing-enquiries`, `PATCH /enquiries/:id/status`.
- Favorites: `GET /me/favorites`, `POST /properties/:id/favorite`, `DELETE /properties/:id/favorite`.
- Professionals: `GET /professionals`, `GET /professionals/:slug`, `POST/PATCH /professional-profile`, `POST /professionals/:id/enquiries`.
- Admin: pending queue, approve/reject/suspend listing, reports and report resolution endpoints.

These are logical examples, not a requirement to implement duplicate or overly granular routes.

## 15. Architecture and Repository Mapping

The repo currently documents:
- `apps/web`: Next.js App Router frontend.
- `apps/api`: NestJS API.
- `packages/db`: shared Prisma schema/generated client.
- `packages/oxlint-config`: shared lint config.
- `packages/prettier-config`: shared formatting.
- pnpm workspace + Turborepo.

README indicates Node.js 24+, pnpm 11, dev servers on ports 3000/3001, DB tasks through `packages/db`, and Zod validation via `ZodValidationPipe`.

**Recommended architecture:** Next.js for SEO/public pages, forms, dashboard/admin UI; NestJS for API/domain/auth/permissions/workflows; PostgreSQL; Prisma workspace package; S3-compatible storage for media; email provider behind notification service. Add Redis/worker only when asynchronous tasks require it.

Possible shared packages when justified:
- `packages/validation` shared Zod schemas.
- `packages/api-client` typed client.
- `packages/types` shared/generated types if needed.
- `packages/ui` shared components only when reuse is real.
- `packages/config` common config if not covered by current packages.

### Web requirements
Mobile-first; reusable property cards/filter panels/gallery/profile cards; URL-backed search filters; SEO rendering/metadata for public pages; accessible controls; explicit loading/error/empty/success states.

### API requirements
Domain modules; request validation; central errors; auth and resource ownership guards; structured logging; Swagger; migrations; health/readiness; throttling; presigned uploads.

## 16. Security and Privacy

- HTTPS and secure cookie/session settings.
- Strong password hashing if passwords are supported.
- OAuth state/CSRF protections.
- Server-side role/resource ownership enforcement; prevent IDOR.
- Validation and safe handling of user content.
- Rate limits for auth, enquiry, signup, reports and uploads.
- File type/size validation, image processing and metadata stripping where feasible.
- Signed storage URLs as appropriate.
- Secrets never committed; use environment/secrets management.
- Admin audit logs; restricted verification evidence.
- Spam, duplicate and abuse controls.
- Privacy by default: address precision and phone visibility are configurable; avoid unnecessary data collection; provide privacy policy, terms, retention and deletion process.

Marketplace disclaimer: platform is for discovery and lead generation. It does not guarantee title, legality, condition, price, seller authority or professional quality unless a clearly described specific verification is performed. Users should independently verify details.

## 17. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Performance | Optimize mobile loading; paginate; optimize images. |
| Reliability | Monitor services and DB; define realistic uptime target for pilot. |
| Scalability | Indexed queries and modular monolith; no premature microservices. |
| SEO | Unique listing metadata, canonical URLs, sitemap and crawl controls. |
| Accessibility | WCAG-informed forms, contrast, keyboard navigation and semantic structure. |
| Security | OWASP-aligned controls and protected secrets/data. |
| Maintainability | TypeScript, lint, format, validation, tests and documented modules. |
| Observability | Structured logs, error monitoring, request IDs and basic metrics. |
| Integrity | Constraints, transaction boundaries and validated state transitions. |
| Localization | Allow English/Punjabi/Hindi content; localization can be staged. |
| Responsive | Usable mobile, tablet and desktop. |
| Backup | Automated backups and a tested restore procedure. |

## 18. SEO and Growth

MVP: server-render public listing pages; unique title/description; clean slug; sitemap for published content; canonical/Open Graph metadata; accurate structured data if appropriate; no indexing of private dashboards; handle expired listings; locality pages only when useful and substantive.

Growth: shareable property cards/WhatsApp sharing, dealer/provider SEO profiles, locality landing pages, local guides, community onboarding and referrals.

## 19. Metrics

**Supply:** active listings; new listings/week; category/locality mix; owner/dealer share; freshness; stale/expired rate; active dealers/providers.

**Demand:** search sessions; zero-result searches; detail views; favorites; enquiry conversion; call/WhatsApp click events if privacy-appropriate; enquiries/listing; returning users.

**Operations:** response rate/time where captured; invalid/spam rate; moderation turnaround; report resolution; profile completion.

**Revenue:** paying subscribers, conversion, promotion purchases, promotion performance, revenue/provider, renewal/churn. Collect only necessary analytics data.

## 20. Admin Operating Process

**Review checklist:** meaningful content; plausible price/area; valid locality; relevant photos; source/contact information; duplicate/scam signals; correct source representation; policy compliance.

**Reports:** target, category, minimal reporter data, description/evidence, status, admin action, resolution reason and audit record.

**Freshness:** configurable confirmation reminders; unconfirmed listings may be marked stale or hidden; provide “Still available” action and track confirmation date.

## 21. Roadmap

### Phase 0 — Validation/data
Interview local dealers, owners, seekers and professionals; validate categories, area units/localities and enquiry behavior; define moderation and verification; seed master data; plan inventory acquisition.

### Phase 1 — Foundation
Workspace/config; DB and migrations; auth/profile; API validation/errors/Swagger/health; web shell/design system; CI checks. **Exit:** apps run, DB migrations work, auth and protected routes verified.

### Phase 2 — Property MVP
Listing schema/forms; uploads; draft/moderation; public pages; search/filter/sort/pagination; details; enquiries/notifications; owner dashboard; admin review. **Exit:** approved listing can be found and enquired about; owner can manage lead.

### Phase 3 — Marketplace quality
Favorites; dealer profiles/inventory; freshness; reports/anti-spam; SEO; admin metrics. **Exit:** inventory can be maintained and measured.

### Phase 4 — Professionals
Categories, provider profiles/services/areas/portfolio, search, enquiry, approval. **Exit:** customers discover and contact approved providers.

### Phase 5 — Monetization
Plans/entitlements, promotion orders, payment/webhooks, subscriptions and analytics. **Exit:** secure payments and entitlement activation.

### Phase 6 — Growth
Saved search alerts, maps, reviews, projects, WhatsApp notifications, analytics, nearby-city expansion and language support.

## 22. MVP Release Checklist

**Product:** scope approved; categories/localities seeded; moderation/onboarding documented; terms/privacy/disclaimer published.

**Web:** responsive home; buy/rent search; filters and URL state; details; listing wizard; dashboard; enquiries; professional directory; loading/error/empty states; accessibility pass; SEO metadata/sitemap.

**API:** auth/authorization; capability model; listing lifecycle; search; upload authorization; enquiry workflows; notifications; admin moderation; rate limits; validation/errors; Swagger; health; audit logs.

**Database:** reviewed migrations; indexes; constraints; seeds; backup/restore; environment separation.

**Operations:** production secrets; HTTPS; monitoring/logs; backups; rollback; moderation/support owner; initial legitimate inventory.

## 23. MVP Acceptance Criteria

1. Visitors can browse sale and rental listings without login.
2. Search supports locality, category and price filters.
3. User can draft and submit listing for review.
4. Admin can approve/reject with recorded reason.
5. Approved listing has public shareable URL.
6. Owner can edit and change availability/status.
7. Seeker enquiry is stored and routed.
8. Owner sees enquiry and receives notification.
9. User can create professional profile and submit for review.
10. Approved providers are discoverable by category/service area.
11. Customers can enquire to providers.
12. Unauthorized access to other users’ records is blocked.
13. Server validation and abuse controls exist.
14. Admin actions are audited.
15. Public pages are responsive and SEO-ready.
16. Logs, monitoring and database backup are in place.
17. Operations has a process to onboard inventory, review content and respond to reports.

## 24. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Low listing supply | Manually onboard; narrow launch geography; launch only with meaningful inventory. |
| Stale listings | Expiry, confirmation, reminders and outreach. |
| Fraud | Moderation, verification tiers, reports, audit and clear disclaimers. |
| Dealers unwilling to pay | Validate before building billing; sell measurable promotion first. |
| Poor leads | Validation, spam controls and lead feedback. |
| Scope creep | Defer chat, payments, bookings and complex analytics. |
| Privacy exposure | Minimize collection, private defaults and restricted access. |
| Thin SEO pages | Index only useful content; avoid low-value generated pages. |
| Service-quality disputes | Accurate verification labels, moderation/review policy and terms. |
| Operational workload | Admin tools, checklist and onboarding playbook. |

## 25. Open Product Decisions

1. Authentication: Google-only, Google + phone, or email/password?
2. Phone verification provider and cost.
3. Immediate publishing vs mandatory moderation.
4. Free listing limits and expiry.
5. Public phone vs click-to-reveal.
6. Address/map pin precision.
7. WhatsApp link only vs integrated messaging.
8. Launch locality list.
9. Property types and regional area units.
10. Launch professional categories.
11. Verification process/evidence.
12. Manual promotion sales vs payment launch.
13. Legal/privacy review.
14. Hosting, object storage and email provider.
15. Support/report owner and response expectations.

## 26. Recommended Initial Sprints

### Sprint 1 — Foundation
1. Verify workspace scripts/configuration and package boundaries.
2. Confirm Prisma schema/migration workflow.
3. Seed property categories, intents, area units, localities and service categories.
4. Implement authentication/profile.
5. Implement authorization and ownership checks with tests.
6. Build web shell/homepage skeleton.
7. Add API health and Swagger.
8. Add CI lint/typecheck/build.

### Sprint 2 — Listing vertical slice
1. Property schema and create/edit API.
2. Draft lifecycle.
3. Presigned image upload.
4. Listing form, preview and validation.
5. Moderation states and admin review.

### Sprint 3 — Discovery and leads
1. Search, filtering and pagination.
2. Detail page.
3. Enquiry API/form.
4. Owner enquiry dashboard.
5. Email notifications.

Build and test this end-to-end vertical slice before expanding feature scope.

## 27. Definition of Done

A feature is complete when requirements/edge cases are documented; API validation and authorization exist; UI has loading/error/empty/success states; migrations/seeds are included; domain and access-control tests pass; API docs updated; logs do not leak secrets/private data; responsive behavior reviewed; repository lint/typecheck/build pass; and feature is reviewed and deployed to a test environment.

## 28. Product Direction

Prioritize **trust, fresh local inventory and useful leads**. The first release should excel at property discovery, listing maintenance, owner/dealer connection, moderation and professional discovery. Keep the architecture ready for subscriptions, promotions, projects and geographic expansion—but do not let future monetization delay marketplace validation.
