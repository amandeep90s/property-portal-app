# Services and growth requirements

MVP requirements for service providers and reviews, plus post-pilot growth
options. Current API behavior is in [API](../API.md); web status is in the
[Web UI plan](../web-ui-plan.md).

## Service providers

- Provider setup at `/provider/onboarding` shows the account's identity
  verification records and directs active providers to manage service drafts.
  Providers may prepare drafts before identity approval, but the API requires
  current verified identity at submission. The provider service list disables
  submission while identity is unverified, expired or still loading and links
  back to setup; the API remains authoritative. In development/test, providers
  can submit one permitted identity document to private R2 after verifying
  their phone. Production identity-document processing and approval remain
  gated by the documented legal/privacy and operational requirements.
- Providers create a profile, choose service categories, define service areas,
  describe offerings and optionally provide starting prices/photos when
  supported.
- Provider identity checks and moderation follow the same privacy/trust
  principles as seller verification: verification does not prove quality,
  licensing unless a specific check says so, or completed work.
- Customers discover providers by category and locality. Service listing
  filters allow typing and selecting a replacement after clearing the current
  value. The shared filter drawer is used at every viewport size, with a bottom
  drawer in compact viewports and a right-side drawer on desktop. Apply and
  clear actions remain visible while filter fields scroll. Providers manage
  only their own services and leads.
- Authentication and consent are required for service enquiries. Customers
  explicitly consent to share their profile name (when available) and verified
  email/phone with the provider; providers see only their own consented leads.
- Enquiries, consent, audit records, notifications and outbox records commit
  transactionally. Notifications omit customer contact details and messages.
- Services use UUID detail routes, active categories/localities and current
  verified identity for public visibility. Categories are product-managed by
  administrators with `CONFIGURATION` permission. No public service photos are
  supported yet; labeled placeholders must not imply real providers or work.

## Reviews

- Rating is 1–5; written text is optional.
- Support `USER`, `LISTING` and `SERVICE` review contexts.
- Require a matching recorded listing/service enquiry for the customer and
  target. Enforce one review per customer/target and prevent self-review.
- New reviews start pending; moderators approve, reject or hide with required
  reasons. Public reads and rating aggregates include approved reviews only and
  are scoped to the target.
- Public reviewer details are limited to public profile name/username.

## Monetization

- Listings remain free during the initial 90-day pilot.
- Consider featured listings, dealer subscriptions, provider promotions, lead
  credits and paid advertising only after demand and operating costs are
  validated and the founder approves. Free admin-assisted ticker placements
  are specified in [Header advertising](./advertising.md); paid self-service
  remains deferred.
- Identity verification is never pay-to-verify.
- Any paid feature requires approved plans/pricing, eligibility and entitlement
  behavior documented in [Payments and subscriptions](./payments-and-subscriptions.md).

## Pilot measures

Directional 90-day goals after launch, not automatic gates:

- 100 active listings.
- 20 active owner/dealer sellers with verified phone, current verified identity
  and at least one published listing. Dealer-business verification is not
  required.
- 50 valid enquiries, excluding spam or duplicates.

Record reporting windows, sources, owners and definitions before treating any
measure as a gate. Useful supporting measures include listing
completeness/freshness, discovery-to-detail/enquiry conversion, enquiry
quality, seller response, duplicate-review quality, moderation time, retention
and post-monetization revenue/refund behavior.

## Acceptance outcomes

- Only published services from active, eligible providers/categories/localities
  are public.
- Providers cannot access or mutate another provider's services or leads.
- Public review counts/averages reflect approved reviews only.
- Enquiries require explicit consent and do not leak contact details through
  notifications or unauthorized routes.
