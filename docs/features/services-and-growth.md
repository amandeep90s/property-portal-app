# Services and growth requirements

P1 and post-pilot requirements for service providers, reviews and
monetization. These are planned capabilities, not commitments to implement
before the P0 property marketplace pilot.

## Service providers (P1; API core implemented)

- Providers create a profile, select service categories, define service areas,
  describe offerings and optionally provide starting prices and photos.
- Provider identity checks and moderation use the same privacy and trust
  principles as seller verification.
- Customers can discover providers by category and locality.
- Providers can manage only their own profiles and services.

The API core now supports provider-owned service drafts, category/locality
discovery, provider submission and scoped admin moderation. Submission and
public visibility require a current verified identity; identity verification
approval remains subject to the existing legal/privacy gate. Service categories
are managed by administrators with global `CONFIGURATION` permission.
WEB-16 adds a paginated admin catalog workspace at `/admin/configuration` for
creating and editing service categories, including activation state. Category
management does not bypass the provider onboarding and identity requirements.
The web implementation now also adds `/provider/services` for authenticated
provider-owned service drafts, submission and archiving, and `/admin/services`
for scoped pending-service moderation. Public `/services` discovery includes
category and locality URL filters, and published service detail includes a
consented enquiry dialog. Provider service creation uses React Hook Form,
shared service contracts and localized price-type labels. The management page
provides searchable service-area selection, status-aware service cards and
loading, empty, error and retry states. Runtime/API validation remains
outstanding.
Authenticated customers can submit service enquiries after consenting to share
their profile name when available and verified contact details with the
provider. Providers can read their own consented leads, and a minimal email
notification is delivered through the outbox worker. The web app has a
paginated, read-only public service list at `/services`, UUID-based detail
pages, a protected `/provider/service-enquiries` inbox and provider service
draft management. The API remains responsible for public eligibility and
provider access. Provider onboarding and identity verification remain gated;
service photos and provider/service review workflows remain outstanding.
Authenticated API, responsive and browser validation remain outstanding.

## Reviews (P1; API implemented, UI pending)

- Rating is 1–5; written text is optional.
- Support `USER`, `LISTING` and `SERVICE` review contexts.
- Require a recorded enquiry matching the customer and review target; service
  reviews use the service-enquiry workflow above.
- Enforce one review per target per customer and prevent users from reviewing
  themselves.
- Moderate reviews and audit hide/reject decisions.
- Maintain aggregate ratings consistently with approved reviews only.

The API now implements authenticated submission for all three contexts and
public, paginated profile reads. Submission requires a matching recorded
enquiry and starts in moderation; public reads and rating aggregates include
approved reviews only. Public profile-review lists and provider/service review
workflows remain outstanding in the web UI.

The admin `/admin/moderation` workspace lists authorized reviews and supports
reason-required approval, rejection and hiding according to API transitions.
The API enforces city or global moderation scope and audits queue reads and
decisions. PostgreSQL/API, authenticated browser and responsive validation
remain outstanding.

The listing detail web page lets signed-in customers submit a 1–5 rating and
required written review for the listing. The API verifies the recorded enquiry,
enforces one review per customer and target, and returns a pending-moderation
status; the interface does not claim pending reviews are public. The API
currently has no public endpoint to read listing-context reviews, so the web
page does not display a listing review list or aggregate. The rating input uses
the shared editable star rating control, integrated with React Hook Form and
the same 1–5 validation contract. The web form requires non-empty written text
and limits it to 2,000 characters.

## Monetization (post-pilot)

- Listings remain free during the initial 90-day pilot.
- Consider featured listings, dealer subscriptions, provider promotions,
  lead credits and local advertising only after demand and operating costs are
  validated and the founder approves.
- Identity verification is never pay-to-verify. Plan and payment behavior,
  pricing hypotheses and decisions are documented separately in
  [Payments and subscriptions](./payments-and-subscriptions.md).

## Pilot measures

Working 90-day targets after pilot launch:

- 100 active listings.
- 20 onboarded owner/dealer sellers with at least one approved listing.
- 50 valid enquiries, excluding records identified as spam or duplicates.

These are directional goals, not automatic launch gates. Before using
supporting measures as success gates, agree their numerator, denominator,
reporting window, source, owner and target. Useful measures include listing
completeness/freshness, search-to-detail, enquiry conversion/quality, seller
response, duplicate-review quality, moderation time, retention and (after
monetization) revenue/refund rates.
