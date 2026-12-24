# Web UI plan

Status tracker and delivery plan for `apps/web`. Feature behavior and
acceptance outcomes live in the [feature documents](./README.md); this file
records web implementation status. Current as of 2026-12-23.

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

| ID     | Feature                                                        | Priority | Status      | Key paths / remaining work                                                                                                                                     |
| ------ | -------------------------------------------------------------- | -------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WEB-01 | Registration, email verification, sign-in/out, password reset  | P0       | Complete    | `/register`, `/login`, verification/reset flows, cookie-backed session and logout                                                                              |
| WEB-02 | Landing and public property discovery                          | P0       | In progress | `/`, `/listings`; filters/URL state/empty/error states exist; complete keyboard/API-failure acceptance                                                         |
| WEB-03 | Listing detail, gallery and public seller profile              | P0       | In progress | `/listings/:slug`, `/sellers/:username`; complete gallery/storage and error-flow validation                                                                    |
| WEB-04 | Account profile, capabilities and settings                     | P0       | In progress | `/account`, `/account/settings`; valid profile/capability mutations and broader validation outstanding                                                         |
| WEB-05 | Saved listings and saved searches/alerts                       | MVP      | In progress | `/saved-listings`, `/saved-searches`; complete authenticated/runtime validation and digest delivery                                                            |
| WEB-06 | Consented listing enquiry and contact reveal                   | P0       | In progress | Listing detail dialog; complete successful reveal, rate-limit and authenticated customer validation                                                            |
| WEB-07 | Seller onboarding, manual phone verification and status        | P0       | In progress | `/seller/onboarding`, `/account/mobile-verification`; phone submission is centralized with links from account and seller setup; browser validation outstanding |
| WEB-08 | Seller listing drafts, property details, photos and authority  | P0       | In progress | `/seller/listings/drafts`, new/edit; localized form sections and draft photo flows; authority upload remains gated                                             |
| WEB-09 | Listing submission, moderation feedback and lifecycle          | P0       | In progress | `/seller/listings/...` groups use compact responsive cards and a clear create action; visual/browser acceptance remains outstanding                            |
| WEB-10 | Seller enquiry inbox and response status                       | P0       | In progress | `/seller/enquiries` uses compact responsive lead cards; validate non-empty lead details and status mutations                                                   |
| WEB-11 | Viewing request creation, tracking and seller decisions        | MVP      | In progress | `/viewing-requests`, `/seller/viewing-requests`; seller cards are compact and responsive; complete browser/runtime validation                                  |
| WEB-12 | Customer reviews and duplicate listing reports                 | MVP / P1 | In progress | Listing/service/seller review flows and duplicate-report form; complete runtime/browser validation                                                             |
| WEB-13 | Privacy request submission and personal tracking               | P0       | In progress | `/account/privacy-requests`; context and latest admin reason shown; status handling remains manual; browser validation outstanding                             |
| WEB-14 | Admin sign-in, profile, password and grant-aware shell         | P0       | In progress | `/admin/login`, `/admin/profile`, `/admin/change-password`; complete mutation/session validation                                                               |
| WEB-15 | Admin support dashboard, user status and privacy queue         | P0       | In progress | `/admin`, `/admin/support`, `/admin/privacy-requests`; complete non-empty mutation and pagination validation                                                   |
| WEB-16 | Admin catalog configuration                                    | MVP      | In progress | `/admin/configuration/...`; complete create/edit/deactivate and scope validation                                                                               |
| WEB-17 | Identity, dealer-business and listing-authority review         | P0       | Blocked     | Legal/privacy and evidence safeguards; UI must show unavailable, not a false completion path                                                                   |
| WEB-18 | Admin listing moderation and gallery                           | P0       | In progress | `/admin/listings`; complete non-empty review, photo and decision validation                                                                                    |
| WEB-19 | Admin duplicate candidate and seller-appeal review             | P0       | In progress | `/admin/duplicates/candidates`, `/admin/duplicates/appeals`; complete browser decision validation                                                              |
| WEB-20 | Admin reports and review moderation                            | MVP / P1 | In progress | `/admin/moderation/reports`, `/admin/moderation/reviews`; report workflows follow-on; complete decisions                                                       |
| WEB-21 | Public service discovery, details, enquiries and reviews       | MVP      | In progress | `/services`, `/services/:id`; complete runtime/browser validation                                                                                              |
| WEB-22 | Provider onboarding, service drafts, submission and lead inbox | MVP      | In progress | `/provider/onboarding`, `/provider/services`, `/provider/service-enquiries`; browser validation outstanding                                                    |
| WEB-23 | Payments, subscriptions, promotions and lead credits           | Post     | Deferred    | Requires approved commercial policy, provider and operational readiness                                                                                        |
| WEB-24 | Responsive header, language switcher and theme control         | P0       | Complete    | Localized Punjabi/English/Hindi switching, light/dark/system theme, mobile menus                                                                               |
| WEB-25 | Cross-route visual design refresh                              | P0       | In progress | Seller property, lead, viewing and goods cards updated; complete route-by-route rendered/responsive review                                                     |
| WEB-26 | Protected workspace sidebar and post-login dashboard           | P0       | In progress | Shared protected sidebar shell; dashboard now groups owner/dealer workflows, with rendered/responsive review outstanding                                       |
| WEB-27 | Shared footer and public legal placeholder pages               | P0       | In progress | `/privacy-policy`, `/terms-and-conditions`; approved content is a release gate                                                                                 |
| WEB-28 | Account menu, settings and password change                     | P0       | In progress | Protected account menu and password page; complete responsive/password-change validation                                                                       |
| WEB-29 | Separate goods marketplace                                     | MVP      | In progress | `/goods`, seller draft/submitted/active/enquiry views use compact responsive cards; validate `/admin/goods` and duplicates                                     |
| WEB-30 | About, FAQ, contact and team pages                             | P1       | In progress | `/about`, `/faq`, `/contact`, `/team`; approved content/contact gate and browser validation outstanding                                                        |

WEB-30's public pages remain follow-on scope where not approved for launch;
contact delivery is disabled by default until configured and approved.

## Implementation rules

- Keep route files thin under `apps/web/src/app`; domain behavior belongs in
  `apps/web/src/features`. Reuse shared components, semantic tokens, Geist Sans
  (and Geist Mono only for tabular/technical values), and `next-intl` copy in
  Punjabi, English and Hindi.
- Use feature-owned server actions or server-only feature methods with
  `@repo/api-client` and `@repo/contracts`. Never expose API URLs, cookies,
  tokens, private contact details or evidence to browser state.
- Use the shared `WorkspacePage` canvas for authenticated workspace content so
  seller, provider and account routes keep consistent gutters and vertical
  rhythm. Build page-specific content from the installed shadcn/ui components.
- Preserve accessible responsive layouts, keyboard controls, loading, empty,
  validation, failure, disabled and permission states. Do not invent listings,
  photos, activity or trust claims.
- Reuse React Query, nuqs, React Hook Form and Zod patterns. Use shared
  `WorkspaceHeader`/`WorkspacePageHeader` for protected areas and the shared
  Combobox for choice fields. Dialogs do not close on outside click or Escape;
  destructive actions require confirmation.
- Update this table and relevant feature/architecture/API docs when behavior or
  implementation status changes.

## Delivery sequence

1. **Public/account foundation:** finish WEB-02, WEB-03, WEB-04, WEB-06 and
   WEB-13 acceptance; complete WEB-05 and WEB-11 with runtime validation.
2. **Seller/admin operations:** finish WEB-07 to WEB-10, WEB-14 to WEB-16 and
   WEB-18 to WEB-20; keep WEB-17 blocked until evidence/legal gates pass.
3. **Expanded MVP verticals:** finish WEB-21, WEB-22, WEB-29 and WEB-30
   approval-ready flows; complete WEB-25/27/28 visual and responsive review.
4. **Post-pilot:** do not start WEB-23 until
   [payments and subscriptions](./features/payments-and-subscriptions.md) are
   approved and operationally supported.

## Validation summary

Local workspace checks on 2026-12-23 passed lint, type-check, production build
and API tests (57 suites / 245 passed, 1 opt-in live R2 smoke skipped) plus
worker (19), database (12) and API-client (8). There is no current web
unit-test suite. Browser validation covered representative read-only public,
account, seller and admin states and responsive widths, but authenticated
mutations, configured storage/email/Redis flows, full
keyboard/assistive-technology acceptance and legal-content review remain
outstanding. See [Launch readiness](./launch-readiness.md).
