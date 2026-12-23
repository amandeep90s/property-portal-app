# Services and growth requirements

MVP requirements for service providers and reviews, plus post-pilot
requirements for monetization. MVP scope inclusion does not mean these
workflows are complete or launch-ready.

## Service providers (MVP; API core implemented)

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
WEB-16 adds separate paginated catalog pages at
`/admin/configuration/property-types`, `/admin/configuration/localities` and
`/admin/configuration/service-categories`. Each page presents its records in a
table and uses a large dialog for creation and editing. Catalog records are
deactivated rather than deleted, with confirmation before deactivation.
Property types and service categories require global configuration access;
locality results remain scoped by the API. Category management does not imply
that provider onboarding or enquiry submission are fully validated in the web
app.
Read-only browser validation on 2026-12-14 loaded active records on all three
catalog pages; responsive overflow checks passed at 320, 390, 768, 1024 and
1440 px. Catalog edits and deactivation remain unvalidated.
The local master seed supplies active home-service categories covering
construction, repairs, installations and household services for the provider
form and public filters. Re-running it restores the seeded names and active
status while preserving category IDs and unrelated categories.
The demo seed separately creates verified and unverified demo service-provider accounts and
24 published synthetic services for the verified provider, so public discovery
can be tested locally without creating production-like marketplace data.
The web implementation now also adds `/provider/services` for authenticated
provider-owned service drafts, submission and archiving, and `/admin/services`
for scoped pending-service moderation. The admin queue is paginated and shown
in a table; a service detail dialog exposes the submitted details and supports
publishing or rejection with a required reason. Public `/services` discovery
includes searchable category and locality combobox filters, and published
service detail includes a consented enquiry dialog. The admin service
moderation queue loaded its empty state at the default viewport on 2026-12-14;
no service decision was available. Provider mutation/API and service moderation
action validation remain outstanding.
Authenticated customers can submit service enquiries after consenting to share
their profile name when available and verified contact details with the
provider. Providers can read their own consented leads, and a minimal email
notification is delivered through the outbox worker. Customer-facing service
photos remain deferred. At the owner's request, public service search cards,
detail pages and homepage cards use a shared, locally authored workbench SVG
placeholder with a visible localized illustration caption and accessible
description. The current public contracts contain no service photo URLs;
the artwork does not depict a real provider or completed project.
Public service results use one column by default, two at `md`, three at `lg`
and four at `xl`, with category labels wrapping inside each card.
The web app now has a paginated, read-only public service list at `/services`
with URL-backed category/locality filters and a clear-filters action, UUID
detail pages with consented enquiries and approved reviews, provider-owned
service draft management at `/provider/services` with a paginated table,
large create/edit dialogs, a service details dialog and archive confirmation,
and a protected `/provider/service-enquiries` inbox.
Public filters now use shared React Hook Form comboboxes and nuqs draft/apply
state. Apply and Clear push URL history, reset the page and refresh server
results with non-shallow navigation. Back/forward restore applied selections;
controls show a pending state during server navigation. Runtime history,
responsive and keyboard validation of this migration remain outstanding.
Closing a service form clears its previous errors and locality search; reopening
it initializes the form for the selected service or a new draft.
Service enquiry dialogs reset on close and remain open while submitting.
The API remains responsible for public eligibility and provider access.
The new `/provider/onboarding` route shows the signed-in provider's capability
and identity-verification status. It is read-only: identity evidence submission
and approval remain gated, and the API remains authoritative for whether an
identity record is current and eligible for service publication. Service
photos remain deferred. Authenticated API, responsive and browser validation
remain outstanding.

## Reviews (MVP; API implemented, UI validation pending)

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
approved reviews only. Public listing details and seller profiles display
approved reviews with approved-only rating summaries. Service detail pages
display their own paginated approved reviews and service-specific average/count
through `GET /services/:serviceId/reviews`. Customers can submit a service
rating with optional written feedback after a recorded, consented enquiry.
Broader provider workflows remain outstanding.

The admin `/admin/moderation` workspace lists authorized reviews and supports
reason-required approval, rejection and hiding according to API transitions.
The API enforces city or global moderation scope and audits queue reads and
decisions. Local PostgreSQL/API integration validation passed on 2026-12-16;
authenticated browser and responsive validation remain outstanding.

The listing detail web page lets signed-in customers submit a 1–5 rating and
optional written review for the listing. Service detail pages provide the same
submission flow for service enquiries. The API verifies the recorded enquiry,
enforces one review per customer and target, and returns a pending-moderation
status; the interface does not claim pending reviews are public. Listing detail
pages display approved listing reviews with a paginated feed and approved-only
aggregate. Public seller profiles display approved reviews across their review
contexts, labeling seller, property and service reviews separately. They also
provide a `USER`-context review form addressed by profile username. The API
requires a recorded property enquiry or consented service enquiry involving
that person, prevents self-review, and keeps submitted reviews pending until
moderation.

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
- 20 active owner/dealer sellers with a verified phone, a current verified
  identity and at least one current published listing. Dealer-business
  verification is not required for this measure.
- 50 valid enquiries, excluding records identified as spam or duplicates.

These are directional goals, not automatic launch gates. Before using
the checked-seller measure as a success gate, note that the dashboard reports a
current point-in-time count rather than a 90-day cumulative total. Agree
reporting windows, sources, owners and targets for other supporting measures.
Useful measures include listing completeness/freshness, search-to-detail,
enquiry conversion/quality, seller response, duplicate-review quality,
moderation time, retention and (after monetization) revenue/refund rates.
