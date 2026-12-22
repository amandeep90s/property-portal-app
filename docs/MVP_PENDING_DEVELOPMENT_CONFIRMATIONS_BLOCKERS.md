# MVP Pending Development, Confirmations and Blockers

**Review date:** 2026-12-16
**Scope reviewed:** Remaining MVP work reconciled with the PRD, Web UI plan,
API/database status and recorded validation.
**MVP scope:** Pathankot property pilot, goods marketplace, local services,
saved listings/searches and alerts, viewing requests, and customer reviews.
Punjab-wide location coverage remains future expansion.

## Executive status

The MVP is in progress and is not ready for public launch. Local disposable
database, automated test, lint, type-check and production-build validation
passed on 2026-12-16; configured-environment, provider, browser acceptance,
legal/privacy and operational gates remain open.

| Area                             | Status  | Summary                                                                                                                                           |
| -------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web application MVP              | Partial | Core routes exist; lint, type-check, build and unit tests pass, but mutations and browser acceptance validation are incomplete.                   |
| API MVP                          | Partial | Core endpoints exist; all 57 API suites pass locally including 23 opt-in PostgreSQL integration suites; providers and deployed validation remain. |
| Identity and seller verification | Blocked | Real evidence processing is gated by legal/privacy approval.                                                                                      |
| Property moderation              | Partial | Source exists, local migrations apply cleanly and API integration tests pass; browser validation remains.                                         |
| Goods marketplace                | Partial | Core source, migrations and local API integration tests pass; photos, browser acceptance and configured-environment gates remain.                 |
| Pathankot discovery              | Partial | Public and admin catalog behavior must be reconciled.                                                                                             |
| Operational launch               | Blocked | SLI/alert, backup/restore, recovery and incident evidence are missing.                                                                            |
| Public personal-data launch      | Blocked | Approved policy, consent, retention, deletion and grievance evidence is not recorded.                                                             |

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
   `20261214132211_admin_email_otp`) to target/production environments, ensure
   the Prisma client is regenerated, and run the integration suite or smoke
   validation against the configured environment (all four migrations and the
   full API suite passed on a fresh disposable local database on 2026-12-16).
2. Configure and validate listing-image S3 storage, upload, cover selection,
   public gallery and signed-URL recovery.
3. (Deferred) Automated phone OTP (WhatsApp/Firebase) is out of MVP scope.
   Manual admin-assisted phone verification is implemented; configure
   operational admin process for manual calls/WhatsApp checks.
4. Configure Resend or an approved email provider and validate registration,
   password, enquiry and worker notification delivery.
5. Configure shared Redis rate-limit storage and production ingress/trusted
   proxy behavior.
6. Configure and test private verification-document storage.
7. Complete privacy-safe logging, secret handling and authorization/migration
   deployment checks.
8. Document a measured pilot availability, latency, capacity and recovery
   profile.

### Goods marketplace

1. Complete authenticated API/browser, responsive and accessibility validation
   for seller, customer and moderator journeys.
2. Configure listing photos and validate public display, upload and moderation.
3. Keep the advisory similar-title duplicate detection and publication gate
   under review; the local PostgreSQL/API integration pass covers advisory
   matching and non-blocking assessments, but duplicate detection remains
   heuristic and not exhaustive.
4. Validate category-specific goods filters in browser/responsive flows;
   the approved catalog's exact condition, rental period and vehicle
   model/power type filters are implemented in source with local contract and
   PostgreSQL/API integration coverage, without expanding the catalog.
5. Complete goods enquiry notification delivery and privacy/retention
   validation before real-data use.

## Completed validation (2026-12-16)

- A freshly created disposable local PostgreSQL database accepted all four
  checked-in migrations with no errors.
- `pnpm --filter api test` passed **57 suites, 234 tests, 0 skipped** against a
  freshly created disposable PostgreSQL database with all four migrations. The
  new API test runner now provisions, migrates and drops that loopback database
  automatically and injects all ten integration URLs; previously the 23
  integration suites skipped unless those variables were exported manually.
  Partial explicit integration configuration is rejected, non-loopback/
  production auto-provisioning is refused, and `pnpm --filter api test:unit`
  remains available for unit/HTTP-only runs (34 suites, 205 tests; 23 skipped).
- `pnpm --filter worker test` passed **19/19**; `packages/db` (12/12) and
  `packages/api-client` (8/8) tests passed **20/20**. The web test files were
  removed in commit `7aa8aaf`; the current checkout has no web test suite.
- `pnpm lint`, `pnpm check-types` and `pnpm build` passed across the workspace;
  the Next.js production build completed and generated its 61 static pages
  (resolving the earlier font-network build failure).
- Fixed a product defect found by integration tests: raw listing SQL used the
  PostgreSQL reserved keyword `authorization` as an alias in listing publication
  and listing-authorization repositories. The alias was renamed to
  `listing_authorization`; listing lifecycle, publication and duplicate suites
  pass.
- Updated stale test fixtures/expectations without weakening assertions and
  added manual phone-verification integration coverage for pending-request
  uniqueness, approval concurrency and number reuse, admin session
  token/session expectations, dashboard counts after isolating the immutable
  verification-location snapshot, missing raw-insert IDs and pagination in
  services fixtures, worker saved-search SQL/outbox field assertions, and
  API-client envelope/password/validation fixtures.
- Coverage caveat: PostgreSQL-backed suites cover admin/auth, dashboard/users,
  catalog, verification/documents, listing drafts/lifecycle/images/duplicates/
  moderation/reports, goods drafts/enquiries/moderation/lifecycle/expiry and
  duplicate queue, services/service enquiries, reviews, privacy requests and
  demo seed. Saved-search alerts, viewing-request flow and other mocked-Prisma
  suites passed as unit/contract tests. No live Resend, S3,
  Redis, configured deployment or authenticated browser flow was exercised.

### Local revalidation (2026-12-16)

- Re-ran `pnpm lint`, `pnpm check-types`, a forced production build, the full
  API suite, and the worker, database and API-client suites on the checked-in
  workspace. All passed: lint and type-check clean; 61 static pages generated;
  API 57 suites/234 tests with all four migrations on a fresh disposable
  database; worker 19/19; database 12/12 and API-client 8/8.
- Browser smoke checks on the running development server loaded `/`,
  `/listings`, `/goods`, `/about`, a representative property detail page and a
  goods detail page without console errors. These checks do not replace full
  authenticated, responsive, keyboard or assistive-technology acceptance.
- Only locally reproducible validation is marked complete here. External
  provider, deployment, legal/privacy and browser acceptance gates remain open;
  no feature status is promoted by this revalidation.

### Manual phone-verification revalidation (2026-12-22)

- Reset the local development PostgreSQL database and applied all four
  checked-in migrations from scratch, regenerated the Prisma client and
  reseeded the demo data.
- The full API suite passed **57 suites and 239 tests**, including the manual
  phone-verification integration suite; workspace `pnpm lint`, `pnpm check-types`
  and `pnpm build` passed. Worker tests passed 19/19, database tests 12/12 and
  API-client tests 8/8.
- These local checks do not replace configured deployment, provider or
  authenticated browser acceptance validation.

## Partial in progress

These areas have implemented source or have passed some read-only validation,
but remain outside their documented acceptance completion:

- Account profile, capability activation/removal and settings.
- Public property search and listing/seller detail foundations.
- Listing enquiry, manual phone-verification onboarding and seller listing
  draft/lifecycle workflows.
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

- Automated local validation on 2026-12-16 is recorded under
  [Completed validation](#completed-validation-2026-12-16). It does not replace
  configured deployment, provider, storage or browser acceptance validation.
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
- `pnpm --filter web lint` and `pnpm --filter web check-types` passed. The
  production build now also passes in the validated workspace and generated 61
  static pages; earlier failures were traced to font-network unavailability.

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

- (Deferred) WhatsApp/Firebase OTP credentials only if automated OTP is
  approved post-MVP. Manual phone verification uses admin operations.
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

| Priority | Blocker                                                    | Impact                                                                                                                                                                                                                                 | Required resolution                                                                                                                                           |
| -------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0       | Legal/privacy approval not recorded                        | Real personal data, verification evidence and public contact handling remain prohibited.                                                                                                                                               | Obtain and record written approval covering consent, retention, deletion, grievance and policies.                                                             |
| P0       | Verification evidence processing disabled                  | Seller identity, dealer-business and listing-authority approval cannot complete.                                                                                                                                                       | Complete legal/privacy controls and evidence storage before enabling evidence workflows.                                                                      |
| Deferred | Automated WhatsApp/Firebase phone OTP                      | Manual admin-assisted phone verification is implemented for MVP. Automated OTP is deferred.                                                                                                                                            | No MVP action. Revisit post-MVP if automated OTP is required.                                                                                                 |
| P0       | Listing-image storage not confirmed                        | Production gallery and goods photos cannot be validated.                                                                                                                                                                               | Configure private S3 storage and validate upload, cover, signed URLs and recovery.                                                                            |
| P0       | Target-environment migration deployment pending            | All four checked-in migrations and all 57 API suites (234 tests) passed on a fresh disposable local database on 2026-12-16, but target/production deployment, Prisma client regeneration and configured-environment validation remain. | Deploy checked-in migrations to target environments, ensure Prisma client is generated, and run PostgreSQL/API validation against the configured environment. |
| P0       | Pathankot locality data not reconciled                     | Public discovery and admin catalog behavior are inconsistent.                                                                                                                                                                          | Reconcile catalog/API behavior and validate filters, URL state and keyboard selection.                                                                        |
| P0       | Operational deployment profile missing                     | Public launch lacks availability, backup/restore and incident evidence.                                                                                                                                                                | Document topology, limits, recovery targets, restore exercise, rollback and incident ownership.                                                               |
| MVP      | Redis and trusted-ingress configuration missing            | Shared and production rate limits are not release-ready.                                                                                                                                                                               | Configure Redis and ingress/proxy allowlisting.                                                                                                               |
| MVP      | Email notification delivery not validated                  | Enquiries, viewing requests, alerts and account workflows are not release-validated.                                                                                                                                                   | Configure provider and validate delivery, retry, failure and privacy-safe content.                                                                            |
| MVP      | Browser and authenticated acceptance validation incomplete | Role workflows are not acceptance-verified.                                                                                                                                                                                            | Complete mutation, responsive, keyboard and accessibility validation.                                                                                         |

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

1. Deploy the consolidated migrations to target environments, verify Prisma
   clients and validate against configured services.
2. Configure database, Redis, storage and approved email providers (manual
   phone verification uses administrator contact outside the platform).
3. Rerun PostgreSQL/API integration tests in the configured target/staging
   environment (local disposable-database validation passed on 2026-12-16).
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
