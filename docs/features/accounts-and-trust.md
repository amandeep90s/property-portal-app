# Accounts and trust requirements

Product requirements for account capabilities, seller onboarding and
verification. Current implementation status is in the [API documentation](../API.md).

## Accounts and roles

- **ACC-01 — One account:** A customer may add owner, dealer or service-provider
  capabilities without creating another account. Customer browsing, saving and
  enquiries remain available.
- **ACC-02 — Privileged access:** ADMIN is invitation/seed-only, cannot be
  self-assigned, and cannot coexist with seller/provider capabilities.
- **ACC-03 — Ownership:** Enforce ownership and role checks on the server for
  every mutation. Capability changes and sensitive admin reads/writes are
  auditable.
- **ACC-04 — Admin scope:** Admin access follows least privilege and may be
  limited to a city/region. Enforce scope in resource queries and mutations,
  not only in the interface.
- **ACC-05 — Profiles:** Seller profiles have unique public usernames. Collect
  only information needed to display and operate a profile.
- **ACC-06 — Sign-in:** Verify email and protect sessions with secure,
  HTTP-only cookies, short-lived access credentials, refresh rotation and
  revocation. Require a password and an emailed one-time code for admin access.
  Admin sessions expire after 24 hours of inactivity; regular sessions expire
  after 30 days of inactivity. Both have a 30-day absolute maximum. Revocation
  invalidates access credentials as well as refresh credentials.
- **ACC-07 — Mobile verification:** Sellers must verify a phone before
  publishing. For the initial MVP, mobile verification is admin-assisted manual
  verification (`MANUAL` provider): users submit their Indian mobile number,
  support administrators verify reachability via phone call or WhatsApp outside
  the platform, and then approve or reject (with a mandatory reason). The
  `PhoneVerificationProvider` enum (`MANUAL`, `FIREBASE`, `WHATSAPP`) keeps the
  schema extensible for future automated OTP providers without enabling third-party
  OTP integrations in the MVP. Contact verification does not certify identity,
  business ownership, or property ownership.

## Web authentication

The web app provides customer-facing registration, email verification with a
resend option, sign-in, forgot-password and reset-password pages. These pages
use shared React Hook Form controls, auth contracts and the API client.
Registration and password-reset requests show non-enumerating confirmations;
session credentials remain in HTTP-only cookies and are not stored in browser
state. Feature server actions call the API through the server-only proxy
client; the browser does not receive the API origin or session tokens. The
proxy forwards API session cookies to the API and stores returned cookies as
HttpOnly application cookies. It signs the forwarded client IP with the shared
`AUTH_PROXY_SECRET`, which the API verifies for rate limiting. Administrator
sign-in is separate from customer authentication. The Web `/admin/login` flow
verifies email and password, then requires a six-digit, single-use code sent
to the verified email address. After a successful code request, only the code
input is shown and the email and password form values are reset. The empty
credential inputs return when the administrator chooses to change credentials.
Resend and sign-in retain the submitted credentials in memory for the current
attempt, cleared on successful sign-in or choosing to change credentials.
Access and refresh credentials remain in
HttpOnly cookies. The `/admin` workspace checks the
current administrator grants server-side before rendering; the API remains
authoritative for every operation. Registration collects email and password;
profile details and seller capabilities are collected later. New passwords for
registration, reset and change require 8–128 characters, including uppercase
and lowercase English letters, a digit and an ASCII punctuation symbol.
Existing passwords remain usable for sign-in. Authentication pages use a
shared responsive Card layout with clear hierarchy, semantic
tokens from the shared design system, standard Button and form controls,
and Alert feedback. Administrator sign-in uses the same full-viewport site
layout, header and footer as the customer sign-in page. They avoid
decorative page backgrounds and use restrained borders and surfaces. They offer
password visibility and requirements controls, and link
to verification resend from sign-in. The shared site header shows
sign-in/register actions for visitors and a sign-out action for an active
regular session. Login updates the shared React Query session cache from the
typed login response so the header changes immediately without a page refresh;
sign-out clears user-scoped query state and redirects to `/login` (or
`/admin/login` for administrators). Failed sign-out shows localized feedback
without claiming success. Next.js Proxy redirects cookie-less protected
requests to the role area's sign-in page, while permitting refresh-only
sessions to resume; the API remains the session and permission authority.
The customer `/login` and `/register` routes check the API session and redirect
already signed-in users to `/dashboard`; invalid or expired sessions can still
use those guest pages.
The account shell also redirects on an expired or revoked session check.
A localized full-viewport spinner is shown while
the initial session check is pending, before the header renders account
actions. Verification resend is shown on the login page only after a sign-in
request fails, rather than as an unconditional link.
Below the desktop breakpoint, property and service discovery and the visitor
session actions are grouped in a dropdown menu; signed-in users can find both
discovery links in their account menu. Language and theme controls remain
directly available in the header. Browser validation confirmed keyboard
open/Escape behavior, language switching in Punjabi, Hindi and English,
light/dark theme selection, Punjabi preference persistence after reload, and
no horizontal overflow at 320, 390, 768 and 1440 px in each locale.
Public header links indicate the current discovery section, and sign-in and
registration links indicate the current page. Completed user-initiated
mutations show a localized success toast in addition to existing detailed
feedback; automatic admin session restoration does not show one. Successful
header language changes also show a toast. Failed requests retain their
existing error feedback and do not show a success toast.

Verification emails use a responsive, restrained PunjabAcres card with the
shared light palette, a verification action, expiry and safety
guidance, and a copyable link. A plain-text version is also sent. Email-client
rendering and live delivery still require validation.
Administrator sign-in codes use a separate responsive email with the code,
expiry derived from the configured code lifetime, single-use and safety
guidance, and a plain-text alternative. Email-client and live delivery checks
remain outstanding.

## Web account profile and capabilities

The `/account` page reads and updates only the signed-in user's profile through
`GET /profiles/me`, `PUT /profiles/me` and `PATCH /profiles/me`. It supports
first-time profile creation, public username and display details, location,
optional business details, biography and preferred language. The preferred
language is saved to the profile API and applied to the web locale cookie after
a successful save. The signed-in header links to this page. The shared header
also offers a language switcher beside the theme control for visitors and
signed-in users. It changes the locale cookie without modifying the saved
profile preference and closes the menu after a selection; saving the profile
applies its preferred language again.
Country, state and city use searchable `country-state-city` comboboxes. Changing
country clears state and city; changing state clears city. Existing saved
locations missing from the catalog remain available without being silently
replaced. The country and state codes and names are submitted together.

The page can activate OWNER, DEALER and SERVICE_PROVIDER capabilities through
`POST /profiles/me/capabilities` and remove them through
`DELETE /profiles/me/capabilities`. Removal is audited and does not delete the
profile or account. The API rejects removal of the last matching capability
while non-deleted listings or services are published, paused or in review,
preventing live seller content from becoming unmanaged. The customer account
remains the same while capabilities change. The API owns authorization and rejects invalid
or unauthorized changes; the UI does not represent capability activation as
identity, business or listing-authority verification. Profile validation
reports localized, field-specific guidance for invalid usernames, names,
locations and optional profile details. First-time profile and capability workflows use the shared
contracts, server-only API client and account-owned server actions. The account
page uses a consistent form-led layout with shared semantic theme tokens.
User-facing account content is localized in English, Punjabi and Hindi.
Authenticated browser validation on 2026-12-14 confirmed the demo dealer's
saved profile loads after reload and that an invalid public username shows
localized inline validation. The capability removal confirmation explained
the active-content restriction; dismissing it preserved the enabled Dealer
capability. No profile or capability changes were submitted. Responsive
overflow checks passed at 320, 390, 768, 1024 and 1440 px. Valid profile and
capability mutations, broader keyboard coverage and API failure handling
remain to be validated.
Account and seller routes are grouped under `(protected)` and share a
responsive shadcn sidebar with direct links to implemented workspace pages.
The dashboard is the post-login landing page and links to real workflows
without inventing listing or activity counts. API authorization remains
authoritative for each operation.

Live browser validation on 2026-12-14 confirmed that the demo dealer reached
the dashboard and its protected account and seller routes. Responsive checks
at 320, 390, 768, 1024 and 1440 px found no horizontal overflow on the profile,
settings, privacy-request, onboarding, listing-editor and enquiry-inbox pages.
WEB-26 is complete for the protected shell and dashboard scope; profile and
seller mutations remain tracked under their own feature rows.

WEB-28 keyboard follow-up on 2026-12-14 confirmed that the sidebar user menu
and header language menu open with Enter and close with Escape, returning focus
to the trigger. Arrow navigation reached the sidebar menu's Settings and
Change password links and moved through language options. The password-
requirements disclosure also opened and closed with the keyboard. Responsive
review of the password page and password-change submission remain unverified.
The sidebar user menu links to `/account`, `/account/settings`, the protected
`/account/change-password` page and sign-out. Account settings reuse the
existing locale and theme controls and link to privacy-request management.
Signed-in users can change their password using their current password; the
current session remains active, other sessions are revoked, and outstanding
password-reset links are invalidated. Email recovery remains available separately.
Keyboard access to the password-requirements disclosure is verified.
Responsive review and a password-change submission remain outstanding.
Account, seller and administrator page shells use full workspace width with
responsive gutters; public pages retain their existing constrained width.
Protected top bars share `WorkspaceHeader` and feature introductions share
`WorkspacePageHeader`, including dashboards, saved activity, seller/provider
tools and administrator queues. The shared title style uses one page `h1`,
sentence-case optional eyebrows, a divider and non-interactive metadata. The
top-bar workspace label is not another heading. Admin profile and account/admin
password panels fill their available content width, while descriptions and
dialogs retain readable bounds. Heading-adjacent links/buttons and redundant
back/browse rows are removed; essential create controls remain in content
toolbars and empty states. Administrator duplicate candidates/appeals,
reports/reviews and individual catalogs are directly reachable from the
grant-aware sidebar instead of duplicate navigation strips. Property types
and service categories remain restricted to global configuration grants;
locality navigation remains available to scoped configuration grants.
Session/grant checks and mutation behavior are unchanged.
Dependency-backed build, rendered responsive and keyboard validation
of this consistency update remain outstanding on the testing machine.
Administrator header and sidebar-footer avatar menus use identity returned
by administrator session renewal and both offer sign-out. The admin header
also reuses the shared theme toggle and Punjabi, English and Hindi switcher.
The admin menu also links to separate `/admin/profile` and
`/admin/change-password` pages. The profile page uses the shared profile
editor/API without seller capability controls; password changes use the active
admin session, preserve it, and revoke other sessions and outstanding reset
links.
The local-only administrator seed defaults to all global permissions; explicit
restricted permission/scope overrides remain supported. This does not change
production least-privilege provisioning or existing administrator accounts.
The global `USER_SUPPORT` workspace at `/admin/support` lists non-admin
accounts in a table and allows reason-required suspension and reactivation.
Pending accounts cannot be changed, and the API remains authoritative for
eligibility, authorization and auditing. Status changes revoke sessions.
The session-version migration and updated authentication code must be deployed
to every API instance before these controls are enabled in an environment.
Live admin validation on 2026-12-14 confirmed two password-and-email-code sign-
ins, the dashboard and grants, the empty administrator profile setup form and
the password-change form. The first session unexpectedly redirected to
sign-in during account-menu inspection; a second sign-in succeeded and
keyboard sign-out returned to `/admin/login`. The redirect cause is unknown.
Responsive overflow checks for admin dashboard, support, privacy, listing and
duplicate queues, reports and reviews, catalog pages, profile and password
pages passed at 320, 390, 768, 1024 and 1440 px. Service moderation was checked
at the default viewport. No profile, password or support action was submitted.

## Seller onboarding

1. Register and verify email; create profile and choose seller capability.
2. Verify phone and submit permitted identity evidence.
3. Dealers additionally submit business credentials and any applicable agent
   registration.
4. For each listing, submit evidence that supports authority to advertise it.
5. Complete listing details and photos; submit for moderation.
6. Publish only after all required seller, authority, content and moderation
   checks pass.

Service-provider onboarding is included in the current MVP scope; requirements
are in [Services and growth](./services-and-growth.md). Its verification and
launch gates still apply.

Local development includes separate synthetic owner, dealer, unverified owner,
customer, verified service-provider and unverified service-provider sign-in
scenarios. Their credentials and verification limitations are documented in
[Local demo accounts](../DATABASE.md#local-demo-accounts). These records do not
represent real identity or business checks.

The web app's `/seller/onboarding` route currently supports WhatsApp phone OTP
and reads the signed-in seller's identity/business verification statuses from
`GET /verifications/me`. Existing phone verification is recognized from the
OTP request response because the API does not expose a phone-status read or
return the verified number. The web flow does not collect or upload identity,
business or listing-authority evidence; real evidence processing remains gated.
The synthetic-only API refuses concurrent drafts or reviews of the same
verification type for one account; rejected requests can be retried with a
new draft. Configured retry limits and real-data consent are not implemented.
Sellers can request a replacement WhatsApp code for the same number; the API
enforces the documented cooldown and request limits. Switching numbers clears
the previous number and consent so the seller must explicitly opt in again.
Validation errors clear when the corresponding phone or code field is edited.

## Verification policy

The verification foundation exposes a configurable account-type requirement
matrix through `GET /verifications/requirements`. Identity, business,
ownership, listing-authority and professional-credential checks remain
separate dimensions; an account type and a capability do not imply all listed
checks. Builder/developer requirements are part of the extensible matrix only
until a supported builder capability exists.

- Do not accept Aadhaar. Accept only configured document types approved by the
  applicable policy.
- Keep identity, dealer-business and listing-authority checks separate.
  Dealer-business approval does not authorize every listing.
- Use only precise labels: **Identity Verified**, **Dealer Business Checked**,
  and **Listing Authority Reviewed**. Never imply verification proves title,
  ownership or legality.
- Evidence is private. Restrict reviewer access, use short-lived access links,
  audit views/downloads, and never expose documents publicly.
- Record check type, evidence type, reviewer, result, decision date, expiry and
  rejection reason. Rejections need a reason and resubmission path.
- Re-review listing authority when the advertiser or property materially
  changes. Permit evidence to be redacted where appropriate.
- Define consent, retention, deletion and grievance handling before processing
  real verification documents. Use synthetic data until required approvals.

## Acceptance outcomes

- A user cannot grant themselves privileged roles or mutate another seller's
  resources.
- An unverified seller cannot publish; an approved identity check alone cannot
  satisfy listing-specific authority.
- Public labels accurately describe the check and its date; expired/revoked
  evidence is not presented as current.
- Unauthorized users cannot obtain verification files or signed access links.
- Admin actions and sensitive evidence access have auditable records.
