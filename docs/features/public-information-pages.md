# Public information pages

Requirements for public home, about, FAQ, contact and team pages. These are P1
where not approved for launch; current web status is in the
[Web UI plan](../web-ui-plan.md).

## Home and about

- The home page is a localized marketplace landing page with search entry to
  `/listings`, links to property/goods/service discovery, current public
  inventory sections and clear calls to action. It must not invent inventory,
  photos, metrics or trust claims.
- Home search passes purpose, property type and locality (with Pathankot
  defaults) to property discovery. Legacy root filter URLs redirect to
  `/listings` preserving filter values, including explicit empty locations.
- Featured selections are newest eligible public items, never paid placement,
  endorsement or a new trust check unless explicitly approved later.
- Missing photos use clearly labeled local illustrations, not fake listing
  photos. Eligible real photos take precedence.
- `/about` may present company vision/mission/approach only as approved copy.
  Clearly label draft/placeholder content until confirmed.

## Header advertising ticker

The shared public header includes an admin-managed, free sponsored ticker.
Administrators with global Configuration access create localized text campaigns,
set destination and display dates, and can pause, resume or cancel them. Only
scheduled campaigns inside their date window are public. The ticker supports
pause, keyboard access and reduced motion and is hidden when there are no
eligible campaigns. No payment or advertiser self-service is enabled. See
[Header advertising](./advertising.md).

## FAQ

- Explain available search filters/sorting, consented contact reveal, listing
  moderation, seller identity/business checks and the required per-listing
  owner/permission declaration. State that the portal does not verify ownership
  or advertising authority and customers should check directly with sellers.
- Describe public location/contact privacy and the status-only privacy-request
  workflow.
- Keep answers consistent with implemented behavior in Punjabi, English and
  Hindi; never imply checks guarantee suitability or ownership.

## Contact form

- Public `/contact` has name, email and message fields plus an optional contact
  number validated by shared contracts and sent through the rate-limited API to
  a configured admin inbox. Contact numbers use canonical E.164 format when
  provided.
- Success is shown only after the email provider accepts the message. Delivery
  is disabled unless explicitly enabled after privacy/legal approval and inbox
  configuration. Missing/unavailable configuration returns an unavailable state,
  never success-shaped feedback.
- The configured local environment has contact delivery enabled, and a
  successful Resend delivery was confirmed on 2026-12-25. New environments
  retain the disabled-by-default setting until their approval and inbox
  configuration are complete.
- Preserve recoverable values on failure and allow checking availability again
  without clearing them. Explain that details are sent to support and warn
  against sensitive information.
- Contact messages are sent synchronously and are not stored or retried by the
  application; timeout outcomes can be uncertain.

## Team overview

- Provide one public team page. Until approved real details exist, present
  clearly labeled example profiles with generic placeholders. Do not present
  sample names, roles, photos or credentials as facts.

## Agent and dealer directory

- Public `/dealers` lists active public profiles with the `DEALER`
  capability, using a paginated API read. Each entry links to the existing
  public seller profile and shows only profile name, optional business details,
  city/state and optional bio. It displays **Identity Verified** only when the
  account's phone is verified and current identity verification is verified
  and unexpired.
- Do not expose contact details or verification evidence, or describe a dealer
  capability as identity, business or listing verification. The identity badge
  does not indicate dealer-business verification or listing authority.

## Legal information and grievance redressal

- `/privacy-policy`, `/terms-and-conditions` and `/grievance-redressal` use a
  shared, localized legal page structure. Placeholder copy must remain clearly
  marked until reviewed and approved content is ready.
- Grievance redressal content must not invent the legal entity, officer,
  contact details or complaint timelines. Publish those details only after
  legal and operational review.

## Acceptance outcomes

- Public pages link from shared navigation/footer where applicable and render
  in Punjabi, English and Hindi.
- Home search hands off correctly to `/listings`; legacy filters are preserved.
- Placeholder illustrations/team/testimonial content are visibly labeled and
  never imply real photos, endorsements or credentials.
- Contact validation, failure retention, unavailable recheck and provider
  acceptance work without claiming confirmed inbox delivery.
- Pages remain responsive, accessible and localized in Punjabi, English and Hindi.
