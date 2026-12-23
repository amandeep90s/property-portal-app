# Enquiries and privacy requirements

Requirements for contact reveal, seller leads, consent, viewing requests and
privacy requests. Current API behavior is in [API](../API.md); web status is in
the [Web UI plan](../web-ui-plan.md).

## Contact reveal and listing enquiries

- **ENQ-01 — Hidden contact:** Never return seller contact details on public
  listing reads.
- **ENQ-02 — Consent:** Before reveal collect customer name, canonical E.164
  phone, optional email/message, affirmative contact consent tied to the shown
  notice/version. Marketing opt-in is separate and optional.
- **ENQ-03 — Atomic reveal:** Validate, rate-limit and persist the enquiry and
  consent evidence before returning the active seller's verified phone and
  WhatsApp link. Do not reveal contact if persistence fails.
- **ENQ-04 — Seller leads:** Sellers see and update only their own enquiries
  and response statuses. Do not expose customer details to other sellers.
- **ENQ-05 — Notification:** Notify sellers through transactional outbox
  records and worker retries. Emails omit customer contact details and message
  text. Delivery failure/retry behavior must remain explicit.
- **ENQ-06 — Abuse controls:** Apply per-IP and per-phone limits and duplicate
  suppression. Current rules: five requests per IP per minute, five enquiries
  per phone per rolling 24 hours across property/goods, and 24-hour suppression
  for the same listing/phone returning the original response without a new
  lead/notification. CAPTCHA/OTP escalation remains future work.
- **ENQ-07 — Validity:** Record reveal events without unnecessary personal
  data. A valid enquiry targets a published listing and is not marked spam or a
  duplicate. Pricing/pilot reporting uses defined windows and owners.

## Privacy requests and reports

- Explain enquiry/verification data purpose, access, retention and support
  contact before collection.
- Support access, correction, deletion, consent-withdrawal and grievance
  requests through authenticated accounts. A request may include up to 2,000
  characters of context; warn users not to submit passwords, OTPs, government
  identifiers, financial details or document contents. Request tracking records
  type, context, status and the latest admin status reason, with transition
  audit history; status changes do not execute data operations until privacy,
  retention and legal policies are approved.
- Admin privacy-request updates require global `USER_SUPPORT`, a reason and
  audited transitions.
- Let visitors/customers report listing, review or service concerns and
  suspected duplicates. Reports enter moderation with an auditable resolution
  path; resolving a report does not automatically change the target.
- Retain data only for documented legal/operational purposes. Do not delete
  audit or transactional records outside approved retention rules.
- Treat consent copy/version, retention, deletion and grievance handling as
  release gates for real personal-data processing. Public policy pages remain
  placeholders until approved content is published.

## Viewing requests

- Authenticated customers may request one to three future viewing windows
  ending within 30 days. Requests are not reservations or guarantees.
- Sellers can view and confirm or decline requests for their own listings; only
  confirmation marks a viewing confirmed.
- Customers can cancel requested/confirmed requests or mark confirmed viewings
  completed.
- Do not expose customer contact details through viewing-request responses or
  collect deposits. Queue minimal listing/status email notifications through the
  transactional outbox.

## Acceptance outcomes

- Contact is never exposed before valid consent and successful persistence.
- Sellers retrieve only leads for their own listings.
- Marketing opt-in is independent of contact consent.
- Privacy and report requests have auditable status/resolution paths.
- Users can provide and track limited request context and see the latest status
  reason; support admins can review it and record a reason for each transition.
- Duplicate/retry submissions do not create unintended repeated reveals or
  notifications.
- Real personal-data processing remains disabled until approved policies and
  release gates are satisfied.
