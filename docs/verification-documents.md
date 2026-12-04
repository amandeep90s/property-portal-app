# Verification document foundation

This is a **synthetic-data-only development foundation**, not a production
document workflow. It is disabled by default and refuses to operate unless
`NODE_ENV` is `development` or `test`. Do not upload real identity or property
documents before the legal and privacy review and remaining controls are
complete. An environment setting is not a guarantee that a file is synthetic.

## Routes

Routes require authentication and return `Cache-Control: no-store` on success.

- `POST /api/v1/verifications/drafts` accepts
  `{ "verificationType": "IDENTITY" }`, `DEALER_BUSINESS`, or
  `RERA_AGENT_REGISTRATION`. It creates a `NOT_SUBMITTED` draft. Only one
  draft per type is allowed per account.
- `POST /api/v1/verifications/:id/documents` accepts multipart form data with
  `documentType` and one `file`. Only the draft owner can upload. The current
  document is replaced on a subsequent upload while older versions are
  retained; each file has a 5 MiB limit. Identity accepts `PAN`, `VOTER_ID`,
  `DRIVING_LICENCE` and `PASSPORT`; the other types accept
  `BUSINESS_REGISTRATION` and `RERA_CERTIFICATE`, respectively. Aadhaar and
  `OTHER` are not accepted as document types.
- `POST /api/v1/verifications/:id/submit` moves the owner's draft to `PENDING`.
  It requires an active, email-verified account, a verified phone, exactly one
  current matching document, and a profile country/state/city recognized by
  `country-state-city`. The API checks that the current S3 object exists with
  the recorded size and AES256 encryption, and captures the package's canonical
  city name and country/state codes in an immutable submission-location
  snapshot. The transition and its audit record commit together. The object
  can still be altered or removed later if storage permissions allow it.
  Once submitted, a draft cannot be replaced or submitted again.
- `GET /api/v1/admin/verifications/:id/documents` lists metadata for a pending
  or under-review verification. `POST
/api/v1/admin/verifications/:id/documents/:documentId/access` returns a
  signed download URL valid for 60 seconds. Both require an active admin MFA
  session and an applicable `SELLER_VERIFICATION` grant against the immutable
  submission location. Self-review is denied.

PDF, PNG and JPEG uploads are checked for a matching file signature, but this
is **not** malware scanning, proof of document type, or a full file validation.
In particular, naming a file as an accepted type does not establish that it is
not Aadhaar. Original filenames are not retained, and object keys are random.
Prior document versions remain in private storage and are not accessible via
review URLs; they must not be deleted before a retention policy is approved.
Draft cancellation, owner download and deletion are not implemented. Synthetic
submission does not collect legal consent. Approval remains disabled.

## Storage setup

Use a dedicated AWS S3 bucket containing **only synthetic fixtures**, with all
four bucket-level Block Public Access settings enabled. Configure
`VERIFICATION_DOCUMENTS_ENABLED=true`, `VERIFICATION_DOCUMENTS_BUCKET` and
`VERIFICATION_DOCUMENTS_REGION` in the API environment, and supply AWS
credentials through the SDK's standard credential chain. Grant the API only
`s3:GetBucketPublicAccessBlock` on this bucket and `s3:PutObject`,
`s3:GetObject` and `s3:DeleteObject` on its `verification-documents/` prefix.

The API checks bucket-level public-access blocking before upload or issuing a
review URL, requests S3-managed AES256 encryption, and does not set a public
ACL. Enforce those settings with infrastructure policy and prevent later
changes; the runtime check cannot prevent configuration changes after it runs.
Verify that bucket policies, access points and IAM do not grant unintended
access. Signed URLs are bearer credentials: do not log or share them. They
remain usable until expiry even if an admin's grant is revoked.

The API audits uploads, replacements, submissions, document-list requests and
requests for review URLs.
It cannot tell whether or how often a signed URL is used. Enable and verify
S3 object-level access logging or CloudTrail data events, protect and retain
those logs under the approved policy, and restrict direct S3 access before
real document processing. A successful URL response is not proof of download.

S3 and PostgreSQL are not one transaction. Failed uploads attempt object
cleanup; a network or commit ambiguity can still leave an orphan or a record
whose state needs investigation. Monitor the emitted storage-key reconciliation
messages, compare against database references before removing objects, and
account for object versions. Do not configure a lifecycle rule that deletes
referenced objects. A tested reconciliation and retention/deletion process is
required before handling real data.

## Validation and release blockers

After building, the API tests use mocks for S3 and opt into PostgreSQL tests
when `ADMIN_AUTH_INTEGRATION_DATABASE_URL` points to a disposable database with
all migrations applied, including the document-version migration. Test a real
private bucket only from an authorized environment with synthetic files;
verify public access is blocked and audit events are emitted. Admin CITY
grants must use the exact canonical country/state/city values stored in the
submission snapshot.

Before any real-data release, complete legal/privacy review, the consent
notice and retention/grievance policies, consent collection and withdrawal,
draft cancellation and deletion, malware/file-content controls,
actual-download auditing, shared abuse limits, object/database reconciliation,
and security and authorization testing.
