# Launch readiness requirements

## Release gates

- **Legal and privacy:** Before real verification-document processing or
  public launch with personal data, obtain the required Indian legal/privacy
  review of consent, retention, deletion and grievance policies. Use synthetic
  data until approval. Verification is not proof of title or ownership.
- **Pilot:** Use a small deployment and document actual availability, cost and
  recovery limits. Do not claim enterprise readiness without evidence.
- **Commercial:** Listings remain free during the pilot. Paid products need
  local demand/cost validation and founder approval.
- **Scope:** The current MVP scope includes the property marketplace, the
  separate goods marketplace, local services, saved listings/searches and
  alerts, viewing requests, and customer reviews. This expands the
  founder-approved 2026-12-07 P0 baseline; record the approval and cost,
  schedule, security and launch-date effects through change control. Scope
  inclusion does not mean implementation or launch readiness.
- **Change control:** Founder is the product decision-maker. Record scope,
  cost, security and launch-date effects before changing the approved baseline.
  Founder approval does not replace legal, security or operations approval.

## Decided scope

The following decisions were approved on 2026-12-07, except phone verification,
which was updated on 2026-12-08:

| Topic              | Decision                                                                                                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language scope     | The initial MVP pilot supports Punjabi, English and Hindi. Core journeys must be available in all three languages.                                                                                                                                            |
| Phone verification | MVP uses admin-assisted manual phone verification (no Firebase/WhatsApp OTP). Users submit an Indian mobile number; a global USER_SUPPORT admin verifies by phone/WhatsApp outside the platform and approves/rejects. Automated OTP is deferred.              |
| Pilot data         | The pilot may process real personal data. This does not replace the legal/privacy release gate: required consent, retention, deletion and grievance evidence must be reviewed and recorded before real-data processing or public launch.                      |
| Readiness profile  | The pilot will not publish a public availability or performance SLA. Operators must measure and document actual availability, latency and recovery behavior during the small pilot. Enterprise targets remain the future profile once evidence supports them. |

Until the real-data approval evidence is recorded, this table is a product
decision, not approval to enable the corresponding production behavior.

On 2026-12-09, the founder approved Punjab-wide product scope, retained
Pathankot as the current default search location and excluded district-level
browsing. The existing Pathankot-focused development catalog does not satisfy
Punjab-wide geographic coverage. Completing the catalog and assessing its
associated cost, operational readiness and launch-date impacts remain
outstanding for broader geographic expansion. The PRD sets Pathankot as the
initial launch and treats wider Punjab location coverage as future expansion,
not an initial launch gate. This approval does not supersede the legal,
privacy, security or operational release gates.

On 2026-12-14, the requested MVP scope was expanded to include the separate
goods marketplace, local services, saved listings/searches and alerts, viewing
requests, and customer reviews. This scope update does not imply that these
features are implemented or launch-ready. The founder change-control record
and its cost, schedule, security and launch-date assessment remain to be
recorded; all existing legal, privacy, security and operational release gates
still apply.

## Non-functional targets

Targets below apply to the enterprise profile unless a pilot target is
explicitly agreed. They are not a public SLA until measured and operationally
supported.

| Area         | Enterprise target                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Availability | 99.9% monthly for public search, listing detail and contact/enquiry APIs.                                           |
| Latency      | Search API p95 ≤800 ms; other critical API p95 ≤500 ms; mobile LCP ≤2.5 seconds at p75 under agreed capacity tests. |
| Capacity     | Test realistic data at 2× forecast peak traffic while meeting latency and error-rate objectives.                    |
| Recovery     | Database RPO ≤15 minutes and RTO ≤4 hours, proven through restore/failover exercises.                               |
| Resilience   | A single instance or availability-zone failure must not lose committed data or take down all public read traffic.   |

For the selected pilot profile, document actual topology, SLI/alert thresholds,
incident owner, backup/restore result, rollback path and known limitations.
Validate privacy-safe logs, secret handling, authorization boundaries,
dependency/container scans and migration compatibility before release.

## Validation evidence

Local validation on 2026-12-16 passed workspace lint, type-check and production
build, plus 57 API suites (234 tests, including 23 PostgreSQL integration
suites on a fresh disposable migrated database), 19 worker tests and 20
database/API-client tests. On 2026-12-23, finalizing manual phone verification
reset the disposable local API database and applied all four migrations from
scratch, passed 57 API suites (241 tests, including concurrent duplicate-phone
submission coverage), workspace lint, type-check and production build, 19
worker tests and 20 database/API-client tests. Prisma migration status was
confirmed up to date. The current
checkout has no web test suite; the former web tests were removed in commit
`7aa8aaf`. These results validate the checked-in source and migrations locally
only. They do not close configured-provider, object-storage, Redis/ingress,
target-environment deployment, authenticated browser acceptance, legal/privacy
or operational release gates recorded in
[MVP pending work](./MVP_PENDING_DEVELOPMENT_CONFIRMATIONS_BLOCKERS.md).
