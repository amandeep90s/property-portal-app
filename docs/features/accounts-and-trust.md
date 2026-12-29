# Accounts and trust requirements

Requirements for accounts, sessions, capabilities and seller trust. Current API
behavior is in [API](../API.md); web status is in the
[Web UI plan](../web-ui-plan.md).

## Accounts and roles

- **ACC-01 — One account:** A customer may add `OWNER`, `DEALER` or
  `SERVICE_PROVIDER` capabilities without creating another account. Customer
  browsing, saving and enquiries remain available.
- **ACC-02 — Privileged access:** `ADMIN` is invitation/seed-only, cannot be
  self-assigned and cannot coexist with seller/provider capabilities. Admins
  are provisioned offline, never self-assigned.
- **ACC-03 — Ownership:** Enforce ownership and role checks on the server for
  every mutation. Capability changes and sensitive admin reads/writes are
  auditable.
- **ACC-04 — Admin scope:** Admin access follows least privilege and may be
  limited to country/state/city. Enforce scope in queries and mutations, not
  only in the interface. City grants never authorize global-only operations.
- **ACC-05 — Profiles:** Seller profiles have unique public usernames. Collect
  only information needed to display and operate a profile. Public users can
  browse active `DEALER` profiles at `/dealers`; public profiles expose
  business and location details only, with no contact information or
  verification evidence. They show **Identity Verified** only when the account
  is active, has a currently verified phone and a current, unexpired verified
  identity document. This does not imply dealer-business verification or listing
  authority.
  Owners and dealers can upload, replace or remove a profile avatar from
  their account page. The avatar appears on the public seller profile.
  Administrator profiles remain private and are excluded from public profile
  lookup and the dealer directory.
- **ACC-06 — Sessions:** Use secure HTTP-only cookies, short-lived access
  credentials, refresh rotation and revocation. Regular and admin sign-in
  require a password plus a single-use emailed six-digit code. Regular sessions
  have 30-day idle and absolute limits; admin sessions have 24-hour idle and
  30-day absolute limits. Revocation invalidates access and refresh credentials.
  Password changes preserve the current session, revoke others and invalidate
  reset links.
- **ACC-07 — Mobile verification:** Sellers must verify an Indian mobile number
  before publishing. For the MVP this is admin-assisted manual verification
  (`MANUAL`): users submit a number, a global `USER_SUPPORT` admin verifies
  reachability outside the platform and approves or rejects with a reason.
  The account form, status and history are centralized at
  `/account/mobile-verification`, linked from Account and Seller onboarding.
  `FIREBASE`/`WHATSAPP` providers remain schema extensibility only; no
  automated OTP integration is active. Phone verification does not certify
  identity, ownership or authority to advertise a property.

New passwords are 8–128 characters and require an ASCII uppercase letter,
lowercase letter, digit and punctuation symbol. Existing passwords remain valid
for sign-in. Non-enumerating responses are used for registration and password
reset. Server-side authorization is always authoritative.

## Verification and evidence policy

Identity, dealer-business, seller declarations and professional credential
checks remain separate dimensions; account capabilities do not imply all
checks. Dealer-business approval does not authorize every listing. For each
listing, the owner or dealer must declare ownership or permission from the
owner to advertise. Grihzo does not independently verify that declaration
or take responsibility for a sale; customers should check property details and
documents directly with the seller.

- Do not accept Aadhaar. Accept only configured document types approved by
  applicable policy.
- Accept only exact labels: **Identity Verified** and
  **Dealer Business Checked**. Never imply verification proves title,
  ownership or legality. Do not label a seller declaration as verified
  authority.
- Keep evidence private. Restrict reviewer access, use short-lived access links,
  audit views/downloads and never expose documents publicly.
- Record check type, evidence type, reviewer, result, decision date, expiry and
  rejection reason. Rejections require a reason and resubmission path.
- Require a fresh seller declaration on every listing submission. Preserve any
  legacy authority evidence privately for existing records and review history.
- Define consent, retention, deletion and grievance handling before processing
  real verification documents. Local identity document uploads use private R2
  storage when explicitly enabled; production processing remains gated.
  Production identity approval remains disabled until release gates are met.

### Manual admin identity review

Manual document review is the intended production verification method for
owners, dealers and service providers until a future eKYC integration is
approved and implemented. An admin portal workflow now exists in source;
production evidence processing and approval remain blocked by the controls
below. Identity approval is separate from listing, dealer-business and
professional-credential approval.

- Keep review and approval disabled by default until the existing legal,
  privacy and operational gates are satisfied. Remove the current
  development/test-only restriction only after production controls and
  validation are complete; eKYC is not a prerequisite for manual review.
- Before real-document collection, implement and validate recorded,
  versioned consent at the API boundary, approved retention/deletion and
  grievance handling, private production Cloudflare R2 evidence storage with
  validated encryption and scoped access controls, and an incident/operations
  procedure. Bucket privacy alone does not satisfy the remaining gates.
- Account deletion must include deletion of the user's identity documents from
  private storage. This is not implemented by the current privacy-request
  tracker. Define and approve deletion timing, backups and any legally required
  exceptions, and validate failure handling before production processing.
- Enforce an active `SELLER_VERIFICATION` grant and its location scope on
  every review, evidence access and decision; audit sensitive reads and
  transitions without recording document contents.
- Require a submitted, eligible identity document and an explicit human
  review before approval. Preserve phone verification and current-account
  eligibility checks. The requested policy is no automatic expiry; a revocation
  workflow is still needed before the full portal workflow is complete.
- Rejections require a reason and a resubmission path. Keep evidence private
  and outside browser state, and validate access, expiration, concurrent
  decisions and audit failure behavior.
- Validate the end-to-end seller/provider upload, reviewer document access and
  approve/reject paths, including authorization, concurrency, storage failures,
  audit failures and responsive localized UI, before production enablement.

## Seller onboarding

1. Register, verify email, create a profile and add seller capability.
2. Verify a phone number and, where required, submit permitted identity/business
   evidence.
3. For each listing, declare ownership or permission from the owner to
   advertise it.
4. Complete listing details/photos and submit for moderation.
5. Publish only after seller eligibility, declaration, content and moderation
   checks pass. The declaration is not independent proof of ownership or
   authority.

Provider onboarding follows the equivalent service rules in
[Services and growth](./services-and-growth.md). Local demo accounts in
[Database](../DATABASE.md#local-demo-accounts) are synthetic examples, not real
checks. See [Listings and discovery](./listings-and-discovery.md) for listing
lifecycle requirements.

## Acceptance outcomes

- A user cannot grant themselves admin roles, capabilities or another seller's
  resources.
- An unverified seller cannot publish; identity approval alone cannot satisfy
  listing-specific authority.
- Public labels accurately describe the check and date; expired/revoked evidence
  is not shown as current.
- Unauthorized users cannot obtain verification files or signed access links.
- Admin actions and sensitive evidence access have audit records.
