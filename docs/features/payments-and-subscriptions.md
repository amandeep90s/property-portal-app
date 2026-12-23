# Payments and subscriptions requirements

Post-pilot requirements only. Paid listings, subscriptions, promotions and
payment processing are not part of the initial pilot. Do not implement them
until demand, pricing, provider onboarding, support ownership and operational
readiness are approved.

## Commercial rules

- Keep property listings free during the initial 90-day pilot.
- Consider featured listings, dealer subscriptions, provider promotions,
  qualified lead credits and local advertising only after validating demand and
  costs with local operators.
- Identity verification is never a paid product.
- Research pricing only after interviewing local dealers/providers; no price is
  approved by this document.

## Plans and entitlements

- Support free and paid plans with explicit listing quotas, profile features,
  analytics and promotion/credit entitlements.
- Define plan names, prices, quotas, eligibility and feature matrix before
  implementation. Resolve free-plan quota, paid-tier names and limits first.
- Effective entitlements derive from server-side plan/subscription state, never
  client claims. Define expiry, cancellation, renewal, upgrade/downgrade and
  refund behavior.
- Buying a promotion never bypasses listing eligibility or moderation.

## Payment lifecycle

- Choose a provider abstraction so business logic is not coupled to a gateway;
  Razorpay is a candidate subject to onboarding and terms. Support only
  provider-approved payment methods.
- Create a pending payment/order before checkout. Verify payment server-side;
  never activate subscriptions, promotions or credits from browser success
  alone.
- Verify webhook signatures and process events idempotently. Reconcile provider
  events with local records and surface unresolved failures.
- Store provider references, amount, currency, fees, status and timestamps;
  calculate money in integer paise. Support payment history, receipts and
  auditable full/partial refunds per approved policy.
- Do not store card/bank credentials. Protect payment metadata and redact
  secrets from logs.

## Decisions required before build

- Approved plan names, prices, quotas, entitlements and free-tier limits.
- Subscription lifecycle, cancellation timing, renewal and proration rules.
- Promotion inventory, duration, eligibility, ranking/display and refund rules
  when a listing becomes unavailable/ineligible.
- Lead-credit definition, usage rules, dispute/refund policy and quality proof.
- Gateway, supported methods, settlement/reconciliation owner, refund authority
  and customer-support process.

## Acceptance outcomes

- No charge or feature activation occurs before server-side verification.
- Replayed/out-of-order webhooks do not duplicate charges, credits,
  subscriptions, promotions or refunds.
- Effective entitlements and expiry are consistent across seller UI and API.
- Every charge/refund traces to user, purpose, provider reference, amount and
  audit history.
- Unapproved pricing/plan behavior cannot be enabled through configuration or a
  client request.

## Implementation status

Database models exist, but customer-facing payment/subscription APIs and
workflows are not implemented. This remains post-pilot/deferred in the
[Web UI plan](../web-ui-plan.md).
