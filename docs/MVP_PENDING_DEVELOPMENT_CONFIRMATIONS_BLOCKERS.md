# MVP Pending Development, Confirmations and Blockers

**Review date:** 2026-12-15
**Scope reviewed:** Pending MVP items reconciled with the current PRD, Web UI
plan, API/database status and recorded validation.
**MVP scope:** Pathankot initial property pilot, goods marketplace, local
services, saved listings/searches and alerts, viewing requests, and customer
reviews. Punjab-wide location coverage is future expansion.

## Executive status

The current MVP scope includes the Pathankot property pilot plus goods, local
services, saved listings/searches and alerts, viewing requests, and customer
reviews. Several web features are complete or have substantial implementation,
but the MVP as a whole is not launch-ready. Remaining work is concentrated in
unfinished feature acceptance, integration, migration/deployment, real-data and
legal/privacy gates, responsive/keyboard/browser validation, and operational
readiness. Scope inclusion does not imply implementation completion.

## Release decision

**Overall MVP status: In progress, not ready for public launch.**

| Area                             | Status      | Summary                                                                                                                                                                            |
| -------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web application MVP              | In progress | Core routes and role workflows exist; browser, responsive, runtime and acceptance validation are incomplete.                                                                       |
| API MVP                          | In progress | Core endpoints exist; migrations, storage, live providers, Redis and deployed-environment validation remain.                                                                       |
| Identity and seller verification | Blocked     | Real document collection and approval are gated by legal/privacy and evidence safeguards.                                                                                          |
| Property moderation              | In progress | Listing review source exists; migration, Prisma regeneration and deployed PostgreSQL/browser validation remain.                                                                    |
| Pathankot discovery catalog      | In progress | The Pathankot catalog exists, but public locality availability and filtering still need to be reconciled. Broader Punjab coverage is future expansion, not an initial launch gate. |
| Operational launch               | Blocked     | No measured pilot SLI/alert, backup/restore, recovery, ingress or incident plan is confirmed in the repository.                                                                    |
| Public personal-data launch      | Blocked     | Approved policy, consent, retention, deletion and grievance evidence is not recorded.                                                                                              |

## MVP work by application

### `apps/web`

#### Completed web features

- Registration, email verification, sign-in/sign-out and password recovery
  (WEB-01).
- Shared language/theme navigation (WEB-24).
- Protected workspace shell and dashboard (WEB-26).

These are complete in the [Web UI plan](./web-ui-plan.md); do not treat them as
open implementation items. Remaining route or acceptance work is tracked
separately below.

#### Implemented foundations, pending final validation

- Account profile, location, language preference and owner/dealer/provider
  capability activation/removal (WEB-04).
- Public discovery and listing detail foundations (WEB-02/WEB-03).
- Consent dialog and seller contact reveal journey (WEB-06).
- Seller phone OTP onboarding UI (WEB-07).
- Seller listing drafts, photos and lifecycle pages (WEB-08/WEB-09).
- Seller enquiry inbox and response status (WEB-10).
- Saved listings/searches and opt-in alerts, customer viewing requests and
  reviews (WEB-05/WEB-11/WEB-12).
- Goods draft management, public services discovery, provider service
  management and service enquiries (WEB-21/WEB-22/WEB-29).
- Privacy-request submission and status page (WEB-13).
- Separate administrator sign-in, profile, password and grant-aware shell
  (WEB-14).
- Support, privacy, catalog, listing and duplicate administration pages
  (WEB-15/WEB-16/WEB-18/WEB-19).
- Cross-route visual rollout and account settings/password navigation
  (WEB-25/WEB-28).
- Public legal placeholder routes and shared footer (WEB-27).

#### Remaining web development

1. Finish route-by-route rendered and responsive review at 320, 390, 768,
   1024, 1440 px and wider layouts, focusing on routes and states not covered
   by the recorded passes.
2. Complete authenticated browser validation for the remaining customer,
   owner/dealer, service-provider and administrator workflows.
3. Finish keyboard validation for dialogs, menus, forms and destructive
   confirmation flows.
4. Validate remaining loading, empty, error, unavailable,
   permission-restricted and retry states against the running API.
5. Reconcile Pathankot locality availability in public discovery with the
   active admin catalog; verify dependent filters, URL persistence and
   keyboard behavior. Punjab-wide coverage is future expansion, not an
   initial pilot gate.
6. Complete WEB-03 storage-coordinated gallery deployment and signed URL
   recovery validation.
7. Complete WEB-09/WEB-18 moderation and lifecycle browser validation.
8. Complete WEB-05/WEB-10/WEB-11/WEB-12/WEB-20/WEB-21/WEB-22/WEB-29
   acceptance validation, including saved alerts, non-empty enquiry and
   viewing-request flows, reviews/moderation, service/provider workflows and
   goods flows.
9. Complete the WEB-25 visual-system route rollout. The newly grouped
   customer/seller and admin sidebars still need rendered, responsive and
   keyboard review in all three locales; admin grant-aware visibility must
   remain intact.
10. Replace placeholder policy/team content only after the corresponding
    founder, legal/privacy and confirmed-data decisions.

### `apps/api`

#### Implemented MVP foundations

- Session-based customer authentication and separate admin email-code
  authentication.
- Profiles, capability management and scoped authorization.
- WhatsApp OTP phone verification source implementation.
- Listing draft, details, image, lifecycle, submission and public discovery
  contracts.
- Goods category and private seller-draft APIs; provider service management,
  discovery and consented enquiry APIs.
- Saved listings/searches, viewing requests, review submission and public
  approved-review APIs.
- Consent, duplicate suppression and seller lead APIs.
- Transactional enquiry notification and listing expiry outbox events.
- Admin dashboard, user support, catalog, listing moderation and privacy
  request APIs.

#### Remaining API development or deployment work

1. Apply required migrations and regenerate the Prisma client before deployment:
   - `20261210150000_listing_under_review`
   - goods-drafts migration
   - duplicate generation/material-change migrations
   - session-version migration for suspension/reactivation
   - saved-search-alert migration
2. Complete PostgreSQL and API integration validation for duplicate candidates
   and appeals.
3. Complete listing-image S3 configuration and public gallery validation.
4. Complete Meta WhatsApp configuration and live OTP delivery testing.
5. Complete Resend or approved email-provider configuration for registration,
   password, enquiry and worker notification emails.
6. Configure shared Redis rate-limit storage for production.
7. Configure production ingress and trusted proxy allowlisting.
8. Configure and test private verification-document storage.
9. Complete privacy-safe logging, secret rotation, authorization and
   migration/deployment validation.
10. Complete the release profile for availability, latency, capacity and
    recovery instead of using the non-SLA enterprise targets as public claims.
11. Complete PostgreSQL/API and worker validation for goods, services, saved
    searches/alerts, viewing requests and reviews.

## Confirmations required

### Current product scope direction

- The product covers Punjab, but the initial property pilot is Pathankot only;
  broader location coverage is future expansion. The current MVP also includes
  the separate goods marketplace, local services, saved listings/searches and
  alerts, viewing requests, and customer reviews. The 2026-12-14 scope update
  is recorded in [launch readiness](./launch-readiness.md) and the [PRD](./PRD.md).
  Formal founder change-control approval and cost, schedule, security and
  launch-date effects remain to be recorded. This does not close any technical
  or release gate.

### Open founder/product confirmations

- Confirm the Pathankot pilot catalog owner and data-loading process; plan
  broader Punjab coverage as future expansion.
- Confirm whether customer and seller supply for the pilot is sufficient for
  real-data launch.
- Confirm the pilot launch date only after legal, privacy, operations and
  integration gates are complete.
- Confirm an incident owner and support escalation owner.

### Legal/privacy/security confirmations

- Approve the real-data pilot and public processing of personal data.
- Approve consent notice/version, purpose, access, retention, deletion,
  grievance and correction policies.
- Confirm which verification document types may be collected; Aadhaar is
  excluded.
- Approve evidence access, short-lived review links, audit retention and
  re-review rules.
- Approve terms, privacy policy and contact-data handling for the public
  application.
- Confirm whether the public contact form may be enabled and which inbox owns
  and responds to messages.
- Approve production logging, secret handling and public API/OpenAPI exposure
  controls.

### External configuration confirmations

- Meta WhatsApp Business account, sender number, template name/language and
  live OTP test account.
- Resend account/domain, sender identity and accepted production email
  behavior.
- Private S3-compatible listing-image bucket and credentials.
- Private verification-document bucket, if real evidence processing is later
  enabled.
- Redis service for production shared rate limits.
- PostgreSQL/PostGIS topology, backup method and restore process.
- Production DNS, ingress, TLS, forwarding-header policy and trusted proxy
  list.

### Content confirmations

- Provide confirmed team names, roles and approved descriptions before
  publishing the team page.
- Replace the placeholder privacy and terms pages with approved content.
- Confirm the Pathankot pilot locality catalog and whether any location values
  may be launched as unverified or developer-maintained.

## Active blockers

| Priority | Blocker                                                  | Impact                                                                                                                 | Required resolution                                                                                     |
| -------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| P0       | Legal/privacy approval not recorded                      | Real personal data, verification evidence and public contact handling remain prohibited.                               | Obtain and record written approval covering consent, retention, deletion, grievance and policies.       |
| P0       | Verification evidence processing disabled                | Seller identity, dealer-business and listing-authority approval cannot be completed.                                   | Complete legal/privacy controls and evidence storage before enabling WEB-17 and evidence endpoints.     |
| P0       | Meta WhatsApp delivery not confirmed                     | Sellers cannot complete live phone verification through the only approved OTP channel.                                 | Configure Meta and test request, resend, expiry and failure behavior.                                   |
| P0       | Listing-image storage not confirmed                      | Draft/admin/public listing photos cannot be production-validated.                                                      | Configure private S3 bucket and validate upload, cover, signed URL and recovery flows.                  |
| P0       | Required migrations not deployed/validated               | Goods drafts, saved-search alerts, listing moderation and duplicate appeals may not run against the deployed database. | Apply all required MVP migrations, regenerate Prisma client and run PostgreSQL/API validation.          |
| P0       | Pathankot locality data not reconciled                   | Public discovery did not consistently expose locality options despite active Pathankot catalog records.                | Reconcile public catalog/API behavior and validate Pathankot filters, URL state and keyboard selection. |
| P0       | Operational deployment profile missing                   | Public launch lacks proven availability, backup/restore and incident evidence.                                         | Document topology, limits, SLI/alert thresholds, restore/RTO/RPO exercise, rollback and incident owner. |
| MVP      | Redis and trusted-ingress configuration missing          | Shared/production rate limiting and forwarded-IP behavior are not release-ready.                                       | Configure Redis and ingress/proxy allowlisting; test rate limits.                                       |
| MVP      | Email notification delivery not validated                | Enquiries, viewing requests, saved-search alerts and account/worker workflows are not release-validated.               | Configure provider and validate live delivery, retry, failure and privacy-safe content.                 |
| MVP      | Rendered and authenticated browser validation incomplete | Responsive and role workflows across the expanded MVP are not acceptance-verified.                                     | Run browser checks across all MVP role journeys and screen sizes.                                       |

Punjab-wide geographic expansion is not an initial pilot blocker; keep it in
future scope unless the approved launch scope changes.

## Deferred or excluded from the current MVP

- Customer safety/content reports and public FAQ/contact/team pages remain
  follow-on scope.
- Paid subscriptions, promotions, lead credits and payment/refund processing:
  post-pilot and deferred.
- District-level discovery: excluded from scope.
- Public enterprise SLA: deferred until capacity, availability and recovery
  evidence supports it.

## Delivery sequence

### Phase 1: Complete property and expanded MVP integration and validation

1. Deploy migrations and regenerate Prisma clients.
2. Configure database, Redis, storage and approved email/WhatsApp providers.
3. Complete PostgreSQL/API integration tests.
4. Complete property, goods, service-provider, saved-feature, viewing-request
   and review browser journeys for customer, seller/provider and admin roles.
5. Complete responsive, keyboard and localization validation.
6. Complete production topology, backup/restore and rollback evidence.

### Phase 2: Legal/privacy release gate

1. Approve policies and consent/retention/deletion/grievance handling.
2. Replace placeholder policy pages.
3. Enable real verification evidence only if/where the approved process exists.
4. Enable contact and public personal-data behavior only after configuration
   and policy approval.

### Phase 3: Pilot launch

1. Load an approved Pathankot catalog with measured, current inventory.
2. Onboard a small number of verified sellers and publish moderated listings.
3. Measure availability, latency, enquiry validity, duplicate/spam and support
   operations.
4. Document known limitations and cost/recovery behavior.
5. Reassess P1 scope only after pilot demand and operational evidence are
   available.

Punjab-wide location expansion requires its own approved catalog, operations
and change-control review before it is scheduled.

## Validation record

The repository documents several acceptance checks already recorded:

- WEB-01 and WEB-24 retain their completed web status.
- WEB-24 is reported as browser-tested at 320, 390, 768 and 1440 px in
  English, Punjabi and Hindi.
- Several unit, integration and local seed tests exist in `apps/api/test`,
  `apps/web/test` and `apps/worker/test`.
- The current web UI plan reports that current web lint and type checks pass,
  but that the production build could not reach Google Fonts in that validation
  environment.

Additional validation attempts made during this review could not execute
workspace commands because the installed pnpm shim resolved to a missing global
path:

`C:\Users\amsingh\AppData\Local\pnpm\global\v11\5eb8-1a080e7be55\node_modules\pnpm\pnpm`

That was the result in the earlier review environment. A recheck on
2026-12-14 found pnpm 12.28.0 and the root and Web workspace dependencies
available, so this is no longer a blocker in the current checkout. Workspace
build, lint, type-check and test commands were not run in this pass.

Responsive review on 2026-12-14 covered the public home/discovery, sign-in,
registration, password recovery, FAQ, contact, team, privacy-policy and terms
routes at 320, 390, 768, 1024 and 1440 px. The document and body widths matched
the viewport on these routes. The mobile navigation opened with Enter and
closed with Escape at 320 px. This is a partial completion of the route review:
authenticated seller/admin journeys, remaining public detail routes, all
locales, visual review at each viewport and keyboard validation of dialogs,
forms and destructive confirmations remain outstanding. During that initial
review the API was not running, so discovery and contact showed their retry or
unavailable states.

Follow-up live validation on 2026-12-14, with the developer's Web and API
servers running, confirmed that the public discovery filter catalog loads.
The public locality selector had no options in that pass, though the admin
catalog later showed active Pathankot localities. The initial discovery view
showed no results, then an explicit Search returned 12 synthetic demo
listings. A House filter returned 12; the tested ₹10–20 lakh range returned
five. An invalid numeric URL parameter displayed field-level validation. The
contact form remains unavailable. The developer's dealer credentials signed in
successfully. Seller onboarding showed synthetic identity and dealer-business
checks as verified; real evidence submission remained unavailable. Drafts,
submitted listings, published/closed listings, rejected/appeal listings and
the enquiry inbox loaded their empty states. The blank listing editor reported
the required title and active property type errors on an empty submission; no
draft was saved. The onboarding, listing editor, enquiry inbox, account,
settings and privacy-request pages had no horizontal overflow at 320, 390,
768, 1024 and 1440 px. The dealer session was signed out after review. No
listing, photo, OTP or enquiry was created or sent.

Public listing and seller detail pages also loaded. The seeded listing kept
contact details gated and showed no approved reviews; gallery loading and its
retry failed. The consent dialog opened and closed with its Close control; an
Escape key did not dismiss it. Account, settings, privacy-request and
password-change views loaded without changes or submissions. Language
switching worked in Punjabi, Hindi and English, and light/dark/system theme
selection worked. `pnpm --filter web lint` and `pnpm --filter web check-types`
passed. The production build was not run while the developer's dev server was
using the Web workspace output. These checks remain partial and do not complete
the documented MVP role, catalog, storage, mutation or route acceptance.

This completes a read-only browser pass of the demo dealer's main P0 seller
screens, not the full authenticated acceptance review. Existing listing
content, photo upload/recovery, submission and lifecycle transitions,
moderation feedback, enquiry status changes, keyboard dialogs and destructive
confirmations remain unvalidated because this account has no listings or
enquiries. Customer workflows, authenticated admin mutations and remaining
public detail routes also remain. Team and legal pages still contain
placeholders pending confirmed team details and approved legal/privacy
content.

Admin read-only validation on 2026-12-14 covered the dashboard, user support,
privacy requests, listing moderation, duplicate candidates and appeals, report
and review queues, service moderation, configuration catalogs, profile and
password pages. Dashboard grants and queue/catalog states rendered. Empty
queues prevented decision-path checks; no account, privacy, moderation,
configuration, profile or password change was made. Thirteen admin routes had
no horizontal overflow at 320, 390, 768, 1024 and 1440 px; service moderation
was checked at the default viewport. One admin session unexpectedly redirected
to sign-in during account-menu inspection; a second sign-in and keyboard
sign-out succeeded, and the redirect's cause remains unknown. See the
[Web UI plan](./web-ui-plan.md#admin-portal-validation-record-2026-12-14) for
route-level evidence.

## Source references

- [PRD](./PRD.md)
- [Launch readiness](./launch-readiness.md)
- [Web UI plan](./web-ui-plan.md)
- [Architecture](./ARCHITECTURE.md)
- [API implementation status](./API.md#complete-api-implementation-status-by-role)
- [Database and migrations](./DATABASE.md)
- [Design system](./design-system.md)
