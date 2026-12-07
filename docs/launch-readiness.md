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
- **Scope:** P0 property marketplace is the pilot baseline. P1 services,
  reviews, saved features and viewings do not block pilot unless approved via
  change control.
- **Change control:** Founder is the product decision-maker. Record scope,
  cost, security and launch-date effects before changing the approved baseline.
  Founder approval does not replace legal, security or operations approval.

## Open decisions

Resolve these through change control before treating them as acceptance
criteria:

| Topic             | Decision required                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- |
| Language scope    | MVP scope lists English, Hindi and Punjabi; P0 lists Punjabi/English core journeys. Confirm Hindi's release priority. |
| OTP fallback      | Meta WhatsApp is selected; decide what happens when WhatsApp is unavailable or the user cannot receive it.            |
| Pilot data        | State whether the pilot is private/synthetic-only or may process real personal data, and record approval evidence.    |
| Readiness profile | Define pilot performance/recovery targets separately from enterprise SLO targets.                                     |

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
