# Launch readiness

The MVP is implemented in source but not ready for public launch. Local
disposable-database, automated test, lint, type-check and production-build
validation passed on 2026-12-23. Configured providers, deployment, browser
acceptance, legal/privacy and operational gates remain open.

## Release gates

- **Legal and privacy:** Obtain Indian legal/privacy review of consent,
  retention, deletion, grievance and policy content before real personal-data
  processing or public launch. Use synthetic data until approved.
- **Verification evidence:** Real identity/business evidence processing is
  disabled by default and requires the legal/privacy, access-control, retention
  and operational controls above. Seller authority declarations are recorded
  for each submission, but are not independent verification or proof of title
  or ownership.
- **Pilot operations:** Use a small deployment; document actual availability,
  cost, recovery capacity and incident ownership. Do not claim enterprise
  readiness without evidence.
- **Commercial:** Listings stay free during the pilot. Paid promotions,
  subscriptions, lead credits and payments require validated demand, approved
  pricing and operational readiness.
- **Change control:** Founder approval records scope changes and their cost,
  schedule, security and launch-date effects; it does not replace legal,
  security or operations approval.

## Decided scope

Approved baseline decisions:

- **Language:** Punjabi, English and Hindi for MVP core journeys.
- **Phone verification:** Admin-assisted manual verification for MVP; users
  submit an Indian mobile number and a global `USER_SUPPORT` admin verifies
  reachability outside the platform and approves/rejects. Automated
  WhatsApp/Firebase OTP is deferred.
- **Identity verification:** Manual administrator review of submitted identity
  documents is the intended production workflow before any future eKYC
  integration. This decision does not approve real-data processing; consent,
  dedicated production storage, retention, access, revocation and operational
  controls and their validation remain required.
- **Account deletion:** Delete the user's identity documents from private
  storage as part of account deletion. The current privacy-request workflow
  tracks requests only; account and document deletion, timing, backup handling
  and any legally required exceptions remain to be approved and implemented.
- **Geography:** Initial launch is Pathankot only. Punjab-wide product scope is
  future expansion; district-level browsing is excluded. The current Pathankot
  catalog is not proof of Punjab-wide coverage.
- **MVP scope:** Property marketplace, separate goods marketplace, local
  services, saved listings/searches and alerts, viewing requests and customer
  reviews. This expanded the 2026-12-07 baseline; formal change-control records
  and cost/schedule effects remain outstanding. Scope inclusion is not proof of
  completion or launch approval.
- **Readiness profile:** The pilot publishes no availability or performance SLA
  until measured and supported. Enterprise targets below are future goals, not
  current commitments.

## Non-functional targets

When operating at the enterprise profile, verify these with capacity tests and
restore exercises before claiming them:

| Area         | Target                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------- |
| Availability | 99.9% monthly for public search, detail and contact/enquiry APIs                             |
| Latency      | Search p95 ≤800 ms; other critical API p95 ≤500 ms; mobile LCP ≤2.5 s at p75                 |
| Capacity     | Realistic data at 2× forecast peak while meeting latency/error objectives                    |
| Recovery     | RPO ≤15 minutes, RTO ≤4 hours, proven by restore/failover exercises                          |
| Resilience   | Single instance/AZ failure does not lose committed data or take down all public read traffic |

For the pilot, document topology, SLIs/alerts, incident owner, backup/restore
evidence, rollback path and known limitations. Validate privacy-safe logs,
secret handling, authorization boundaries, dependency/container scans and
migration compatibility before release.

## Deployment baseline

Recommended production topology: one Indian AWS region (`ap-south-1` Mumbai,
with `ap-south-2` Hyderabad optional for DR) inside a VPC:

- ECS Fargate (or App Runner with VPC connector) behind an ALB for `apps/web`;
  `apps/api` and `apps/worker` in private subnets with no public ingress.
- Amazon RDS PostgreSQL + PostGIS, ElastiCache Redis and private Cloudflare R2
  storage for listing images and verification documents. The owner reports
  that the R2 bucket is private; validate its public-access configuration and
  evidence access isolation before processing real documents.
- `apps/web` calls `apps/api` over internal VPC DNS through `API_BASE_URL` and
  `AUTH_PROXY_SECRET`; only `apps/web` is public. Use a NAT Gateway with a
  static egress IP for future eKYC provider allowlisting.
- Deploy checked-in migrations, regenerate the Prisma client and build all
  workspaces per release. Configure Resend, Cloudflare R2, ingress/forwarded-
  header replacement, `TRUSTED_PROXIES` and Redis-backed rate limits.

A hardened single-region VPS/Docker Compose deployment may be used only for a
closed synthetic-data pilot; move to the managed topology before real personal
data or eKYC. Splitting `apps/web` onto Vercel with a public API adds
cross-cloud latency and exposes `apps/api` publicly, so it is not recommended.

## Planned development work

Direct public media delivery and separation of listing uploads from verification
evidence are tracked as pending task DEV-01 in the
[development plan](./development-plan.md). The current private-bucket,
signed-URL flow remains the baseline until that work is implemented and
validated; this follow-on is not a current launch blocker.

Prepare eKYC without re-architecting: keep data/logs/backups in Indian regions;
allowlist a static egress IP and route eKYC callbacks through a dedicated signed
webhook path; validate R2 encryption, key controls, private access and
appropriate retention lifecycle rules for verification storage; redact KYC
identifiers from logs; process async eKYC events through the idempotent
outbox/worker; share rate limits through Redis.
Before enabling real eKYC or personal data, complete Multi-AZ RDS with tested
backup/restore, WAF and legal/privacy approval.

## Open blockers and confirmations

| Priority | Blocker / confirmation                            | Required resolution                                                                                                                                                             |
| -------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0       | Legal/privacy approval not recorded               | Approve consent/version, purpose, access, retention, deletion, grievance and policies                                                                                           |
| P0       | Verification evidence processing disabled         | Complete legal/privacy and evidence controls before enabling review workflows                                                                                                   |
| P0       | Listing-image R2 smoke validation incomplete      | Finish cover/gallery/moderator, negative-config and bucket-privacy checks in [local setup](./development/cloudflare-r2-local-setup.md); upload/delete and live SDK smoke passed |
| P0       | Pathankot catalog/inventory validation incomplete | Reconcile public/admin catalogs and verify URL state, keyboard and disclosure rules                                                                                             |
| P0       | Target migrations/deployment not validated        | Deploy migrations, regenerate client and run configured-environment validation                                                                                                  |
| P0       | Pilot operational evidence missing                | Document SLIs/alerts, backup/restore result, rollback and incident owner                                                                                                        |
| MVP      | Redis/trusted ingress not configured              | Configure shared rate-limit storage and one-IP ingress forwarding policy                                                                                                        |
| MVP      | Resend validated; storage checks remain           | Verify email retry/timeout handling and private R2/verification storage in configured environments                                                                              |
| MVP      | Browser/authenticated acceptance incomplete       | Validate responsive, keyboard, locale, empty/error and role mutation journeys                                                                                                   |

Founder/product confirmations still needed: catalog/inventory owner and fresh
supply, launch date after gates close, incident/support ownership, formal scope
change-control record, and approved real team/company/policy content. External
confirmations needed: Cloudflare R2 bucket/API token, separate
verification-document storage, Redis, PostgreSQL topology and restore process,
ingress/TLS/trusted-proxy setup, and whether the public contact form may be
enabled for launch. Its configured inbox is set in the local API environment.
Content still using placeholders:
privacy/terms, team profiles, testimonials and draft about/company copy.

Deferred/excluded: automated OTP providers, customer safety/content report
workflows, post-pilot payments/subscriptions/credits, district-level discovery,
public enterprise SLA claims and unapproved Punjab-wide expansion.

## Validation record

Local validation on 2026-12-23 passed workspace lint, type-check and production
build (62 static pages), plus:

- API: 57 suites / 246 tests (245 passed, 1 opt-in live R2 smoke skipped) on a
  fresh disposable migrated database, including 23 PostgreSQL integration suites
  and concurrent manual phone-verification coverage.
- Worker: 19/19 tests.
- Database: 12/12 tests; master/demo/admin seed checks and disposable DB
  inspection passed separately.
- API client: 8/8 tests.

These checks cover checked-in source and migrations locally only. They do not
replace configured-provider, object-storage, Redis/ingress, deployment,
authenticated browser, legal/privacy or operational validation.

On 2026-12-23 the opt-in live R2 smoke test passed against the dedicated local
development bucket: upload, 60-second signed GET with `image/jpeg` inline and
`private, no-store` headers, deletion and subsequent 404, with cleanup. Manual
seller-draft upload and delete were also confirmed in the running app. Remaining
manual checklist items (cover/ordering/revision/audit, public and moderator
galleries, negative configuration behavior and Cloudflare bucket-privacy
confirmation) have not yet been recorded. No live Resend/S3/Redis validation was
performed.

## Delivery sequence

1. **Integration:** deploy checked-in migrations to target environments,
   regenerate clients, configure database/Redis/storage/email/ingress and
   validate the API integration suite against configured staging.
2. **Acceptance:** complete responsive, keyboard, localization and authenticated
   browser journeys for property, goods, services, saved items, viewing requests
   and reviews; validate moderation and admin workflows with non-empty data.
3. **Legal/privacy gate:** approve policies, consent copy/version, retention,
   deletion and grievance handling; replace placeholder content; enable real
   evidence/contact behavior only after approval.
4. **Pilot operations:** document topology, SLIs/alerts, backup/restore,
   rollback and incident ownership; load an approved Pathankot catalog and
   measured inventory; launch gradually and monitor enquiry quality, duplicates
   and support load.

## Related documents

- [PRD](./PRD.md)
- [Architecture](./ARCHITECTURE.md)
- [API](./API.md)
- [Database](./DATABASE.md)
- [Web UI plan](./web-ui-plan.md)
- [Cloudflare R2 local setup](./development/cloudflare-r2-local-setup.md)
- [Feature requirements](./README.md#product)
