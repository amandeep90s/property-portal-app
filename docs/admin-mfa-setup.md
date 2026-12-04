# Admin MFA setup

This is a development foundation. The MFA migration, PostgreSQL concurrency
and rate-limit behavior, login flow and operating procedures still need
integration testing and security review. Scoped permission enforcement,
administrative review routes, recovery codes and an admin frontend are not yet
implemented. Do not expose privileged routes until unexpired grants and city
scope are enforced on every query and mutation, and sensitive access is audited.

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
