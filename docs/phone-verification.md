# WhatsApp phone verification

The API supports first-time phone verification using Meta's WhatsApp Cloud API.
Changing an already verified number is not supported. An OTP proves control of
the WhatsApp account receiving it; it does not by itself prove legal identity
or ownership of a SIM card. Real-data processing and launch remain subject to
the PRD's legal, privacy and operational gates.

## API

Both routes require an authenticated session. Successful responses include
`Cache-Control: no-store`.

- `POST /api/v1/auth/otp/request` accepts
  `{ "phone": "+919876543210", "whatsappOptIn": true }`. The phone must use
  canonical E.164 format. Before sending this request, the client must show
  the user: "I agree to receive a WhatsApp verification code at this number."
  A successful response contains `requestId` and `expiresAt`, not the code.
  The opt-in timestamp and notice version are recorded with the request.
- `POST /api/v1/auth/otp/verify` accepts
  `{ "requestId": "<uuid>", "code": "123456" }`. A successful verification
  atomically saves the phone number and verified timestamp, consumes the code,
  and writes an audit record. The phone must not already belong to another
  account.

Codes have six digits, expire after 10 minutes and allow five incorrect
guesses. A new request invalidates earlier pending codes for the account.
There is a 60-second cooldown for both the account and target phone, a limit of
five requests per account per hour, and five per phone per 24 hours. Limits
include failed deliveries and use PostgreSQL locks across API instances.
Per-IP route limits are additionally process-local; configure shared IP
limiting and trusted proxies before deployment. Retain OTP request records for
at least 24 hours so cleanup does not bypass the phone limit; define a
privacy-approved retention and deletion schedule. Codes are HMACed with a
separate key and are cleared after use, lockout, expiry during verification,
or a known delivery failure.

## Configuration and testing

Apply the WhatsApp phone-verification migration and regenerate the Prisma
client. Configure these values in `apps/.env` or the API process environment:

- `PHONE_OTP_HMAC_KEY`: a random 32-byte key encoded as 64 hex characters.
  Keep it separate from the database, and use the same key on every API
  instance. Coordinated rotation invalidates pending codes; do not run
  different keys concurrently.
- `WHATSAPP_ACCESS_TOKEN`: a server-side Meta token with permission to send
  WhatsApp messages.
- `WHATSAPP_PHONE_NUMBER_ID`: the sending business phone-number ID.
- `WHATSAPP_GRAPH_API_VERSION`: the supported Graph API version, such as
  `v26.0`; confirm the current supported version in Meta's documentation.
- `WHATSAPP_AUTH_TEMPLATE_NAME` and `WHATSAPP_AUTH_TEMPLATE_LANGUAGE`: an
  approved authentication template with one code body parameter and a
  copy-code button, in the configured language. Configure the template's
  stated validity to match the 10-minute API expiry.

Keep tokens and keys in a secrets manager; do not commit them or paste them in
chat. The API does not create templates, handle delivery webhooks, or provide
an alternative channel. A successful Meta response means the message was
accepted, not necessarily delivered. Provider failure is surfaced to the
client, and the associated pending code is invalidated.

Unit/HTTP tests mock the provider and do not call Meta. PostgreSQL integration
tests are opt-in: set `PHONE_OTP_INTEGRATION_DATABASE_URL` only to a disposable
database with all migrations applied, build the workspace, and run the API test
suite. The test uses a transaction that rolls back its fixtures. Validate real
delivery, template configuration, provider permissions and failure behavior
from an authorized machine with a test recipient before deployment.
