# Documentation

Feature documents define product requirements and acceptance outcomes. Current
implementation references describe what exists today; schema models or planned
endpoints are not proof that a user-facing workflow is complete.

## Product

- [PRD](./PRD.md) — vision, objectives, scope priorities and release gates.
- [Accounts and trust](./features/accounts-and-trust.md)
- [Listings and discovery](./features/listings-and-discovery.md)
- [Goods marketplace](./features/goods-marketplace.md)
- [Enquiries and privacy](./features/enquiries-and-privacy.md)
- [Services and growth](./features/services-and-growth.md)
- [Public information pages](./features/public-information-pages.md)
- [Payments and subscriptions](./features/payments-and-subscriptions.md)
- [Launch readiness](./launch-readiness.md) — gates, decided scope, blockers
  and deployment baseline.
- [Development plan](./development-plan.md) — pending cross-feature
  implementation tasks and acceptance criteria.
- [Web UI plan](./web-ui-plan.md) — role-based routes, status and delivery
  sequence.

## Implementation

- [Architecture](./ARCHITECTURE.md) — system boundaries and current workflows.
- [API](./API.md) — route groups, conventions and implementation constraints.
- [Database](./DATABASE.md) — data model, migrations and seed commands.
- [Cloudflare R2 local setup](./development/cloudflare-r2-local-setup.md) —
  private listing-image bucket, scoped token, local API environment and smoke
  checklist.
- [Web design guidance](./design-system.md) — points to the authoritative
  redesign instructions in `.github/copilot-instructions.md`.

## Ownership

- Update feature requirements when product behavior or acceptance outcomes
  change.
- Update current-state docs when implementation, API or data contracts change.
- Update `web-ui-plan.md` in the same change as web feature status changes.
- Keep `PRD.md` as the scope index and `launch-readiness.md` as the source for
  release gates and operational targets.
