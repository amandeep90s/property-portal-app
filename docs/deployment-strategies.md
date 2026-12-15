# Deployment Strategies (MVP & eKYC Readiness)

**Date:** 2026-12-15
**Scope:** Production and pilot deployment topologies for `apps/web`, `apps/api`, `apps/worker`, and supporting data services, including architectural preparation for future **eKYC** integration.

## 1. Runtime topology

The application is a pnpm/Turborepo modular monolith with three runtime processes and four managed dependencies:

- **Runtimes:**
  - `apps/web` — Next.js frontend and server-side BFF (`API_BASE_URL` + `AUTH_PROXY_SECRET`)
  - `apps/api` — NestJS REST API (`/api/v1`)
  - `apps/worker` — `pg-boss` outbox dispatcher, listing expiry, and saved-search alert worker
- **Managed dependencies:**
  - **PostgreSQL + PostGIS** (`DATABASE_URL`) with checked-in Prisma migrations in [`packages/db/prisma/migrations/`](../packages/db/prisma/migrations/)
  - **Redis** (`REDIS_URL`) for shared production rate limiting
  - **Private S3-compatible object storage** (`LISTING_IMAGES_BUCKET`, `VERIFICATION_DOCUMENTS_BUCKET`)
  - **External providers:** Meta WhatsApp (OTP), Resend (email), and future eKYC provider(s)

See [Architecture](./ARCHITECTURE.md) and [Launch readiness](./launch-readiness.md) for current boundaries, non-functional targets, and release gates.

---

## 2. Deployment strategies

### Strategy A: Single-Region Cloud VPC in India (Recommended for MVP + eKYC)

Deploy all three runtimes and managed services inside a single Indian cloud region — **AWS `ap-south-1` (Mumbai)** or **GCP `asia-south1` (Mumbai)**.

- **Compute:**
  - *AWS:* **ECS Fargate** (or App Runner with VPC connector) behind an **Application Load Balancer (ALB)**
  - *GCP:* **Cloud Run** (with Direct VPC Egress) behind a **Cloud Load Balancer**
- **Data & storage:**
  - Managed PostgreSQL + PostGIS (Amazon RDS / Cloud SQL)
  - Managed Redis (ElastiCache / Memorystore)
  - Private S3 / Cloud Storage buckets with **KMS encryption**
- **Network boundary:**
  - Only `apps/web` is exposed to public traffic through the ALB / Cloud Load Balancer (optionally fronted by Cloudflare).
  - `apps/api` and `apps/worker` run in **private subnets** with no direct public ingress.
  - `apps/web` communicates with `apps/api` over internal VPC DNS (`API_BASE_URL`) using `AUTH_PROXY_SECRET`.
- **Pros:**
  - Keeps `apps/api` off the public internet while keeping SSR/Server Action latency under 2 ms.
  - Provides a **static NAT Gateway egress IP** (required by most Indian eKYC providers for API allowlisting).
  - Satisfies Indian data residency, KMS encryption, automated backups, and audit requirements when eKYC is enabled.
- **Cons:**
  - Slightly higher baseline cost and initial IaC/VPC setup compared to a single VPS.

---

### Strategy B: Hardened Single-Region VPS / Docker Compose (Lowest-Cost Closed Pilot)

Run `apps/web`, `apps/api`, and `apps/worker` via Docker Compose (or Coolify/Dokploy) on 1–2 VPS instances in **Mumbai or Bengaluru** (e.g., AWS Lightsail/EC2, DigitalOcean `BLR1`, or E2E Networks), paired with managed PostgreSQL and private S3.

- **Pros:**
  - Lowest monthly cost and fastest setup for a small, synthetic-data or closed pilot.
  - Includes a static public IP out of the box.
- **Cons:**
  - Harder to achieve strict KMS key isolation, automated point-in-time recovery (RPO ≤ 15 minutes), single-AZ/instance resilience, and zero-downtime rollbacks.
  - **Migration note:** Migrate to **Strategy A** before processing real personal data or enabling eKYC.

---

### Strategy C: Hybrid Split — Vercel (`apps/web`) + Private Backend (`apps/api`, `apps/worker`, DB)

Host `apps/web` on Vercel and run `apps/api`, `apps/worker`, PostgreSQL, and Redis on AWS/GCP in India.

- **Pros:**
  - Zero-config Next.js preview deployments and edge asset caching.
- **Cons (important for this architecture):**
  - `apps/web` routes all data reads and mutations server-to-server through `API_BASE_URL`. Splitting `web` and `api` across clouds introduces cross-network latency on every SSR request and Server Action.
  - Forces `apps/api` to be publicly reachable over the internet (mitigated only by `AUTH_PROXY_SECRET`, WAF, and IP allowlists).
  - Harder to pass strict eKYC security/compliance reviews than keeping the full application inside one Indian VPC.

---

## 3. Architectural preparation for eKYC

The codebase already includes `UserVerification`, `VerificationDocument`, `ListingAuthorization`, `AuditLog`, and the `apps/worker` outbox. Prepare the deployment environment with these five controls so eKYC can be added without re-architecting infrastructure:

1. **Indian data residency:**
   - Keep PostgreSQL, Redis, S3 buckets, backups, and application logs strictly within Indian regions (`ap-south-1` / `ap-south-2` or `asia-south1` / `asia-south2`) to align with India's **DPDP Act** and eKYC provider terms (e.g., DigiLocker, PAN/CKYC, or licensed KUA/ASA aggregators).
2. **Static egress IP + isolated webhook ingress:**
   - Most Indian eKYC APIs require **IP allowlisting** for outbound API calls. Route `apps/api` and `apps/worker` outbound traffic through a **NAT Gateway with a static Elastic IP**.
   - When adding eKYC callbacks/webhooks, expose only the dedicated webhook path (e.g., `/api/v1/webhooks/ekyc`) via the load balancer/API Gateway with **HMAC signature verification** and **provider IP allowlisting**, keeping the rest of `apps/api` private.
3. **KMS encryption & retention rules on `VERIFICATION_DOCUMENTS_BUCKET`:**
   - Enable **SSE-KMS** (customer-managed key), block all public access, and configure S3 lifecycle rules to auto-expire/purge temporary KYC artifacts after review and retention windows.
   - Ensure structured logs (`LOG_LEVEL`) never record raw KYC identifiers (Aadhaar, PAN, DOB, or document payloads).
4. **Async eKYC processing via `apps/worker` (`pg-boss`):**
   - eKYC workflows involve user redirects, provider timeouts, and asynchronous webhook/polling confirmations. Dispatch eKYC verification state transitions, status-sync retries, and expiry checks through the existing transactional `OutboxEvent` + `pg-boss` worker with idempotency keys.
5. **Trusted ingress & shared rate limiting (`TRUSTED_PROXIES` + `REDIS_URL`):**
   - Terminate TLS at Cloudflare or the cloud load balancer, strip/overwrite client-supplied forwarding headers at the edge so one validated client IP reaches `apps/api`, and enable `REDIS_URL` so OTP, login, and eKYC initiation endpoints share rate limits across all API replicas.

---

## 4. Recommended rollout path

1. **Phase 1 — Pathankot Pilot (Strategy A, minimal sizing):**
   - Single-AZ RDS PostgreSQL + PostGIS, small ElastiCache Redis, 1 small Fargate/Cloud Run instance each for `apps/web`, `apps/api`, and `apps/worker`, and private S3 for `LISTING_IMAGES_BUCKET`.
   - Deploy checked-in Prisma migrations (`packages/db/prisma/migrations/`) and validate PostgreSQL/API integration, Meta WhatsApp OTP, Resend email, and S3 image signed URLs.
2. **Phase 2 — Real Personal Data & eKYC Enablement:**
   - Record legal/privacy approval (consent, retention, deletion, grievance).
   - Enable Multi-AZ RDS + automated backups with a tested restore exercise (RPO ≤ 15m, RTO ≤ 4h).
   - Enable KMS encryption and lifecycle policies on `VERIFICATION_DOCUMENTS_BUCKET`, attach a static NAT Gateway IP for eKYC provider allowlisting, and enable WAF rules in front of `apps/web` and the eKYC webhook endpoint.

---

## Related documents

- [Architecture](./ARCHITECTURE.md)
- [Database](./DATABASE.md)
- [Launch readiness](./launch-readiness.md)
- [MVP pending development, confirmations and blockers](./MVP_PENDING_DEVELOPMENT_CONFIRMATIONS_BLOCKERS.md)
