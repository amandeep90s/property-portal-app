# Web UI plan

Status tracker and delivery plan for `apps/web`. Feature behavior and
acceptance outcomes live in the [feature documents](./README.md); this file
records web implementation status. Current as of 2026-12-24.

## Status definitions

- **Not started:** no usable workflow exists.
- **In progress:** implementation exists but acceptance outcomes or validation
  are incomplete.
- **Blocked:** depends on a named unresolved gate.
- **Complete:** documented acceptance outcomes, tests and docs are satisfied.
- **Deferred:** intentionally outside the current pilot.

Update the relevant row in the same change that completes a feature. A
rendered or empty-state check alone does not satisfy mutation, responsive,
keyboard, localization or legal-content acceptance.

## Roles

- **Visitor:** browse eligible public listings, seller profiles, goods and
  services; report suspected duplicate listings.
- **Customer:** registered account; manages profile, saved items/searches,
  enquiries, viewing requests, reviews and privacy requests.
- **Owner/dealer:** customer with `OWNER`/`DEALER` capability; manages listing
  drafts, lifecycle, leads and duplicate appeals. Dealer-business checks remain
  separate from listing authority.
- **Service provider:** account with `SERVICE_PROVIDER` capability; manages
  service drafts and consented leads.
- **Administrator:** separate password + email-code session with grant-aware
  navigation. `USER_SUPPORT`, `LISTING_MODERATION`, `SELLER_VERIFICATION`,
  `PRIVACY_REVIEW`, `BILLING`, `CONFIGURATION` and `AUDIT_READ` remain enforced
  by the API; city-scoped grants never authorize global-only actions.

## Route and feature status

| ID     | Feature                                                        | Priority | Status      | Key paths / remaining work                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------ | -------------------------------------------------------------- | -------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WEB-01 | Registration, email verification, sign-in/out, password reset  | P0       | Complete    | `/register`, `/login`, verification/reset flows, cookie-backed session and logout                                                                                                                                                                                                                                                                                                                                                                    |
| WEB-02 | Landing and public property discovery                          | P0       | In progress | `/`, `/listings`, `/goods`, `/services`; shared filters now use bottom drawers on compact viewports and right-side drawers on desktop; cleared filters accept replacement text with exact-match priority; unavailable-locality guidance opens from a label info icon; API-down and recovery verified; complete locale, keyboard and viewport acceptance outstanding                                                                                  |
| WEB-03 | Listing detail, gallery and public seller profile              | P0       | In progress | `/listings/:slug`, `/dealers/:username`; seller-scoped inventory and conditional verification badge; 390px owner profile in dark theme and 768px detail checked 2026-12-29; user reports photo listings work, while seeded detail pages inspected here had no photos; multi-photo and failure/recovery acceptance remain outstanding                                                                                                                 |
| WEB-04 | Account profile, capabilities and settings                     | P0       | In progress | `/account`, `/account/settings`, `/account/mobile-verification`; phone flow centralized; seller avatar upload/removal added; profile/capability mutations and broader validation outstanding                                                                                                                                                                                                                                                         |
| WEB-05 | Saved listings and saved searches/alerts                       | MVP      | In progress | `/saved-listings`, `/saved-searches`; listing results show an image-overlay save icon only to signed-in customers with a localized tooltip; saved cards use an image-overlay remove icon with confirmation and retain the circular detail link; saved searches use a compact create prompt and responsive card grid; complete authenticated/runtime validation and digest delivery                                                                   |
| WEB-06 | Consented listing enquiry and contact reveal                   | P0       | Complete    | Listing detail dialog exposes required customer fields and consent separately from optional marketing; authenticated demo reveal and per-IP browser limit response verified; API tests cover customer association, consent validation, duplicate suppression and per-phone limiting                                                                                                                                                                  |
| WEB-07 | Seller onboarding, manual phone verification and status        | P0       | In progress | `/seller/onboarding`, `/account/mobile-verification`; seller setup now shares property workflow navigation and clearer verification panels; phone submission is centralized; browser validation outstanding                                                                                                                                                                                                                                          |
| WEB-08 | Seller listing drafts, property details, photos and authority  | P0       | In progress | `/seller/listings/drafts`, new/edit; editor uses a focused form canvas with a separate photo workspace and required owner/permission declaration on submission; responsive review remains                                                                                                                                                                                                                                                            |
| WEB-09 | Listing submission, moderation feedback and lifecycle          | P0       | In progress | `/seller/listings/...` lifecycle cards and workflow navigation share the protected editorial hierarchy; seller lists now include owner-scoped cover previews, listing references, search, sort and exact totals; running-browser acceptance remains                                                                                                                                                                                                  |
| WEB-10 | Seller enquiry inbox and response status                       | P0       | In progress | `/seller/enquiries`, `/seller/goods-enquiries` now use consistent lead cards with contact and response controls separated by rules rather than nested panels; validate mutations and responsive states                                                                                                                                                                                                                                               |
| WEB-11 | Viewing request creation, tracking and seller decisions        | MVP      | In progress | `/viewing-requests`, `/seller/viewing-requests`; seller request cards align with the shared workflow canvas and status/time hierarchy; complete keyboard and mutation validation                                                                                                                                                                                                                                                                     |
| WEB-12 | Customer reviews and duplicate listing reports                 | MVP / P1 | In progress | Listing/service/seller review flows and duplicate-report form; complete runtime/browser validation                                                                                                                                                                                                                                                                                                                                                   |
| WEB-13 | Privacy request submission and personal tracking               | P0       | In progress | `/account/privacy-requests`; form and request history use a responsive split layout with clear request status and update details; status handling remains manual                                                                                                                                                                                                                                                                                     |
| WEB-14 | Admin sign-in, profile, password and grant-aware shell         | P0       | In progress | `/admin/login`, `/admin/profile`, `/admin/change-password`; grant-aware shell and session monitor implemented; full password-change and session browser validation remain                                                                                                                                                                                                                                                                            |
| WEB-15 | Admin support dashboard, user status and privacy queue         | P0       | In progress | `/admin`, `/admin/support`, `/admin/privacy-requests`; synthetic account and privacy mutations verified; populated pagination and remaining responsive/keyboard checks outstanding                                                                                                                                                                                                                                                                   |
| WEB-16 | Admin catalog configuration                                    | MVP      | In progress | `/admin/configuration/...`; synthetic catalog create/edit verified and package-backed city selection checked; city-only admin browser and deactivation validation remain                                                                                                                                                                                                                                                                             |
| WEB-17 | Identity, dealer-business and listing-authority review         | P0       | In progress | `/admin/verifications` and seller/provider identity upload; responsive casework cards refined; production evidence/approval controls, legal/privacy gates and end-to-end validation outstanding                                                                                                                                                                                                                                                      |
| WEB-18 | Admin listing moderation and gallery                           | P0       | In progress | `/admin/listings`; synthetic rejection and missing-photo safeguards verified; live stored-photo gallery and successful publication validation deferred                                                                                                                                                                                                                                                                                               |
| WEB-19 | Admin duplicate candidate and seller-appeal review             | P0       | Complete    | `/admin/duplicates/candidates`, `/admin/duplicates/appeals`; synthetic duplicate and appeal decisions verified with reasons and confirmation                                                                                                                                                                                                                                                                                                         |
| WEB-20 | Admin reports and review moderation                            | MVP / P1 | Complete    | `/admin/moderation/reports`, `/admin/moderation/reviews`; synthetic report and review decisions verified with reasons and confirmation                                                                                                                                                                                                                                                                                                               |
| WEB-21 | Public service discovery, details, enquiries and reviews       | MVP      | In progress | `/services`, `/services/:id`; service discovery now has a bounded initial data wait and localized retry state; confirm the route recovers from stalled API data and complete runtime/browser validation                                                                                                                                                                                                                                              |
| WEB-22 | Provider onboarding, service drafts, submission and lead inbox | MVP      | In progress | `/provider/onboarding` explains identity status and links to services; `/provider/services` allows drafts but disables review submission until identity is current; mutation and lead acceptance remain                                                                                                                                                                                                                                              |
| WEB-23 | Payments, subscriptions, promotions and lead credits           | Post     | Deferred    | Requires approved commercial policy, provider and operational readiness                                                                                                                                                                                                                                                                                                                                                                              |
| WEB-24 | Responsive header, language switcher and theme control         | P0       | Complete    | Localized Punjabi/English/Hindi switching, light/dark/system theme, mobile menus                                                                                                                                                                                                                                                                                                                                                                     |
| WEB-25 | Cross-route visual design refresh                              | P0       | In progress | Theme-aware Grihzo logos are in public header/footer, auth and workspace chrome; favicon, Apple touch and Android icon variants are registered in root metadata; homepage, public property/goods/service, information and auth pages use editorial layouts; seller workflows and admin dashboard, support, moderation, duplicate-review and catalog pages now share refined protected canvases; route/theme/accessibility review remains outstanding |
| WEB-26 | Protected workspace sidebar and post-login dashboard           | P0       | In progress | Dashboard moved to feature; role-gated seller navigation foregrounds property, leads and goods workflows; dashboard quick actions and seller data panels are restyled; exact totals need API support; responsive/browser validation remains                                                                                                                                                                                                          |
| WEB-27 | Shared footer and public legal placeholder pages               | P0       | In progress | `/privacy-policy`, `/terms-and-conditions`, `/grievance-redressal`; shared localized placeholder structure and footer links; approved content is a release gate                                                                                                                                                                                                                                                                                      |
| WEB-28 | Account menu, settings and password change                     | P0       | In progress | Protected account menu and password page; complete responsive/password-change validation                                                                                                                                                                                                                                                                                                                                                             |
| WEB-29 | Separate goods marketplace                                     | MVP      | In progress | `/goods`; seller draft editor supports private photo upload, cover selection and removal; public goods cards/details show eligible signed photos with placeholders when none are available; seller draft, review and lifecycle lists now have search, sort and exact totals; full browser acceptance remains                                                                                                                                         |
| WEB-30 | About, FAQ, contact and team pages                             | P1       | In progress | `/about`, `/faq`, `/contact`, `/team`; contact form includes an optional E.164 contact number passed through the shared contract and support email; successful Resend delivery confirmed 2026-12-25; content/release approval and browser validation remain outstanding                                                                                                                                                                              |
| WEB-31 | Admin property-enquiry details                                 | P0       | In progress | `/admin/enquiries` presents consented customer-to-seller connections in a responsive casework list; migration, authorization/consent and responsive validation outstanding                                                                                                                                                                                                                                                                           |
| WEB-32 | Public agent and dealer directory                              | P1       | In progress | `/dealers`; paginated active dealer profiles use editorial cards, branded initials avatars and a conditional identity badge for verified phone + current identity document; reduced-motion-aware pointer depth and loading/error/empty states; browser and API validation outstanding                                                                                                                                                                |
| WEB-33 | Admin-managed free header advertising                          | MVP      | In progress | `/admin/advertisements`; global Configuration admins schedule localized free text campaigns, choose same/new-tab destination behavior, edit and pause/resume/cancel/delete campaigns, and the public ticker displays only campaigns inside their date window; runtime and browser acceptance outstanding                                                                                                                                             |

WEB-30's public pages remain follow-on scope where not approved for launch.
Contact delivery remains disabled by default in new environments; the
configured local environment is enabled and Resend acceptance was confirmed on
2026-12-25.

The requested admin identity-review workflow remains under WEB-17. Its portal
and scoped API support review, rejection and disabled-by-default synthetic-data
approval. Production manual approval before future eKYC is the intended
direction, but the safeguards in [Accounts and trust](./features/accounts-and-trust.md)
and validation remain outstanding. WEB-31's consent and access boundaries are in
[Enquiries and privacy](./features/enquiries-and-privacy.md). Neither item is
approved for real-data processing by this plan; existing launch gates and
change control still apply.

## Header advertising ticker

The public header includes an admin-managed free campaign ticker with localized
links, pause control and reduced-motion support. It is mounted in the shared
public layout so client-side route changes retain its animation. Paid campaigns
and advertiser self-service remain deferred.

## Viewport navigation feedback

The root layout shows a thin semantic-token progress line along the top edge
while an internal link changes the route or query. It clears after the App
Router reports the new URL, supports reduced-motion preferences, and has a
timeout fallback for interrupted navigation.

## Marketplace card interaction

Public goods and service cards share the property card’s border and title
hover treatments on the homepage and discovery pages. Titles and circular
arrow links open the detail page, with visible keyboard focus outlines.
The remaining card surface is not clickable.

## Current focus

The active item is **WEB-02 — landing and public property discovery**. The
search UI and URL-backed filters already exist, and the remaining work is
acceptance validation rather than a new provider, legal decision or evidence
workflow. Validate keyboard operation and API failure/retry behavior across the
landing and listings routes, including localized copy and mobile layouts.
Record fixes and evidence here; keep the route In progress until the full
documented discovery acceptance is satisfied.

After WEB-02, continue with WEB-03 gallery and error-flow validation, then
WEB-06 contact-reveal validation. These can be exercised with approved
synthetic accounts and listings. Real personal-data and evidence processing
remain gated by [launch readiness](./launch-readiness.md).

## Implementation rules

- Follow the visual redesign direction in
  [Copilot instructions](../.github/copilot-instructions.md); do not maintain
  separate visual design rules in this status tracker.
- Keep route files thin under `apps/web/src/app`; domain behavior belongs in
  `apps/web/src/features`. Keep user-facing copy in Punjabi, English and Hindi.
- Use feature-owned server actions or server-only feature methods with
  `@repo/api-client` and `@repo/contracts`. Never expose API URLs, cookies,
  tokens, private contact details or evidence to browser state.
- Preserve loading, empty, validation, failure, disabled and permission states.
  Do not invent listings, photos, activity or trust claims.
- Reuse React Query, nuqs, React Hook Form and Zod patterns. Use shared
  components and feature patterns where already established.
- Update this table and relevant feature/architecture/API docs when behavior or
  implementation status changes.

## Delivery sequence

1. **Public/account foundation:** continue WEB-02 as listed above; then
   finish WEB-03, WEB-04, WEB-06 and WEB-13 acceptance; complete WEB-05 and
   WEB-11 with runtime validation.
2. **Seller/admin operations:** finish WEB-07 to WEB-10, WEB-14 to WEB-16 and
   WEB-18. WEB-19 and WEB-20 are complete. WEB-17 retains its evidence and
   legal gates.
3. **Expanded MVP verticals:** finish WEB-21, WEB-22, WEB-29 and WEB-30
   approval-ready flows; complete WEB-25/27/28 visual and responsive review.
4. **Post-pilot:** do not start WEB-23 until
   [payments and subscriptions](./features/payments-and-subscriptions.md) are
   approved and operationally supported.

## Validation summary

### Admin acceptance work

WEB-19 and WEB-20 are complete for the implemented admin decision workflows.
WEB-14, WEB-15, WEB-16 and WEB-18 retain the validation items listed in
the status table.
Listing and privacy queue status filters now clear safely to all statuses.
Privacy status updates show a localized confirmation, and pagination remains
available when a filtered page becomes empty after an update. Run
`pnpm --filter web test:admin` for the focused queue and decision tests.

The focused admin API HTTP tests and web type-check passed locally. Synthetic
browser decisions for duplicate appeals and report/review moderation passed.
Use synthetic data for the remaining checks, including password/session flows,
scoped access and stored-photo gallery validation.

Authenticated sidebar navigation was checked for all six areas. The privacy
filter was cleared successfully and the catalog dialog rejected empty required
fields. The listing queue now includes pending records without a submission
audit event and shows an unavailable date for them. Both synthetic pending
listings and a detail page were verified in the browser. A disposable-database
integration test covers the missing-audit case.

Development browser testing created and edited an inactive synthetic service
category and submitted a rejection for the synthetic owner apartment with no
photos. The UI confirmed both saves. The category remains inactive and the
listing is rejected with a QA reason. No real account or identity decision was
submitted.

Report, review, duplicate candidate and appeal queues now use responsive case
cards with accessible field labels. Moderation requires an explicit decision
and reason. Browser checks verified populated cards, required-field feedback,
and synthetic submissions for a not-duplicate decision, upheld appeal,
dismissed report and rejected review. Each save showed confirmation and removed
the record from its pending queue.
Focused admin tests cover valid transitions and explicit decision selection.

The local-only `node packages/db/scripts/seed-admin-qa.mjs` command creates
fixed-ID synthetic records for these queues using the existing demo accounts
and listings. It requires a loopback development database, preserves prior
decisions on rerun, and requires the demo seed first. It also creates a
passwordless synthetic support account and privacy request. Browser testing
saved the request as In review and suspended then reactivated the test account.
The user list now exposes status-change eligibility so unavailable actions are
not offered for unverified accounts. The focused API integration tests cover
both eligibility states.

Further browser testing created and edited an inactive Pathankot locality and
an inactive property type, including its supported purposes. A second
synthetic listing was rejected after starting review. Its missing photos
correctly disabled approval. The review panel now requires a loaded gallery
with every image loaded and no observed image errors before offering publication, and asks for
confirmation before submitting approval. The API remains authoritative for
all publication prerequisites. Live gallery rendering and successful
publication still require a listing with authorized stored photos.
The session monitor now stops after expiry and clears cached admin queries
before redirecting to sign-in. Focused tests cover expiry and retry after a
temporary refresh failure.

City-scoped Configuration grants now supply the authorized city choices when
creating a locality. Global grants use country, state and city options from
`country-state-city`, matching the API's catalog location validation. Changing
country or state clears dependent selections. The API still checks
scope on every write. Focused tests cover grant filtering and duplicate cities.
The browser confirmed another edit to the inactive QA locality. Gallery tests
cover image failure, refreshed URLs and late results from an older gallery.
Browser verification with a city-only administrator and stored listing photos
remains outstanding.

Gallery readiness now tracks each photo in the current signed response.
The inactive QA property type was saved with Lease added in the browser.

Admin profile usernames are excluded from public profile lookup and the dealer
directory. A regression test verifies that public lookup does not sign an
administrator avatar.

Seven isolated PostgreSQL integration suites passed for admin authorization,
catalogs, dashboard, moderation, users, listing lifecycle and duplicate review.
The duplicate comparison response now includes the declaration timestamp
required by its contract, with coverage for both present and absent values.
Account status changes now show a localized confirmation. The admin session
monitor checks access without rotation on load, refreshes after resumed
activity, and handles expired refresh sessions. Focused web tests cover expiry,
network failure and disposal. Browser checks verified the account confirmation
dialog's required reason and cancellation without changing an account.

Local workspace checks on 2026-12-23 passed lint, type-check, production build
and API tests (57 suites / 245 passed, 1 opt-in live R2 smoke skipped) plus
worker (19), database (12) and API-client (8). There is no current web
unit-test suite. Browser validation covered representative read-only public,
account, seller and admin states and responsive widths, but authenticated
mutations, configured storage/email/Redis flows, full
keyboard/assistive-technology acceptance and legal-content review remain
outstanding. See [Launch readiness](./launch-readiness.md).

Seller workspace UI validation on 2026-12-24 passed web lint and type-check.
Browser review covered the authenticated dashboard at desktop and 390px, the
property draft list and create form at 390px, the goods workflow navigation,
and opening/cancelling the property submission confirmation without submitting.
The web package has no test script. The default Turbopack production build
failed because worker process/port creation is denied; the Webpack build was
also blocked when `next/font` could not reach `fonts.googleapis.com`. Seller
API responses do not provide exact counts, list thumbnails or search/sort
parameters, so those widgets and controls remain outside this UI change.

Saved-search layout review on 2026-12-24 verified authenticated desktop rendering, responsive card structure, and opening the create form. Web lint, type-check, formatting, and diff checks passed.

Goods management layout review on 2026-12-24 verified authenticated desktop cards with real listing states, prices and lifecycle actions. Web lint, type-check and diff checks passed.

Submitted-goods layout review on 2026-12-24 verified authenticated desktop cards and preserved moderation states, feedback and edit actions. Web lint, type-check, formatting and diff checks passed.

Privacy-request layout review on 2026-12-24 verified the authenticated desktop form/history split and empty-history state. Web lint, type-check, formatting and diff checks passed.

WEB-02 implementation on 2026-12-24 added pending feedback and disabled states
to homepage and listing filter-option retries and public listing search retry.
Browser review confirmed keyboard open/close on the homepage purpose combobox,
keyboard activation to `/listings`, and logical Tab order through listing
filters. With the local API stopped, both routes showed their localized error
states and retry controls; retry attempts kept the errors visible while the
API remained down. After the API restarted, the listings route returned 12
demo results and homepage filter options and featured listings loaded again;
the failure messages cleared and the browser reported no console errors.
Targeted web lint, type-check, format and diff checks passed.

WEB-02 location-filter correction on 2026-12-24 stopped mapping empty State
and City values back to selected “All …” options; those labels now render as
input placeholders, leaving the cleared comboboxes ready for new text. Browser
review verified clearing State, entering and selecting Gujarat, clearing City,
entering and selecting Surat, and applying `stateCode=GJ&cityName=Surat`.
Exact city-name matches take priority over longer labels containing that name.

WEB-03 inspection on 2026-12-24 confirmed the existing listing detail and
public seller profile reuse typed server-only API methods and render only
contract-approved public fields. The gallery orders cover first and then by
configured sort order, refreshes short-lived signed URLs before expiry, keeps
failed individual images contained with a placeholder, and provides an API
retry control. Backend image lifecycle and access checks already cover cover
selection, ordering, deletion, revision/audit records, eligible public reads
and scoped moderator reads. No implementation gap was found in the inspected
WEB-03 code, so no feature code or API contract was changed.

Public seller inventory is now supported through a dedicated paginated profile
listings endpoint. Its query scopes by username and shares public listing
eligibility rules; the profile reuses the homepage `ListingCard`. Browser
acceptance for populated, empty and failure states remains outstanding.

Seller profile visual review on 2026-12-25 confirmed the populated dealer
profile, exact public listing count, homepage cards, pagination and reviews at
desktop size. The profile header now uses an editorial monogram layout and
links to inventory, with the same semantic gradient hero treatment as the
dealer directory. The avatar badge is shown only from the public verification
boolean. Profiles without business details use the full content width for
About. The owner route could not be reopened in Chrome after its local
server connection dropped, so owner, mobile and dark-theme visual review remain
outstanding.

WEB-03 local web lint, type-check and formatting checks passed on 2026-12-24.
The web package has no test script. Browser review on the running local app
confirmed the synthetic published property detail, successful empty-gallery
placeholder and Reload photos control, public seller profile, invalid-slug
not-found page and open/close behavior for the consented enquiry dialog. The
detail and profile pages had no document/body horizontal overflow at 320, 390,
768, 1024 and 1440px. No enquiry was submitted. The seeded detail has no photos,
so multi-photo navigation, failed-photo handling, gallery API failure/retry
recovery and signed URL refresh were not exercised in the browser. No live R2
or authenticated moderator gallery validation was performed. WEB-03 remains In
progress.

WEB-08 authority scope was revised on 2026-12-24: sellers declare that they own
the property or have the owner's permission to advertise it when submitting a
listing. The declaration is stored with its notice version and timestamp. The
portal does not independently verify ownership or advertising authority, and
customers are told to check details and documents directly with the seller.
Admin review shows the declaration and any legacy evidence status. The former
authority document panel was removed from seller drafts. Existing private
evidence records remain available for legacy review. WEB-08 remains In
progress pending implementation checks and browser acceptance.

WEB-02 locality guidance update on 2026-12-24 replaced the inline empty-
locality message with a localized info icon and popover beside the Locality
label on listing and homepage search forms. The popover explains that search
across the full city remains available when no locality options are configured.

Goods State and City filters now also treat empty location values as input
placeholders, highlight typed exact matches and select them with Enter without
submitting the form. Browser review confirmed Maharashtra and Mumbai can be
selected after clearing the prior values and applied as
`stateCode=MH&cityName=Mumbai`.

Service listing Category and Locality filters now use the same clear-to-empty,
typed matching and Enter-selection behavior. This route has no separate State
or City filters.

WEB-22 provider setup review on 2026-12-24 used the demo dealer with current
verified identity. The page now links directly to service management, explains
that a current verified identity is needed to submit services, and hides the
identity-document unavailable notice when identity is current. Browser review
confirmed the verified state, service-management handoff, empty provider
services state, and empty service-enquiries state. The create-service dialog
was inspected and closed without saving synthetic data. WEB-22 remains In
progress while service draft mutations, moderation submission, and lead
management acceptance remain outstanding.

The unverified demo provider review confirmed the no-record identity state and
unavailable-document notice. Provider setup now offers private identity
document submission in development/test after phone verification, using the
existing verification API and an isolated R2 prefix. Provider service
management keeps draft creation available but disables review submission until
current verified identity is confirmed, with a direct setup link. WEB-22 remains
in progress while service draft mutations, moderation submission, and lead
management acceptance remain outstanding.

Responsive discovery filters on 2026-12-25 moved the property, goods and
services search forms below the desktop breakpoint into a shared shadcn/Base UI
bottom drawer with a filter trigger and active-filter count. Applying or
clearing filters closes the drawer; validation errors remain visible inside it.
Copy is localized in Punjabi, English and Hindi. Targeted web lint, type-check
and formatting passed.

WEB-02/03/06 browser follow-up on 2026-12-29 checked the property filter drawer
at 390px, including its labeled fields and Escape close behavior, and checked
the service filter drawer with Punjabi copy. The goods drawer opened at 390px,
and the property drawer opened at 768px; tablet goods/service review remains
outstanding. The 390px owner profile showed its seller-scoped inventory without document
overflow; the listing detail was checked at 768px with no horizontal overflow
in dark theme. The owner profile was also reviewed at 390px in dark theme. The
user reports that photo listings work; the seeded owner and dealer listings
inspected in this session had no photos, so multi-photo navigation and
gallery failure/recovery were not exercised here. The browser session is
signed in as the dealer. Eight consented enquiries to owner listings revealed
the seller's synthetic phone and WhatsApp link; marketing stayed unchecked. A
self-enquiry against the dealer's own listing was rejected. Five distinct
synthetic phone requests were accepted in the rate-limit window; the next
request showed an inline alert that too many enquiries came from the phone or
address. Focused API checks passed: `test/enquiries.test.mjs` (4 tests)
covered input/consent validation and authenticated customer association, and
`test/enquiries.integration.test.mjs` (1 test) covered persisted consent,
duplicate suppression and per-phone rate limiting. No new verification
evidence was submitted.

`pnpm --filter web lint` passed on 2026-12-29. The current
`dealer-card.tsx` already has no `CircleCheck` import, so no source cleanup was
needed. WEB-02 and WEB-03 remain In progress until their remaining acceptance
outcomes above are exercised. WEB-06 is Complete for its documented synthetic
enquiry, consent, reveal and rate-limit acceptance.
