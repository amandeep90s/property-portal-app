# Admin MFA setup

This is a development foundation. The user confirmed the MFA migration, build
and existing tests passed on another machine. PostgreSQL concurrency, rate-limit
behavior, end-to-end provisioning and operating procedures still need
integration testing and security review. Recovery codes and an admin frontend
are not yet implemented.

## Dashboard

`GET /api/v1/admin/dashboard` requires an active admin MFA session and returns
aggregate counts with `Cache-Control: no-store`. The `verificationQueue`
object counts pending and under-review records accessible under current
`SELLER_VERIFICATION` grants, excluding the admin's own submissions. The
`listings` object counts non-deleted `PENDING_REVIEW` and `PUBLISHED` listings
accessible under current `LISTING_MODERATION` grants. Each object is `null`
when the caller lacks that permission; an authorized scope with no records
returns zero counts. Global grants include records in any city, including
unassigned verification locations; city grants apply to matching stored
locations. Overlapping grants do not duplicate counts.

The published count is a status count, not the PRD's active inventory metric:
expiry and other publication rules are not yet implemented. Counts are read in
one database statement and a dashboard-view audit is recorded transactionally
without subject IDs or count values. No user totals, enquiry metrics or other
analytics are included. PostgreSQL scope, revocation and API tests must be run
on a configured machine before deployment.

## User management

- `GET /api/v1/admin/users` lists non-deleted, non-admin users with their ID,
  email, username, status and creation time. `page` and `pageSize` default to
  1 and 20, and page size is at most 50.
- `PATCH /api/v1/admin/users/:id/status` accepts
  `{ "status": "SUSPENDED", "reason": "..." }` or status `ACTIVE` to
  reactivate. The non-empty reason is stored in the audit record; do not
  include sensitive personal information. Only verified ACTIVE accounts can
  be suspended and only verified SUSPENDED accounts can be reactivated.

Both routes require an admin MFA session and a GLOBAL `USER_SUPPORT` grant;
city grants do not authorize account-wide actions or list access. The list
returns empty without a global grant. Changes to admin accounts, the actor's
own account, deleted accounts, pending accounts, nonexistent users and
unauthorized or already-completed transitions return 404. Responses are
non-cacheable. User-list reads and successful status changes are audited in
the same transaction; list audit records contain pagination but no user data.

Each change increments the user's session version and revokes refresh tokens
transactionally. Old access tokens remain invalid after reactivation; a user
must sign in again. Ordinary login and refresh lock and recheck the user's
status and session version before creating a session. Legacy access tokens
without a version remain valid only while the stored version is zero.
Requests already authorized before a suspension may still be in flight.

Apply the session-version migration and deploy the updated authentication
code to **all** API instances before enabling user status changes. Older
instances do not enforce the version and must not serve requests concurrently
with status changes. Run the authentication, admin user and PostgreSQL scope,
audit and concurrent-session tests on a configured machine before deployment.
The concurrency test commits temporary fixtures and deletes them by ID; use a
disposable database. Admin-role changes and grant revocation still require
coordinated operations as described below.
Suspension does not change listing status; public listing visibility and
moderation rules remain unimplemented.

## Permission enforcement

`GET /api/v1/admin/access/me` requires an admin MFA session and returns only
the caller's current grants. This response is informational, not an
authorization decision for a resource.

The API provides a database predicate for GLOBAL or CITY permissions. It checks
the current account, MFA session, permission, grant expiry and matching
country/state/city within the resource query. A city grant never authorizes a
global-only operation; matching uses exact stored values. Missing or malformed
location grants do not authorize access. Future admin routes must put this
predicate in each actual read or mutation, using database columns for the
resource's location rather than client-supplied location claims. For mutations,
audit the action in the same transaction; audit sensitive evidence reads before
returning data. The helper is not a guard automatically protecting routes.
Revocations and expiries are evaluated at the start of each database statement;
coordinate concurrent sensitive operations with grant changes when stricter
serialization is required.

Opt-in PostgreSQL integration tests use
`ADMIN_AUTH_INTEGRATION_DATABASE_URL`. Point it only at a disposable database
with all migrations applied; it writes test fixtures in a transaction and
rolls them back. After building, run `pnpm --filter api test` with that variable
set to exercise scope, session and verification review checks. Without it,
those tests are skipped.

## Verification review

- `GET /api/v1/admin/verifications` lists pending and under-review records,
  using `page` (1–10,000, default 1) and `pageSize` (1–50, default 20).
- `POST /api/v1/admin/verifications/:id/start-review` transitions a pending
  record to under review.
- `POST /api/v1/admin/verifications/:id/reject` rejects an under-review record
  with `{ "reason": "..." }`. The reason is visible to the submitter and stored
  in the audit log; do not include sensitive identity data or secrets.
- `POST /api/v1/admin/verifications/:id/approve` always returns 503. Approval
  must remain disabled until evidence review and phone verification are
  implemented and legal/privacy prerequisites are satisfied.

These routes require an active admin MFA session. The queue and transitions
apply `SELLER_VERIFICATION` permission and location checks inside their database
statements, and self-review is excluded. A queue request with no matching grant
returns an empty list. Out-of-scope,
nonexistent and unavailable records return the same 404 for transitions.
Queue reads and successful transitions are audited transactionally. The queue
contains no document data. A disabled-by-default, synthetic-only document
foundation provides separate scoped access routes; see
[Verification documents](verification-documents.md). Submission and approval
are restricted to synthetic development/testing and disabled, respectively.

The verification-location migration adds a country/state/city snapshot that
cannot be changed once set. New submission workflows must populate it from a
validated location at submission time. Existing records remain unassigned:
city-scoped admins cannot review them, while global admins can. If the original
submission location can be established, a trusted operator may backfill an
unassigned snapshot once using parameterized statements and an audit record in
the same transaction. Do not infer the original location from the seller's
current editable profile. Correcting an already-set snapshot requires a new
submission and an audited operating process.

The migration, review routes, audit rollback and PostgreSQL scope tests are
new and still require validation on a working database before deployment.

## Session behavior

`POST /api/v1/auth/admin/login` accepts `email`, `password` and a six-digit
`code`. It creates a 15-minute MFA session that cannot be refreshed. Signing
out, changing or disabling the credential, changing account status or password,
or changing the ADMIN role revokes the session. Password-only login, existing
access tokens and normal refresh tokens cannot be used while the account has
the ADMIN role. Admins must not also have seller roles.

TOTP accepts the current or previous 30-second time step; an accepted step
cannot be reused. `admin_mfa_credentials.last_used_at` stores the start of the
accepted time step, not the precise login time.

The route counts requests across API instances per normalized email: five per
ten-minute fixed window, including successful requests. It stores an HMAC of
the email using `JWT_ACCESS_SECRET`; changing that secret resets the limit and
invalidates access tokens. Schedule cleanup of old rows, for example:

```sql
DELETE FROM admin_login_limits WHERE window_start < CURRENT_TIMESTAMP - INTERVAL '1 day';
```

Per-IP limits still use process-local memory. Configure shared IP limiting and
trusted proxies before deploying.

## Offline bootstrap

The first admin and MFA credential must be provisioned by a trusted operator
offline. There is no password-only enrollment endpoint.

1. Apply the MFA migration and regenerate the Prisma client. Set
   `ADMIN_MFA_ENCRYPTION_KEY` to a securely generated random 32-byte key encoded
   as 64 hex characters. Keep it in a secrets manager, separate from database
   backups. All API instances and the provisioning process must use the same
   key. Losing it requires re-enrollment; rotating it requires coordinated
   re-encryption or re-enrollment of every credential.
2. Select an active, email-verified account without seller roles. Build the API,
   set the key in the operator's process environment, and run from `apps/api`:

   ```sh
   node scripts/provision-admin-mfa.mjs <user-uuid>
   ```

   Use a private terminal: the output contains a secret authenticator URI.
   Import it into the admin's authenticator without sending it to a third-party
   QR service. Never save or log the URI. The other output is the encrypted
   credential.

3. Using a trusted database session and parameterized statements, transactionally
   grant the `ADMIN` role, insert `admin_mfa_credentials` with that user ID,
   encrypted credential, `enabled_at` and `updated_at` set to the current time,
   and `last_used_at` null. Grant only the required `admin_access_scopes` and
   record the bootstrap and grants in the audit log. Verify the account and
   scopes before committing. The initial grantor may be the first admin.
4. Sign in with a newly generated code and verify logout and session expiry.
   Never write the plaintext secret or a TOTP code to the database or audit log.
   Disable or replace a credential using a controlled, audited database
   operation; the migration revokes its active admin sessions.
