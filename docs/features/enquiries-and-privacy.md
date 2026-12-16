# Enquiries and privacy requirements

Requirements for contact reveal, lead handling, consent and privacy requests.
Current API implementation and known gaps are in the
[API documentation](../API.md#enquiries-and-contact-reveal).

## Contact reveal and enquiries

- **ENQ-01 — Hidden contact:** Do not return seller phone details on public
  listing reads.
- **ENQ-02 — Consent:** Before reveal, collect customer name and phone,
  optional email/message, and affirmative consent tied to the notice/version
  shown. Marketing consent is separate and optional.
- **ENQ-03 — Atomic reveal:** Validate and rate-limit the request, persist
  enquiry and consent evidence, then return the active seller's verified phone
  and WhatsApp link. Do not reveal contact if persistence fails.
- **ENQ-04 — Seller leads:** Sellers can see and update only their own enquiries
  and response status. Do not expose customer details to other sellers.
- **ENQ-05 — Notification:** Notify the seller of new enquiries; delivery,
  retry and failure behavior must be explicit. The API records email
  notification work transactionally and the worker retries delivery through
  Resend; customer contact details and messages are omitted from notification
  emails. Current implementation status is tracked in the API documentation.
- **ENQ-06 — Abuse controls:** Rate limit by IP and phone, suppress repeated
  enquiries within a defined window, and use CAPTCHA/OTP escalation when
  suspicious activity warrants it.
- **ENQ-07 — Analytics:** Record contact-reveal events without unnecessary
  personal data. Define a valid enquiry as an enquiry for a published listing
  that is not identified as spam or duplicate.

## Privacy and reports

- Explain enquiry and verification data purpose, access, retention and support
  contact before collection.
- Support applicable access, correction, deletion, consent-withdrawal and
  grievance requests. Define review/response ownership and retention exceptions.
- Retain data only for a documented legal/operational purpose. Do not delete
  audit or transactional records outside approved retention rules.
- Let customers report listings and suspected duplicates. Moderators can
  resolve reports; resolution does not automatically change the target unless
  a separate moderation decision is recorded.
- Treat consent copy, retention policy, deletion workflow and grievance
  information as release gates for real personal-data processing.

Public listing details provide a duplicate-report form for visitors and signed-in
users, with an optional description and guidance not to include personal
information. Reports enter the existing moderation queue; submission does not
automatically alter the listing. Local PostgreSQL/API integration validation
passed on 2026-12-16; browser validation remains outstanding.

The admin `/admin/moderation` workspace lists authorized reports with status
filters and supports reason-required resolution or dismissal. Resolving a report
does not modify its target. The API enforces the moderator's listing scope and
requires a global grant for non-listing targets. Local PostgreSQL/API
integration validation for reports and review moderation passed on 2026-12-16.
Read-only browser validation on 2026-12-14 loaded the Open reports queue and the
customer reviews queue; both showed empty states. Responsive overflow checks
passed on both routes at 320, 390, 768, 1024 and 1440 px. No resolution, dismissal
or review decision was submitted. Non-empty queue action and full keyboard
validation remain outstanding.

The API now supports authenticated privacy-request submission and personal
request tracking, plus an admin-session and `USER_SUPPORT`-protected queue. It
records request types and workflow status only; it does not execute data
access, correction, deletion or consent changes. Those operations remain
blocked on approved privacy, retention and legal policies.

The `/admin/privacy-requests` workspace provides a paginated, global-`USER_SUPPORT`-gated
queue with status filters and reason-required, audited status updates. It also
shows account identifiers and request timestamps only; it does not execute the
requested data operation. User account support is on a separate page. Browser
validation on 2026-12-14 loaded the queue with the disposable WEB-13 request,
updated its status from Open to In review and then Completed with test-only
reasons, and confirmed the Completed filter returned it. Responsive overflow
checks passed at 320, 390, 768, 1024 and 1440 px. The UI showed success for both
status updates. Keyboard, pagination with multiple pages and API/audit behavior
remain outstanding.

The account page links to `/account/privacy-requests`, where signed-in users
can submit a request type and review their own paginated request statuses and
timestamps. The web form collects no additional personal details and explains
that submission does not automatically carry out the requested action.
Requests use feature-owned server actions and the server-only API client;
the query cache is scoped to the signed-in user and cleared on sign-out.
Authenticated browser validation on 2026-12-14 loaded the page, confirmed all
five request types, the request-only notice and empty history, and verified
inline validation for an empty submission plus keyboard type selection. After
the empty-submit error appeared, selecting a request type cleared the validation
message. Responsive overflow checks passed at 320, 390, 768, 1024 and 1440 px.
An explicitly disposable `Access to data` request was submitted without
additional personal details. The success confirmation appeared, and the request
remained visible as Open after navigating away and reloading the page. Admin
testing then moved it through In review to Completed with test-only reasons.
After signing back in as the dealer, its personal history showed Completed and
the resolved timestamp. No data export, correction, deletion or consent change
was performed. The disposable request remains in the local demo account's
history; non-empty multi-page customer history remains unvalidated.

The shared public and protected footers link to `/privacy-policy` and
`/terms-and-conditions`. These localized pages are explicitly marked as
placeholders and do not describe final platform practices or terms. Publish
approved policy content only after the documented legal and privacy review;
the placeholders do not satisfy the real-data or public-launch release gate.

Enquiry abuse controls now include a five-per-phone rolling 24-hour limit and
24-hour suppression of repeated enquiries for the same listing and phone.
Suppressed repeats reuse the prior response without creating another lead or
seller notification. CAPTCHA escalation remains unimplemented.
Goods enquiries share that phone limit with property enquiries. The app schema
migration must be reapplied before the updated property enquiry query can run.
Goods contact and seller-inbox implementation still requires validation and
approved privacy, consent and retention policies before real-data use.

The listing detail web journey exposes an accessible consent dialog for visitor
and authenticated enquiries. It validates the name, canonical E.164 phone,
optional email/message, affirmative contact consent and separate marketing
choice before calling a feature-owned Next.js server action. Seller phone and
WhatsApp details render only after the API confirms and persists the enquiry.
The successful reveal presents the seller or dealer name, phone number and
call action together, with the existing WhatsApp action for property enquiries.
The updated success screen still needs browser and accessibility validation.
Localized loading, validation, rate-limit, unavailable and request-error states
are included. Field-level validation errors clear when the corresponding input
changes. The phone field explains the required international format before
submission, and name, phone and email input limits match the shared contract.
Browser validation on 2026-12-14 confirmed public seller contact stayed hidden;
empty submission showed required name, E.164 phone and consent errors; invalid
optional email was rejected; and editing fields cleared their validation
errors. Marketing opt-in remained independent and optional. The dialog stayed
open on Escape as specified by the shared dialog policy and closed with its
explicit Close button. Its layout had no horizontal overflow at 320, 390, 768,
1024 and 1440 px. A guest test used synthetic customer details on two published
listings owned by the supplied demo seller. Listing 0097 returned the unavailable
listing/contact message; listing 0098 returned a temporary-unavailability
message. Neither attempt revealed seller contact or created a lead, as confirmed
in the seller's empty enquiry inbox. Successful API response and contact reveal,
rate-limit behavior, authenticated-customer flow and non-empty seller lead
handling remain unvalidated. Use a listing whose seller's verified contact is
available; do not bypass phone verification or attach arbitrary real numbers to
demo users.

The seller web workspace at `/seller/enquiries` lists the authenticated seller's
own leads, links to the related public listing, and supports response status
updates. Phone and optional email are shown only in this seller-authenticated
view, matching the API's ownership scope. The supplied demo seller's empty inbox
loaded after two failed guest enquiries and showed no lead; non-empty lead
details, status updates, responsive review and API behavior remain outstanding.
The inbox query is invalidated after either a successful or failed update so
the server remains the source of truth after an ambiguous request outcome.

## MVP viewing requests

Authenticated customers may request 1–3 future time windows ending within the
next 30 days. Sellers can view requests for their own listings and confirm or
decline requests; only confirmation marks a viewing as confirmed. A request is
not a reservation or guarantee. Do not expose customer contact details or
collect a deposit through this workflow.

The API supports request creation, customer status tracking, seller queue
access and seller decisions using the existing `ViewingRequest` model.
Customers can cancel requested or confirmed requests and mark confirmed
viewings completed. Request, decision, cancellation and completion emails use
the transactional outbox and omit customer contact details. The customer UI
confirms before removing a time option from the request form. The customer and
seller request lists are invalidated after create or status actions settle, so
ambiguous request outcomes can be reconciled against the server.

## Acceptance outcomes

- Contact is never exposed before valid consent and successful enquiry
  persistence.
- Sellers can retrieve only leads for listings they own.
- Marketing opt-in is independent from contact consent.
- Privacy and report requests have an auditable status and resolution path.
- Retry or duplicate submissions do not create unintended repeated reveals or
  notifications.
