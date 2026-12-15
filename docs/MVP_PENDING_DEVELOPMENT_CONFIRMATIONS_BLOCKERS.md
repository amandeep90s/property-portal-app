# MVP Pending Development, Confirmations and Blockers

**Review date:** 2026-12-15
**Scope reviewed:** Remaining MVP work reconciled with the PRD, Web UI plan,
API/database status and recorded validation.
**MVP scope:** Pathankot property pilot, goods marketplace, local services,
saved listings/searches and alerts, viewing requests, and customer reviews.
Punjab-wide location coverage remains future expansion.

## Executive status

The MVP is in progress and is not ready for public launch.

| Area                             | Status      | Summary                                                                                   |
| -------------------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| Web application MVP              | Partial     | Core routes exist, but mutations and acceptance validation are incomplete.                |
| API MVP                          | In progress | Core endpoints exist; providers, integration tests and deployed validation remain.        |
| Identity and seller verification | Blocked     | Real evidence processing is gated by legal/privacy approval.                              |
| Property moderation              | Partial     | Source exists and local migrations are applied; browser validation remains.               |
| Goods marketplace                | Partial     | Core source exists and local migrations are applied; photos, validation and gates remain. |
| Pathankot discovery              | Partial     | Public and admin catalog behavior must be reconciled.                                     |
| Operational launch               | Blocked     | SLI/alert, backup/restore, recovery and incident evidence are missing.                    |
| Public personal-data launch      | Blocked     | Approved policy, consent, retention, deletion and grievance evidence is not recorded.     |

## In progress

### Web

1. Complete route-by-route rendered, responsive and keyboard review at 320,
   390, 768, 1024, 1440 px and wider layouts.
2. Complete authenticated browser validation for customer, owner/dealer,
   service-provider and administrator mutations and non-empty lead/request
   flows.
3. Validate dialogs, menus, forms and destructive confirmations with keyboard
   and assistive-technology behavior.
4. Reconcile the Pathankot locality catalog across public discovery and active
   admin catalog data; verify URL state and keyboard selection.
5. Complete property listing gallery deployment and signed-URL recovery
   validation.
6. Complete moderation and listing-lifecycle browser validation.
7. Finish the cross-route visual-system rollout in Punjabi, English and Hindi,
   preserving grant-aware administrator visibility.
8. Replace placeholder policy, team and privacy content after confirmed
   founder/legal/privacy decisions.

### API and infrastructure

1. Deploy the consolidated checked-in migrations (`20261214132207_app_schema`,
   `20261214132208_admin_sessions`, `20261214132209_verification_location_snapshot`,
   `20261214132211_admin_email_otp`) to target/production environments and
   ensure the Prisma client is regenerated (already applied locally without
   errors).
2. Complete PostgreSQL and API integration validation for goods, services,
   saved searches/alerts, viewing requests, reviews, duplicate candidates and
   appeals.
3. Configure and validate listing-image S3 storage, upload, cover selection,
   public gallery and signed-URL recovery.
4. Configure Meta WhatsApp and test OTP request, resend, expiry and delivery
   failures.
5. Configure Resend or an approved email provider and validate registration,
   password, enquiry and worker notification delivery.
6. Configure shared Redis rate-limit storage and production ingress/trusted
   proxy behavior.
7. Configure and test private verification-document storage.
8. Complete privacy-safe logging, secret handling and authorization/migration
   deployment checks.
9. Document a measured pilot availability, latency, capacity and recovery
   profile.

### Goods marketplace

1. Complete PostgreSQL/API integration validation for the consolidated goods
   schema and generated Prisma client (migrations are already applied locally).
2. Complete authenticated API, browser, responsive and accessibility validation
   for seller, customer and moderator journeys.
3. Configure listing photos and validate public display, upload and moderation.
4. Validate advisory similar-title duplicate detection and implement the
   duplicate-review publication gate.
5. Validate goods listing expiry and renewal against the applied schema.
6. Complete further category-specific filters where required by the first
   release without expanding beyond the approved catalog.
7. Complete goods enquiry notification delivery and privacy/retention
   validation before real-data use.

## Partial in progress

These areas have implemented source or have passed some read-only validation,
but remain outside their documented acceptance completion:

- Account profile, capability activation/removal and settings.
- Public property search and listing/seller detail foundations.
- Listing enquiry, OTP onboarding and seller listing draft/lifecycle workflows.
- Seller enquiry inbox and response status.
- Saved listings/searches and alerts.
- Viewing requests and customer reviews.
- Privacy-request submission and status tracking.
- Administrator sign-in, profile, password, shell and grant-aware navigation.
- Support, privacy, catalog, listing, duplicate and report administration.
- Public services discovery, provider management and consented service enquiries.
- Goods search/detail, seller draft/review/listing workflows, moderation,
  duplicates and consented phone reveal.
- Public discovery and navigation in all three locales.
- Shared visual rollout and protected/admin workspace navigation.

### Validation remaining for partial work

- The 2026-12-14 read-only pass confirmed responsive layouts for several public
  and dealer screens at 320, 390, 768, 1024 and 1440 px.
- The pass confirmed public property search, URL filters and localized field
  validation, but did not complete customer, provider or administrator
  mutations.
- The pass confirmed empty states and admin read-only route loading, but no
  listing, profile, privacy, moderation, catalog, photo or password mutation
  was completed.
- Public listing and seller detail pages loaded without revealing gated
  contact data. Listing gallery loading remained blocked by image storage.
- The goods public detail and enquiry source exist; successful reveal,
  accessible dialog behavior, notification delivery and authenticated/API
  browser validation remain outstanding.
- `pnpm --filter web lint` and `pnpm --filter web check-types` passed. A
  production build could not complete in the font-network environment.

## Confirmations required

### Founder/product confirmations

- Confirm the Pathankot pilot catalog owner and data-loading process.
- Confirm sufficient customer and seller supply for real-data launch.
- Confirm the pilot launch date only after legal, privacy, operations and
  integration gates are complete.
- Confirm an incident owner and support escalation owner.
- Record formal scope change-control approval and its cost, schedule, security
  and launch-date effects.

### Legal/privacy/security confirmations

- Approve real-data processing of personal data.
- Approve consent notice/version, purpose, access, retention, deletion,
  grievance and correction policies.
- Confirm verification document types; Aadhaar is excluded.
- Approve evidence access, short-lived review links, audit retention and
  re-review rules.
- Approve terms, privacy policy and contact-data handling.
- Confirm whether the public contact form may be enabled and which inbox owns
  and responds to messages.
- Approve production logging, secret handling and public API/OpenAPI exposure
  controls.

### External configuration confirmations

- Meta WhatsApp account, sender number, template name/language and live OTP test
  account.
- Resend account/domain and accepted production email behavior.
- Private S3-compatible listing-image bucket and credentials.
- Private verification-document bucket, if real evidence processing is enabled.
- Redis service for shared production rate limits.
- PostgreSQL/PostGIS topology, backup method and restore process.
- Production DNS, ingress, TLS, forwarding-header policy and trusted proxy list.

### Content confirmations

- Provide confirmed team names, roles and approved descriptions.
- Replace placeholder privacy and terms pages with approved content.
- Confirm the active Pathankot locality catalog and launch eligibility.

## Active blockers

| Priority | Blocker                                                         | Impact                                                                                                                                                                                         | Required resolution                                                                                                        |
| -------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| P0       | Legal/privacy approval not recorded                             | Real personal data, verification evidence and public contact handling remain prohibited.                                                                                                       | Obtain and record written approval covering consent, retention, deletion, grievance and policies.                          |
| P0       | Verification evidence processing disabled                       | Seller identity, dealer-business and listing-authority approval cannot complete.                                                                                                               | Complete legal/privacy controls and evidence storage before enabling evidence workflows.                                   |
| P0       | Meta WhatsApp delivery not confirmed                            | Live phone OTP verification is unavailable.                                                                                                                                                    | Configure Meta and test request, resend, expiry and failures.                                                              |
| P0       | Listing-image storage not confirmed                             | Production gallery and goods photos cannot be validated.                                                                                                                                       | Configure private S3 storage and validate upload, cover, signed URLs and recovery.                                         |
| P0       | Target-environment migration deployment & DB validation pending | Local migrations (`20261214132207_app_schema`–`20261214132211_admin_email_otp`) are applied without errors, but target/production deployment and PostgreSQL/API integration validation remain. | Deploy checked-in migrations to target environments, ensure Prisma client is generated, and run PostgreSQL/API validation. |
| P0       | Pathankot locality data not reconciled                          | Public discovery and admin catalog behavior are inconsistent.                                                                                                                                  | Reconcile catalog/API behavior and validate filters, URL state and keyboard selection.                                     |
| P0       | Operational deployment profile missing                          | Public launch lacks availability, backup/restore and incident evidence.                                                                                                                        | Document topology, limits, recovery targets, restore exercise, rollback and incident ownership.                            |
| MVP      | Redis and trusted-ingress configuration missing                 | Shared and production rate limits are not release-ready.                                                                                                                                       | Configure Redis and ingress/proxy allowlisting.                                                                            |
| MVP      | Email notification delivery not validated                       | Enquiries, viewing requests, alerts and account workflows are not release-validated.                                                                                                           | Configure provider and validate delivery, retry, failure and privacy-safe content.                                         |
| MVP      | Browser and authenticated acceptance validation incomplete      | Role workflows are not acceptance-verified.                                                                                                                                                    | Complete mutation, responsive, keyboard and accessibility validation.                                                      |

## Deferred or excluded

- Customer safety/content reports remain follow-on scope.
- Public FAQ, contact and team pages remain follow-on where not already
  implemented in source.
- Paid subscriptions, promotions, lead credits and payment/refund processing
  are post-pilot.
- District-level discovery is excluded.
- Public enterprise SLA remains deferred until evidence supports it.
- Punjab-wide geographic expansion requires a separate approved scope and
  catalog review.

## Delivery sequence

### Phase 1: Integration and validation

1. Deploy the consolidated migrations to target environments and verify Prisma
   clients.
2. Configure database, Redis, storage and approved email/WhatsApp providers.
3. Complete PostgreSQL/API integration tests.
4. Complete property, goods, service-provider, saved-feature, viewing-request
   and review browser journeys.
5. Complete responsive, keyboard and localization validation.
6. Complete production topology, backup/restore and rollback evidence.

### Phase 2: Legal/privacy release gate

1. Approve policies and consent/retention/deletion/grievance handling.
2. Replace placeholder pages.
3. Enable verification evidence only in the approved process.
4. Enable public contact and personal-data behavior only after configuration
   and policy approval.

### Phase 3: Pilot launch

1. Load an approved Pathankot catalog with measured, current inventory.
2. Onboard a small number of verified sellers and publish moderated listings.
3. Measure availability, latency, enquiry validity, spam/duplicates and support
   operations.
4. Document known limitations and cost/recovery behavior.

## Source references

- [PRD](./PRD.md)
- [Launch readiness](./launch-readiness.md)
- [Web UI plan](./web-ui-plan.md)
- [Architecture](./ARCHITECTURE.md)
- [API implementation status](./API.md#complete-api-implementation-status-by-role)
- [Database and migrations](./DATABASE.md)
- [Goods marketplace requirements](./features/goods-marketplace.md)
- [Design system](./design-system.md)
