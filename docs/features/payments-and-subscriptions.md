# Payments and subscriptions requirements

Post-pilot requirements only. Paid listings, subscriptions and payment
processing are not part of the initial pilot and require validated demand,
founder approval, provider onboarding and operational readiness.

## Commercial rules

- Keep property listings free during the initial 90-day pilot.
- Consider featured listings, dealer subscriptions, provider promotions,
  qualified lead credits and local advertising only after validating demand
  and costs with local operators.
- Identity verification is never a paid product.
- Treat all prices below as research hypotheses, not approved rates:

| Candidate product                 |  Initial hypothesis |
| --------------------------------- | ------------------: |
| Featured listing, 7 days          |           ₹199–₹399 |
| Featured listing, 30 days         |           ₹499–₹999 |
| Dealer Basic                      |          ₹499/month |
| Dealer Pro                        |          ₹999/month |
| Dealer Premium                    |        ₹1,999/month |
| Featured service-provider profile |     ₹199–₹499/month |
| Qualified lead credit             | ₹25–₹100 experiment |

Interview 10–20 local dealers and service providers before setting prices.

## Plan and entitlement requirements

- Support free and paid dealer plans with explicit listing quotas, profile
  presentation, analytics and featured-credit entitlements.
- Candidate plan concepts are Free (limited quota, standard profile, basic
  lead tracking), Basic (higher quota, standard profile, more analytics and a
  small featured allowance), and Pro (highest quota, premium profile, advanced
  analytics and a larger featured allowance).
- Earlier planning lists a Premium price tier but does not define its
  entitlements; it also omits a price for Free. Resolve plan names, prices,
  limits, eligibility and feature matrix before implementation.
- Entitlements must derive from the effective plan/subscription state, not
  client claims. Expiry, cancellation, renewal, upgrades/downgrades and
  refund effects must have explicit behavior before launch.
- Buying a promotion must not bypass listing eligibility or moderation.

## Payment lifecycle

- Recommended first provider: Razorpay, subject to merchant onboarding and
  current terms. Evaluate Cashfree and PhonePe PG before committing.
- Provide a provider abstraction so business logic is not coupled to a
  gateway. Support UPI, cards and net banking when the selected provider and
  merchant account allow them.
- Create a pending payment/order before checkout. Verify payment server-side;
  never activate a subscription, promotion or credit from browser success
  alone.
- Verify webhook signatures and process deliveries idempotently. Reconcile
  provider events with local payment records and surface unresolved failures.
- Store provider order/payment references, amount, currency, fees, status and
  timestamps. Use integer paise for calculations.
- Support payment history, receipts and auditable full/partial refund
  outcomes according to the provider and approved refund policy.
- Do not store card or bank credentials. Protect payment metadata and redact
  secrets from logs.

## Decisions required before build

- Approved plan names, prices, quotas and feature entitlements.
- Subscription lifecycle, cancellation timing, renewal behavior and whether
  plan changes are prorated.
- Promotion inventory, duration, eligibility, ranking/display rules and
  refunds when a listing becomes unavailable or ineligible.
- Lead-credit definition, usage rules, dispute/refund policy and proof of lead
  quality.
- Selected gateway, supported payment methods, settlement/reconciliation
  owner, refund authority and customer support process.

## Acceptance outcomes

- No charge is taken or feature activated before server-side payment
  verification.
- Replayed or out-of-order webhooks do not duplicate charges, credits,
  subscription periods, promotions or refunds.
- Effective entitlements and expiry are consistent across seller UI and API.
- Every charge/refund is traceable to a user, purpose, provider reference,
  amount and audit history.
- Unapproved pricing or plan behavior cannot be enabled through configuration
  or a client request.

## Implementation status

The database contains commercial models, but the customer-facing payment and
subscription workflows are not implemented. The API inventory marks payment
and refund endpoints as not implemented and Phase 2; see
[API implementation status](../API.md#required-api-implementation-status-by-role).
