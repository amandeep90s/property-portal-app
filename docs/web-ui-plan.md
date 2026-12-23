# Web UI plan by role

This document is the implementation roadmap and status tracker for the
`apps/web` experience. Feature requirements remain in the linked product
documents; API availability does not mean that a web workflow is implemented.
The plan reflects the checked-in web UI as of 2026-12-15.

## Status definitions

- **Not started** — no usable web workflow is implemented.
- **In progress** — some UI exists, but the listed acceptance outcomes are not
  met.
- **Blocked** — work cannot be completed until a named dependency or release
  gate is resolved.
- **Complete** — acceptance outcomes are met and the relevant feature document
  and tests are up to date.
- **Deferred** — intentionally outside the current pilot; do not start without
  approved scope.

Update a feature's status in this file in the same change that completes it.
If work is prevented by a dependency, record the dependency and use **Blocked**
rather than implying the feature is complete.

## Roles and access model

- **Visitor:** browses eligible public listings, seller profiles, goods and
  service-provider listings; may report suspected duplicate listings.
- **Customer:** any registered account. Manages their profile, saved items and
  searches, enquiries, viewing requests, reviews and privacy requests.
- **Owner / dealer:** customer accounts with seller capabilities. Owners and
  dealers share listing and lead workflows; dealer-only business verification
  and labels remain distinct.
- **Service provider:** an account with provider capability, managing its own
  service profile, offerings and consented service leads.
- **Administrator:** a separate password and email-code authenticated role with active grants.
  Navigation and queues are grant-aware: `USER_SUPPORT`,
  `LISTING_MODERATION`, and `CONFIGURATION` are separate capabilities, and
  listing moderation can be city-scoped or global. Admins are provisioned,
  never self-assigned.

An account may hold customer and seller/provider capabilities together.
Authorization must remain enforced by the API; hiding a page or action in the
browser is not access control.

## Feature status

Property card follow-up: the homepage, `/listings` results and saved
properties now reuse the homepage's image-led `ListingCard` presentation.
Public results use one/two/three/four columns at default/`md`/`lg`/`xl`, with
matching loading skeletons; saved properties use up to three columns.
Save/View/Remove controls remain independent of the main detail link.
Image eligibility, filter state and result feedback are preserved.
Rendered, responsive and keyboard validation remain outstanding; WEB-02,
WEB-03 and WEB-05 retain their existing status.

Marketplace search follow-up: goods and service filters now use shared
React Hook Form controls and nuqs draft/apply state with push history,
non-shallow server navigation, pending controls and page reset on Apply/Clear.
Goods add only the approved title/description keyword field (`q`, maximum
120 characters), forwarded and validated through the shared contract/API.
Goods location defaults, explicit unrestricted locations and invalid numeric
inputs remain distinct. The development seed now supplies 24 services and
30 goods across all goods categories and rental periods; goods seller edits
and enquiry state survive reseeding. Dependency-free adapter/location tests
pass. Dependency-backed contracts, database execution, rendered controls,
back/forward/reload, responsive and accessibility checks remain outstanding;
the affected service/goods discovery work remains **In progress**.
No npm/pnpm commands, dependency installation or database seed execution were
performed for this follow-up.

Admin sign-in now replaces the email/password fields with the OTP input only
after a successful code request and resets their form values. Resend remains
available; changing credentials returns to empty email/password inputs.
Browser validation of this step transition remains outstanding.

On 2026-12-15, seller enquiry and viewing-request mutations were updated to
invalidate their affected request lists after either outcome. This improves
reconciliation after ambiguous responses; non-empty lead/request behavior is
still unvalidated. Both portal sidebars now group links by workflow and the
labels are localized. The regrouped navigation has not yet received rendered,
responsive or keyboard validation; the WEB-26 shell/dashboard acceptance
remains complete.

Listing enquiry, viewing request and service enquiry dialogs remain open while
submitting; service enquiry state resets when the dialog closes. Authenticated
and responsive browser validation remains outstanding.
Property and Goods enquiry success screens now share a seller/dealer contact
card with a call action; only property includes WhatsApp. Successful reveals
and the updated screens still need runtime, responsive and accessibility checks.
Shared dialogs and confirmation dialogs ignore outside presses and Escape;
close and cancel controls remain keyboard accessible. Browser validation is
outstanding. Saved-listing, seller draft, draft photo and viewing-time option
removals ask for confirmation; server-backed operations retain errors for
retry. Browser and accessibility validation of these confirmations is pending.

<!-- prettier-ignore -->
| ID     | Role(s)                                                 | Feature                                                                               | Priority   | Status      | Dependencies / notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WEB-01 | Customer, owner/dealer, service provider                | Register, verify email, sign in, sign out, password recovery and reset                | P0         | Complete    | Registration, verification, resend, sign-in, forgot/reset-password and cookie-backed session sign-out flows exist; shared auth screens use a restrained neutral card layout, and login updates the shared session cache so the header responds without refresh. Admin sign-in remains separate (WEB-14).                                                                                                                                                                                                                                                                                                                                                            |
| WEB-02 | Visitor                                                 | Pathankot marketplace landing page and public property discovery                     | P0         | In progress | Launch scope is Pathankot only; localities for other cities are not a launch gate. Live validation confirmed 39 Pathankot localities, dependent location controls, locality/purpose/type/price/area/bedroom filters, URL restore after reload, localized range errors, no-results feedback, clear filters, price sorting and load more. Responsive overflow checks passed at 320, 390, 768, 1024 and 1440 px; Punjabi, Hindi and English labels/errors rendered; no console errors. API-unavailable behavior and full keyboard selection coverage remain outstanding. Other-city localities and district browsing are out of launch scope. |
| WEB-03 | Visitor, customer                                       | Listing detail, eligible photo gallery and public seller profile                      | P0         | In progress | Live validation loaded the public sale listing and linked seller profile. Listing price/basis, location, publication date, area/basis, rooms, furnishing and description rendered; seller page showed public name, username, Pathankot, role disclaimer and empty biography/review state. Invalid listing and seller URLs showed localized unavailable pages in Punjabi and Hindi. Open Graph, Twitter and JSON-LD metadata contained public fields only, with no exact address, contact data or signed photo URLs. Responsive overflow checks passed on both routes at 320, 390, 768, 1024 and 1440 px. Gallery validation is deferred because listing-image storage is unavailable; API failure/retry behavior and coordinated API/contract deployment remain outstanding. Draft-only amenities and verification statuses are not exposed by the public API. |
| WEB-04 | Customer, owner/dealer, service provider                | Account profile, capability selection and account settings                            | P0         | In progress | `/account` supports profile create/edit, preferred language, capability activation and audited capability removal. The API blocks removal of the last matching capability while active or in-review seller content remains. Authenticated validation with the demo dealer confirmed saved profile data loads after reload, invalid username input shows localized inline guidance, and the capability removal confirmation explains the active-content restriction and can be dismissed without changing the enabled Dealer capability. No profile or capability changes were submitted. Responsive overflow checks passed at 320, 390, 768, 1024 and 1440 px. Valid profile/capability mutations and broader keyboard/API failure validation remain outstanding. |
| WEB-05 | Customer                                                | Saved listings and saved-search management                                            | MVP        | In progress | Saved-search create/edit uses dependent Indian state/city comboboxes and preserves discovery URL criteria and previously saved locations. Saved listings and opt-in digest controls are implemented. Runtime, authenticated and responsive browser validation remain outstanding; digest delivery requires the documented migration and worker email configuration.                                                                                                                                                                                                                                                                                                 |
| WEB-06 | Customer, visitor                                       | Consented listing enquiry and contact reveal                                          | P0         | In progress | Browser validation on the Pathankot demo listing confirmed public seller contact stays hidden, empty submission shows required name, E.164 phone and consent errors, invalid optional email is rejected, and editing a field clears its error. Marketing opt-in remains separate and optional. Responsive overflow checks passed for the dialog at 320, 390, 768, 1024 and 1440 px. Escape leaves the dialog open per the shared dialog policy; the explicit Close button works. A guest test with synthetic details on two published listings owned by the supplied seller got unavailable-contact for listing 0097 and temporary-unavailability for 0098. Neither revealed contact nor created a lead; the authenticated seller inbox remained empty. Successful contact reveal, rate-limit behavior and authenticated-customer flow remain outstanding pending an eligible listing with available verified seller contact. |
| WEB-07 | Owner/dealer                                            | Seller onboarding, phone verification and verification status                         | P0         | In progress | `/seller/onboarding` and `/account` use the shared manual phone-verification workflow: submit/update Indian mobile number, see pending/verified/rejected status and rejection reason, cancel pending, and view history. An administrator manually verifies by phone/WhatsApp outside the platform. No Firebase/WhatsApp OTP is used. Real identity/business evidence submission remains gated. Runtime/browser validation remains outstanding.                                                                                                                                                                                                      |
| WEB-08 | Owner/dealer                                            | Create/edit listing drafts, property details, photos and listing-authority submission | P0         | In progress | `/seller/listings/drafts` lists private drafts; create/edit routes remain separate and support draft photo upload, cover selection and removal through server actions. The editor gives localized field-specific validation guidance, cleared as values change. Authority evidence upload remains unavailable under the documented privacy/legal gate; full runtime/browser validation remains outstanding.                                                                                                                                                                                                 |
| WEB-09 | Owner/dealer                                            | Listing submission, moderation feedback, availability, pause/close and renewal        | P0         | In progress | Seller listing workflows are separated into drafts, submitted/in-review, published/closed, and rejected/appeals pages. The API filters each page's results before pagination. Eligible pages support submission, availability confirmation, pause/close, expired renewal and duplicate appeals. Submission still requires server-approved evidence; authority uploads remain gated. Runtime/browser and responsive validation remain outstanding.                                                                                                                                                          |
| WEB-10 | Owner/dealer                                            | Seller enquiry inbox and response status                                              | P0         | In progress | `/seller/enquiries` loaded the supplied demo seller's empty state after two guest enquiry attempts were rejected; no lead or contact details appeared. Listing links and response-status updates for a non-empty lead, responsive review and API behavior remain unvalidated. The inbox query is invalidated after success or failure so the server remains the source of truth after ambiguous request outcomes. Contact details remain seller-scoped by the API.                                                                                                                                                                 |
| WEB-11 | Customer, owner/dealer                                  | Viewing request creation, tracking and seller decisions                               | MVP        | In progress | Listing details support up to three future time windows within 30 days; `/viewing-requests` tracks customer requests and `/seller/viewing-requests` supports seller decisions. The UI states requests are not reservations and does not display customer contact details. Request lists are invalidated after create/status actions settle to reconcile ambiguous outcomes. Responsive/browser and runtime validation remain outstanding.                                                                                                                                                                                                                                      |
| WEB-12 | Customer, visitor                                       | Customer reviews and duplicate listing reports                                        | MVP / P1   | In progress | Listing, service and seller-profile (`USER` context) review submission and public approved-review reads are implemented. The API requires a matching recorded enquiry, prevents self-review and moderates new reviews. The public duplicate-listing report flow is implemented; report queue validation is tracked under WEB-20. Runtime/browser validation remains outstanding.                                                                                                                                                                                         |
| WEB-13 | Customer                                                | Privacy request submission and personal request tracking                              | P0         | In progress | `/account/privacy-requests` submits request types and shows the signed-in user's paginated status history. UI tracks requests only; export, correction, deletion and consent changes remain gated. Authenticated demo-dealer validation confirmed all five request types, request-only notice, inline validation and keyboard selection; choosing a type clears the stale validation message. A disposable `Access to data` request submitted without personal details succeeded and remained Open after a fresh page load. Admin validation moved it Open → In review → Completed with test-only reasons; the Completed filter returned it, and the dealer history showed Completed after reauthentication. Responsive overflow checks passed at 320, 390, 768, 1024 and 1440 px. No data operation was performed; multi-page customer history remains unvalidated. |
| WEB-14 | Administrator                                           | Password and email-code sign-in, profile, password change, session handling and grant-aware admin shell | P0 | In progress | `/admin/login` password and emailed-code sign-in succeeded; the dashboard and grant list loaded. After the earlier unexpected redirect, a new session remained active while navigating to `/admin/profile` and `/admin/change-password`, and after reloading the password page; the redirect was not reproduced. Empty profile submission displayed inline name, username and city validation, and correcting the two text fields cleared their errors. No profile or password change was saved. Responsive overflow checks passed for both pages at 320, 390, 768, 1024 and 1440 px across the admin validation passes. Admin endpoints remain the authorization authority. |
| WEB-15 | Administrator with `USER_SUPPORT`                       | Support dashboard, user lookup/status and privacy-request queue                       | P0         | In progress | `/admin` showed grant-scoped overview counts; `/admin/support` loaded the non-admin account table; `/admin/privacy-requests` loaded the disposable WEB-13 request, accepted Open → In review → Completed updates with reasons, and filtered the Completed row. Responsive overflow checks passed for both routes at 320, 390, 768, 1024 and 1440 px. No real account status or privacy data operation was changed. Multiple-page queue behavior remains unvalidated. Account status controls still require the session-version migration and updated authentication code on every API instance before enablement. |
| WEB-16 | Administrator with `CONFIGURATION`                      | Property-type, locality and service-category configuration                            | MVP        | In progress | The property-type, locality and service-category tables loaded active catalog rows. Responsive overflow checks passed on all three routes at 320, 390, 768, 1024 and 1440 px. No records were added or edited, and no category was deactivated; catalog mutations and scope behavior remain unverified. Service-category tooling supports the in-scope service-provider workflows. |
| WEB-17 | Administrator with moderation grant                     | Identity, dealer-business and listing-authority review                                | P0         | Blocked     | Production evidence review is gated by legal/privacy and evidence safeguards; UI must not imply approval is available while API returns unavailable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| WEB-18 | Administrator with `LISTING_MODERATION`                 | Listing review, image gallery and approve/reject decisions                            | P0         | In progress | `/admin/listings` loaded and Pending review, Under review and All queue statuses each showed the empty state. Responsive overflow checks passed at 320, 390, 768, 1024 and 1440 px. No review details or photos were available; decisions remain unvalidated. The moderation migration and regenerated Prisma client remain required. |
| WEB-19 | Administrator with `LISTING_MODERATION`                 | Duplicate candidate and seller-appeal review                                          | P0         | In progress | Candidate and seller-appeal pages loaded with status filters and empty queues. Responsive overflow checks passed at 320, 390, 768, 1024 and 1440 px. Pair details, photos and decisions could not be exercised without queue entries; local PostgreSQL/API integration validation passed on 2026-12-16, while authenticated browser validation remains. |
| WEB-20 | Administrator with moderation grant                     | Safety/content report and review moderation queues                                    | MVP / P1   | In progress | Review moderation is in MVP scope; customer safety/content report workflows remain follow-on. Reports and customer reviews pages loaded with status filters and empty states; responsive overflow checks passed at 320, 390, 768, 1024 and 1440 px. Service moderation loaded its empty state at the default viewport. No review, report or service decision was submitted; target-specific browser decisions remain outstanding, while local PostgreSQL/API integration validation passed on 2026-12-16. |
| WEB-21 | Visitor, customer, service provider                     | Public service discovery, service details, enquiries and provider review context      | MVP        | In progress | `/services` offers paginated public results, searchable category/locality combobox URL filters, a clear-filters action and UUID detail pages. Published service details include consented enquiry submission, service-scoped approved reviews and aggregates, and an enquiry-eligible review form. Runtime/API/browser validation remains outstanding.                                                                                                                                                                                                                                                                                 |
| WEB-22 | Service provider                                        | Provider onboarding, service drafts, submission and service lead inbox                | MVP        | In progress | `/provider/onboarding` shows the signed-in provider's capability and identity-verification records in the full available workspace width; evidence submission and approval remain gated, with current eligibility enforced by the API. `/provider/service-enquiries` displays consented leads. `/provider/services` provides draft management and submission; photos remain deferred. Authenticated runtime/API/browser and responsive validation remain outstanding.                                                                                                                                                                                                 |
| WEB-23 | Customer, owner/dealer, service provider, administrator | Payments, subscriptions, promotions and lead credits                                  | Post-pilot | Deferred    | Requires approved commercial policy, pricing, provider and operational readiness.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| WEB-24 | Visitor, customer, owner/dealer, service provider       | Responsive header navigation, language switcher and theme control                     | P0         | Complete    | Cookie-backed Punjabi, English and Hindi switching is implemented for the shared site header; profile preference remains separate. Browse and session links use a shadcn dropdown on mobile. Browser validation confirmed keyboard open/Escape behavior, language switching in all three locales, light/dark theme selection, Punjabi preference persistence after reload, and no horizontal overflow at 320, 390, 768 and 1440 px in each locale.                                                                                                                                                                                                                                      |
| WEB-25 | Visitor, customer, owner/dealer                         | Cross-route visual design refresh                                                     | P0         | In progress | Refined shared light/dark semantic tokens and moved interface typography from monospace to Geist Sans. Public discovery now uses a two-column editorial introduction, grouped search surface and polished text-first property cards. Existing auth, detail, account, seller, provider and admin screens inherit the shared tokens. No photo or inventory data was fabricated. Full route-by-route review, responsive/browser review and rendered-page acceptance remain outstanding.                                                                                                                                                          |
| WEB-26 | Customer, owner/dealer                                  | Protected workspace sidebar and post-login dashboard                                  | P0         | Complete    | Protected account and seller routes share a responsive sidebar shell; login opens a localized dashboard with links to implemented workflows. Demo-only rows and metrics are excluded. Live validation on 2026-12-14 confirmed the signed-in dealer dashboard and protected account/seller pages; responsive checks passed at 320, 390, 768, 1024 and 1440 px. Workflow-grouped customer/seller and admin navigation was implemented on 2026-12-15, preserving grant-aware admin visibility; rendered, responsive and keyboard validation of this refinement remains outstanding under WEB-25.                                                                                                                                 |
| WEB-27 | Visitor, customer, owner/dealer                         | Shared site footer and public legal placeholder pages                                 | P0         | In progress | Public and protected layouts render a localized footer with marketplace, Privacy Policy and Terms and Conditions links. Policy routes are clearly marked placeholders; approved content and legal/privacy review remain release gates. Responsive/browser validation remains outstanding.                                                                                                                                                                                                                                                                                                                                                                           |
| WEB-28 | Customer, owner/dealer                                  | Sidebar user menu and account settings                                                | P0         | In progress | The sidebar footer links to account, settings, protected password change and sign out. Settings expose language, theme, profile and privacy controls. Password changes require the current password and revoke other sessions. The demo dealer's menu and password-requirements disclosure passed keyboard open, navigation and close checks; responsive review of the password page and password-change operation remain outstanding. |
| WEB-29 | Visitor, customer, owner/seller                         | Separate goods marketplace for vehicles and household items                           | MVP        | In progress | Requirement: [Goods marketplace](./features/goods-marketplace.md). Seller draft, review and `/seller/goods/listings` availability routes, public search/detail, consented phone reveal, separate `/seller/goods-enquiries` inbox, `/admin/goods` moderation and a separate advisory `/admin/goods-duplicates` queue are implemented in source. Public discovery is linked from the desktop header, responsive visitor/account menus and shared footer. Duplicate suggestions include exact and similar titles and do not block publication or change status; PostgreSQL/API integration validation passed locally on 2026-12-16. Search cards show condition, supplied category attributes and price labels; public details also show optional rental deposits. Public pages include loading, retry and unavailable-item states. Search uses searchable `country-state-city` state/city comboboxes defaulted to Punjab and Pathankot, with URL-based location, condition, rental-period, price, make/brand, vehicle model, fuel/power type, vehicle-year and maximum mileage filters. Contract and PostgreSQL/API integration tests cover the added category-specific filters; browser, responsive and accessibility validation remain outstanding. Rejected items can return to draft; sellers can pause/resume, report sold/rented and return expired goods to draft for resubmission. Publication sets a 90-day lifetime; target deployment must apply the checked-in migration and regenerate/build the client and worker. Moderator decisions and resume recheck seller eligibility; photos are deferred until storage credentials are available. Authenticated browser/API, notification, accessibility and responsive validation remain outstanding; release also depends on privacy and operational gates. |
| WEB-30 | Visitor                                                 | Public about, FAQ, contact form and team overview                                      | P1         | In progress | About uses labeled draft vision/company copy; team profiles are labeled examples. The redesigned contact page retains the validated API delivery flow and adds availability rechecking. The home extension is tracked with WEB-02 below. Contact delivery remains disabled until configured and the privacy/legal gate is approved. Live email, responsive and browser validation of these changes remain outstanding; workspace typecheck/build passed on 2026-12-16. |

Status audit (2026-12-11): WEB-01 and WEB-24 retain their previously recorded
acceptance status. WEB-25 has reopened for the new visual-system direction;
its earlier Darkmatter review no longer validates the current design. No other
feature was promoted: remaining rows record outstanding authenticated/runtime
or integration validation, incomplete acceptance outcomes, or explicit release
gates. Current web lint and type checks pass. On 2026-12-16 the workspace
production build completed (61 static pages); the earlier build failure was
caused by font-network unavailability. The former web node tests were removed
in commit `7aa8aaf` and are not available in the current checkout.

Workspace validation (2026-12-16): dependency-backed `pnpm lint`,
`pnpm check-types` and `pnpm build` passed. The API suite also passed 57/57
suites (234 tests) with all 23 PostgreSQL integration suites enabled against a
fresh disposable migrated database, and database/API-client (20) plus worker
(19) tests passed. Revalidation reproduced these results, including a forced
production build, and added clean browser smoke loads of public discovery and
detail pages. The web test files were removed in commit `7aa8aaf`, so no web
test suite exists in the current checkout. This closes the earlier
dependency-free type/build caveat only; authenticated browser acceptance,
configured provider/storage/Redis flows and legal/privacy gates remain
outstanding. See
[MVP pending work](./MVP_PENDING_DEVELOPMENT_CONFIRMATIONS_BLOCKERS.md#completed-validation-2026-12-16).

Manual phone-verification revalidation (2026-12-23): reset the disposable
local API database, applied all four migrations from scratch, and passed
`pnpm lint`, `pnpm check-types`, `pnpm build`, the API suite (57 suites / 241
tests), worker (19/19), database (12/12) and API-client (8/8) tests. Prisma
client generation and migration status were confirmed up to date.
Authenticated browser acceptance and configured deployment validation remain
outstanding.

Status update (2026-12-14): WEB-04 adds capability removal with API-side
auditing and protection for active or in-review seller content. Authenticated
profile and capability confirmation validation and responsive overflow checks
passed; valid profile/capability mutations and broader keyboard/API failure
validation remain outstanding. WEB-15 now includes the API's active-inventory
and valid-enquiry metrics. WEB-15 remains in progress pending status-change
and full API/action validation.

Status update (2026-12-14): Replaced feature-screen native select fields with
the existing Base UI Combobox and React Hook Form `FormCombobox` controls across
account preferences, privacy requests, and admin filters and decision forms.
Lint, type and formatting checks pass; rendered browser validation of the
updated controls remains outstanding.

WEB-14 uses password and emailed one-time codes and shares the full-viewport
site layout used by customer sign-in. The admin dashboard, profile setup state
and password page were checked in the 2026-12-14 admin pass. A follow-up login
kept its session while navigating between the dashboard, profile and password
pages and after reloading the password page; the earlier unexpected redirect
was not reproduced. The empty profile submit showed inline required-field
errors, which cleared for the name and username after correction. Profile and
password mutations and longer session-renewal behavior still need validation.

WEB-02 Pathankot launch validation (2026-12-14): the default search showed 12
Pathankot listings and 39 active Pathankot localities. A sale/house search for
Abrol Nagar returned its matching listing; price, area and bedroom filters
were reflected in the URL and restored after reload. Reversed price and area
ranges and a negative bedroom value showed localized field errors; invalid
shared URLs showed the invalid-filter message and no results. Price sorting in
both directions, load more (24 results), no-match feedback, clear filters and
keyboard opening/closing of the locality menu worked. English, Punjabi and
Hindi labels and numeric errors rendered. No horizontal overflow appeared at
320, 390, 768, 1024 or 1440 px, and no browser console errors were found.
The launch target is Pathankot only; other-city locality coverage is not a
launch gate. API-unavailable behavior and full keyboard selection coverage
remain unvalidated, so WEB-02 stays **In progress**.

WEB-02, WEB-03 and WEB-24 now emphasize public navigation and listing links,
and completed user-initiated mutations use the shared localized success
toaster. Existing detailed confirmations and errors remain in place.
Browser, responsive and authenticated action validation remain outstanding.

Registration, password reset and password change show the updated localized
password requirements and validation feedback. Browser validation of these
changes remains outstanding.

### Protected workspace layout and session follow-up

- WEB-26 is **Complete** after authenticated dealer dashboard and protected
  account/seller shell checks, including responsive viewport review. WEB-14
  remains **In progress** pending admin profile/password mutations and
  investigation of the unexpected redirect. WEB-28 remains **In progress**
  pending password-page responsive review and the password-change operation.
  All implemented protected account, seller and admin page shells
  use full workspace width, including loading/error wrappers and the protected
  footer; public layouts remain constrained.
- WEB-14 adds shared theme/language controls and session-backed avatar menus
  in both the admin header and sidebar footer. The local-only admin seed
  defaults to every global permission, with explicit restricted overrides;
  existing admins and production provisioning are unchanged.
- WEB-01 and WEB-14 sign-out now clear query state and replace the route with
  `/login` and `/admin/login`, respectively. Next.js Proxy gates cookie-less
  protected requests and excludes sign-in/public routes. Refresh-only sessions
  can resume, and the account shell redirects on session-check 401 responses.
  API session validation and authorization remain authoritative.
- Local seed/config tests pass. Framework proxy tests, build, lint, type checks,
  database execution and rendered UI checks require dependencies and services
  available on the developer's validation machine.

## Delivery sequence

### Phase 1 — Public marketplace and account foundation (P0)

1. Complete WEB-02: responsive public search with purpose, property type,
   locality, price and area filters, sorting, shareable URL state, empty/error
   states and Punjabi, English and Hindi copy.
2. Build WEB-03: listing detail, public gallery and seller profile with
   eligibility-aware metadata and privacy-safe content.
3. Build WEB-04: profile and capability management, keeping customer
   functionality available when seller/provider capabilities are added.
4. Build WEB-06 and WEB-13: consented listing enquiry/contact reveal and
   privacy-request status journeys.

### Phase 2 — Owner/dealer operations and P0 administration

1. Build WEB-07 and WEB-08: seller onboarding, verification status, listing
   drafts, image management and authority submission. Keep real-document
   processing disabled until its release gates are approved.
2. Build WEB-09 and WEB-10: listing lifecycle and seller lead management.
3. Build WEB-14 and WEB-15: separate admin shell, grant-aware user support
   and privacy-request queue.
4. Build WEB-18 and WEB-19: listing moderation, duplicate review and appeals,
   only as the corresponding API and migration gates are validated.
5. Build WEB-17 only when the evidence and legal/privacy gates permit the
   workflow; until then present a clear unavailable state, not a false
   completion path.

### Phase 3 — Expanded MVP verticals and customer journeys

1. Complete WEB-05 and WEB-11: saved listings/search alerts and viewing
   requests.
2. Complete WEB-12 and the review-moderation part of WEB-20: customer reviews
   and administrator review decisions. Customer safety/content reports remain
   follow-on scope.
3. Complete WEB-16, WEB-21 and WEB-22: service-category setup, provider tools
   and public discovery/enquiry workflows.
4. Complete WEB-29: goods seller workflows, moderation, discovery and
   consented contact. Do not add checkout, booking or fulfilment.

Goods contact decisions and implementation status are recorded in the
[goods requirements](./features/goods-marketplace.md#goods-contact-decisions).
The customer contact dialog and separate `/seller/goods-enquiries` page are
implemented in source; API, browser, accessibility and notification validation
and privacy approval remain outstanding.
Goods category-specific filters now cover exact case-insensitive condition,
vehicle model/power type and rental period, alongside make/brand, vehicle year
bounds and maximum mileage. They are exposed through shareable web URL state
with validation for invalid category/filter combinations. Focused contract and
PostgreSQL/API integration tests pass locally; browser, accessibility and
responsive validation remain outstanding.
Goods search cards now display the supplied condition and category attributes
and label asking prices and rental rates; rendered and responsive validation
of these additions remains outstanding under WEB-29.
Goods search and detail now include localized loading and retry states, with a
separate unavailable page for invalid or missing items. API failure, retry,
keyboard and responsive browser validation remain outstanding under WEB-29.
The goods detail page now uses the public container with a responsive
description/specifications layout and a separate offer and contact panel.
Rendered, keyboard and responsive validation of the redesign is outstanding.

### Follow-on public information pages

WEB-02 and WEB-30 now include a dedicated `/` landing page and the existing
full search screen at `/listings`. The compact home search passes purpose,
type and locality with Pathankot defaults to the full search URL. Legacy
root filter URLs redirect without dropping explicit empty locations or
invalid numeric values. Property navigation and discovery return links use
`/listings`; the brand link remains the home route.

The redesigned home page uses a split architectural hero, integrated compact
search and three marketplace-entry links. Separate image-led property/goods
carousels and icon-led service cards use public inventory, followed by how it
works, seller/contact calls to action and clearly labeled fictional
testimonials requested for design review. Featured selections are not paid
placements or endorsements; no inventory or authentic-looking photos are
fabricated. At the owner's request, local SVG house and goods placeholders
carry visible localized illustration captions and accessible descriptions.
They remain visible in the hero without API data; failed requests still show
recoverable errors, never dummy offers. Property cards retain price basis,
and goods cards distinguish asking prices from rental rates and periods.
The follow-up extends labeled placeholders to property, service and goods
search/detail pages and service homepage cards. Public summary contracts have
no photo URLs; property cards load eligible cover-first gallery previews only
near the viewport, sharing the detail gallery's query cache and eligibility
refresh policy. Real photos take precedence over artwork. Detail galleries
use placeholders and explicit notices for empty galleries or failed images.
API loading/errors remain distinct; offscreen preview queries are paused.
`/about` adds draft company vision, mission and approach; `/team` retains
three labeled fictional profiles with a more explicit page-level notice.
`/contact` adds support and safety guidance around the existing validated,
rate-limited delivery integration. A 503 prevents editing and resubmission;
availability can be checked again without clearing recoverable values.
All new copy and carousel controls are localized in Punjabi, English and Hindi.

Enable contact delivery only after privacy/legal approval and server-side
inbox setup; replace illustrative company, team and testimonial content with
approved details before presenting it as factual. Source implementation is
ready for testing, not accepted as complete: dependencies are absent on the
implementation machine, so no npm/pnpm commands, install, typecheck, lint,
build or rendered browser validation were run. On the testing machine verify
search handoff/back/reload and legacy links; independent inventory
loading/empty/error/retry states; keyboard/touch carousel controls and reduced
motion; light/dark themes and all three locales at 320, 390, 768, 1024 and
1440 px; and contact validation, value retention, duplicate-submit prevention,
unavailable/recheck, rate limits and provider acceptance/live inbox delivery.

Dependency-free validation on 2026-12-16: all nine targeted discovery-search
and public-navigation Node tests passed, including home filter handoff and
legacy URL preservation. Translation JSON parses and new/updated namespace
keys match across English, Hindi and Punjabi. Git whitespace checks passed.
Editor diagnostics reported no errors in the new/updated public-page files;
this is not a substitute for dependency-backed typechecking or a build.

Follow-up source checks cover the new photo-selection behavior, gallery API
adapter, public goods request, service pagination and existing home search
handoff/navigation. The homepage goods regression was traced to an invalid
lowercase sort; its dedicated typed action now relies on the goods contract's
`NEWEST` default. Targeted goods tests verify the actual action's outgoing
location/sort and that API failures are not disguised as empty inventory.
Translation JSON/key parity, source syntax/local-import checks and Git
whitespace checks pass. Editor diagnostics report no errors in the changed
image and marketplace components. The available global TypeScript parser is
5.9, not the project's compiler; these are source checks, not a typecheck,
build or rendered acceptance. Runtime testing remains outstanding.

Public header/navigation and grid follow-up: desktop page links now sit in
the center track of a balanced three-column header, with Home added to desktop
navigation and both mobile session-menu variants. Public goods and services
use one/two/three/four result columns at default/`md`/`lg`/`xl`; category/offer
labels wrap inside the narrower cards. Filters, pagination and session
behavior are unchanged. Verify centered alignment and collision-free translated
controls at 1024, 1280 and 1440 px, plus mobile menus and active Home state.
Rendered, keyboard and dependency-backed validation remain outstanding.

### Phase 4 — Post-pilot commercial workflows

Do not implement WEB-23 until plans, entitlements, payment provider, refunds,
support ownership and launch controls are approved in
[payments and subscriptions](./features/payments-and-subscriptions.md).

## Acceptance checklist for every feature

Protected header/layout consistency update (2026-12-16): account, seller,
provider and administrator shells now compose the same sticky
`WorkspaceHeader`; their feature pages use `WorkspacePageHeader` for one
consistent page-title scale, sentence-case eyebrows, dividers and non-interactive
metadata. Heading links/buttons and redundant back/browse rows are removed.
Create actions remain available in list/table content and empty states.
Admin candidates/appeals, reports/reviews and catalog sections now live
directly in the grant-aware sidebar rather than top-of-content navigation
strips, preserving access to every destination.
The goods editor now has a proper page introduction rather than
relying on a form-card heading. Workspace labels are not duplicate `h1`s.
Main shell boundaries use the available width with shrink-safe sizing;
admin profile and shared password panels no longer have main-content width
caps. Dialog bounds, authorization, session renewal and feature mutation
behavior remain unchanged. No npm/pnpm commands or dependency installations
were run. Build/typecheck and visual/keyboard review at 320, 390, 768, 1024
and 1440 px, expanded/collapsed sidebars, both themes and all three locales
remain pending; earlier protected-shell acceptance does not validate this update.
Dependency-free source verification covered all 46 protected route entries:
43 resolve to the shared page header and three are redirect-only routes.
Both workspace shells use the shared top bar, profile/password width-cap
checks passed, and editor diagnostics reported no errors in the changed
protected UI files. These checks do not establish rendered layout or runtime
behavior without the missing dependencies.

- Use the shared neutral and forest-green palette, Geist Sans / Geist Mono typography,
  semantic light/dark tokens, and installed shadcn/ui `base-nova`/Base UI
  components with Tailwind CSS. Avoid page-specific palettes and decorative
  effects.
- Match the API contract and the relevant feature requirement; an available
  endpoint alone is not sufficient.
- Keep browser-to-API communication server-side: client initiated calls use
  feature-owned server actions, and Server Components use server-only feature
  methods. Both use shared contracts and `@repo/api-client`; keep route files
  thin and feature behavior under `apps/web/src/features`.
- Use `next-intl` message files for Punjabi, English and Hindi user-facing
  content, and provide accessible mobile layouts plus loading, empty, success
  and error states.
- Keep authorization and business rules in the API. Do not expose private
  contact, address, verification or payment data outside its permitted flow.
- Add focused tests for changed user-visible behavior where the test setup
  supports them.
- Update this table's feature status in the same change. A completion requires
  its acceptance criteria, documentation and relevant tests to be addressed.

## Web-to-API integration

- The API origin is configured with server-only `API_BASE_URL`; the Web
  integration appends `/api/v1`. Browser code must not construct API URLs or
  send requests directly to the API host.
- Client initiated API work uses feature-owned Next.js server actions. Server
  rendered pages use server-only feature methods. Both paths use the typed
  `@repo/api-client` and shared contracts.
- The Web server forwards only the API session cookies and keeps them HttpOnly.
  Server actions return serializable data or errors, never API `Response`
  objects or session tokens.
- `AUTH_PROXY_SECRET` is shared by the Web and API servers. The Web signs one
  validated client IP and timestamp; the API verifies the signature before
  using that IP for rate limiting. The production ingress must overwrite
  `X-Forwarded-For` with exactly one validated IP and strip client-provided
  forwarding headers.
- `apps/web/turbo.json` passes `AUTH_PROXY_SECRET` to the Web server tasks and
  accounts for `API_BASE_URL`; neither value belongs in a `NEXT_PUBLIC_*`
  variable.

## Shared design baseline

The approved visual system is defined in [design-system.md](./design-system.md)
and implemented through semantic tokens in `apps/web/src/app/globals.css`.
The cross-route refresh (WEB-25) changes presentation only; it does not alter
feature scope, routes, API boundaries, authorization, privacy, or data behavior.
Earlier visual checks apply to the superseded palette. The current visual
system has not yet received a rendered-page review at mobile, tablet and
desktop sizes; this remains an acceptance item for WEB-25.

WEB-02 state, city, purpose, property-type, locality and sorting controls use searchable
shadcn comboboxes with localized no-match states. Optional "Any" choices,
dependent-filter resets and catalog loading/disabled behavior are preserved;
clearing sort resets to newest-first. The unused native-select primitive has
been removed. Locality search matches configured aliases, and the save-search
link preserves the selected state and explicitly empty city. Geographic catalog
coverage and keyboard/mobile browser verification remain outstanding.

WEB-18 relies on the `UNDER_REVIEW` status in the consolidated
`20261214132207_app_schema` migration (applied locally) and a regenerated
Prisma client for its moderation queue and review transitions.

## WEB-03 implementation notes

- Listing detail places price, consented enquiry and viewing-request actions
  before the gallery and detailed content, with an outline viewing action.
  Responsive, keyboard and authenticated browser verification remain pending.
- Public routes are `/listings/:slug` and `/sellers/:username`, with thin route
  entrypoints and feature-owned screens, metadata, loading and error states.
- API reads keep addresses, coordinates, contact details and evidence private.
  Public seller roles are labeled as capabilities, never verification checks.
- Web requests cross the server-only API integration boundary through typed
  feature methods or server actions; `API_BASE_URL` and `AUTH_PROXY_SECRET`
  stay in server configuration and session cookies remain HttpOnly.
- Gallery access requires listing-image storage configuration. Signed URLs
  refresh while active and on focus; empty, failed-image and request-error
  states include a reload path. Selected photos are announced to assistive
  technology; seller profiles and error/unavailable pages link to discovery.
- Build/type checks, focused API tests and desktop/mobile browser checks have
  not been run for the current checkout. WEB-03 remains in progress pending
  coordinated API/contract deployment, storage configuration and validation.

## UX improvement notes

- Both the public header and the protected workspace header expose property,
  goods and service discovery before the language switcher on desktop and in
  the visitor/account menus below the desktop breakpoint; goods discovery is
  also linked from the shared footer.
- The new-listing editor explains that a draft must be saved before photos can
  be added; its photo-upload control has a focus-within outline. WEB-08 remains
  in progress pending the existing evidence gate and browser validation.
- WEB-25 now tracks the premium visual-system refresh across existing routes.
  Shared tokens and representative public, account, seller and admin layouts
  are updated; work remains in progress until all route groups receive
  responsive, accessibility and rendered-page review.

## Live validation record (2026-12-14)

The local Web and API servers were already running. A read-only browser pass
covered public discovery, listing and seller detail pages, plus demo-dealer
account and seller pages. WEB-02 search preserved URL filters for property
type and INR price ranges; House returned 12 demo listings and the tested
₹10–20 lakh range returned five. An invalid numeric query showed field-level
validation. The listing catalog is synthetic demo data, and the Pathankot
locality selector had no configured options in that pass. These checks cover
only the initial pilot location and establish no coverage beyond Pathankot.

The seeded listing and seller profile rendered their public details without
revealing gated contact data. The listing had no approved reviews. Gallery
loading failed and the explicit retry continued to fail, so photo delivery
remains blocked on storage configuration. Unknown listing and seller routes
showed their unavailable states. The contact consent dialog opened and its
Close button dismissed it; Escape left it open. No enquiry was submitted.

With the demo dealer signed in, dashboard, profile, settings, privacy requests,
password-change form, onboarding, listing drafts, in-review, published/closed,
rejected/appeals and enquiry inbox pages loaded. The profile and privacy
requests were inspected without edits or submissions. Empty listing creation
showed required title and property-type errors and saved no draft. Lifecycle
lists and inbox were empty, so their mutations could not be exercised.
Onboarding showed synthetic identity and dealer-business checks as verified;
evidence submission remained unavailable and no OTP was requested. The dealer
was signed out after review.

Responsive overflow checks at 320, 390, 768, 1024 and 1440 px passed on the
tested public listing/profile pages and dealer onboarding, listing editor,
inbox, profile, settings and privacy-request pages. Discovery was checked at
320, 390, 768, 1024, 1440 and 1920 px. Language switching rendered Punjabi,
Hindi and English; light, dark and system theme choices worked. This is a
partial route review, not full WEB-25 acceptance. `pnpm --filter web lint` and
`pnpm --filter web check-types` passed. No Web test script is defined. A
production build was not run while the developer's dev server was using the
Web workspace, to avoid competing over its `.next` output.

WEB-02/03/04/06/07/08/09/10/13/14/15/16/18/19/20/25/27/28 remain **In progress**: these
observations cover rendered and empty/error states, but do not satisfy their
remaining catalog, storage, mutation, role, keyboard, legal-content or full
route acceptance criteria. Customer and provider workflows were not covered in
this admin follow-up. WEB-17 remains **Blocked** by the existing legal/privacy
and evidence-processing gates.

WEB-28 keyboard follow-up (2026-12-14): with the demo dealer signed in, the
sidebar account and language menus opened with Enter and closed with Escape,
returning focus to their triggers. Arrow navigation reached the sidebar menu's
settings and password links and moved through the language options. The
password-requirements disclosure also opened and closed with the keyboard. The
dealer was signed out. No password form was submitted. Password-page responsive
review and a real password change remain outstanding.

## Admin portal validation record (2026-12-14)

The administrator signed in successfully with the emailed one-time code on two
attempts. The dashboard displayed the active global grants and operational
counts. The first session unexpectedly redirected to `/admin/login` during
account-menu inspection; a second sign-in reached the dashboard, and keyboard
sign-out returned to the login page. In a follow-up pass, a fresh session
remained active across `/admin`, `/admin/profile` and
`/admin/change-password`, including a reload of the password page; the earlier
redirect was not reproduced. Empty profile submission showed required-field
errors for name, username and city; correcting the name and username cleared
their errors. No profile was created, and the password-change page loaded
without changes.

Read-only review covered user accounts, privacy requests, listing moderation,
duplicate candidates and appeals, reports and customer reviews, service
moderation, and property-type/locality/service-category configuration. The
support table contained account rows; the privacy, listing, duplicate, report,
review and service queues showed empty states. Listing status filters for
Pending, Under review and All returned their empty states. Catalog pages showed
active records. The public search locality selector appeared disabled in the
separate dealer pass, so the populated admin locality table does not resolve
that discovery discrepancy.

Document and body widths matched the viewport at 320, 390, 768, 1024 and
1440 px on `/admin`, support, privacy, listing moderation, duplicate candidate
and appeal, report and review queues, all three catalog pages, admin profile
and admin password pages. A follow-up responsive pass on the admin profile and
password pages also confirmed no horizontal overflow at 320, 390 and 768 px.
Service moderation was reviewed at the default
viewport only. No account, privacy, moderation, catalog, profile or password
mutation was submitted. WEB-14/15/16/18/19 remain **In progress**; WEB-20
remains **In progress** (review moderation is MVP; report moderation is
follow-on), and WEB-17 remains **Blocked**. Authenticated
mutations, non-empty queue details, photo access and session-renewal behavior
still need validation.

- **Manual phone verification (2026-12-22):** Added `PhoneVerificationCard` to
  `/account` (submission, status badge, timestamps, rejection reason, cancel
  pending request, and history) and `/admin/phone-verifications` (global
  `USER_SUPPORT`-gated queue with status filters, search, pagination, detail
  history dialog, approve confirmation, and reason-required rejection dialog),
  localized in English, Hindi, and Punjabi.

## Source references

- [Product requirements](./PRD.md) and [feature requirements](./features/)
- [Current architecture](./ARCHITECTURE.md)
- [API implementation status by role](./API.md#complete-api-implementation-status-by-role)
- [Web application guidance](../AGENTS.md#web-app)
