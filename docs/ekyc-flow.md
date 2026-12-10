# GitHub Copilot Agent Prompt — Property Portal eKYC & Account Verification

You are acting as a Senior Solution Architect and Full-Stack Engineer working on my Property Portal marketplace project.

Your task is to **inspect the existing repository and implement a secure, scalable, role-based eKYC and account verification system** for property dealers, property owners, builders/developers, landlords, and service providers.

The goal is to establish trust on the marketplace by verifying user identity, business credentials, and listing authority separately.

## 1. First: Inspect the Existing Repository

Before making any code changes:

- Inspect the complete monorepo structure.
- Read `AGENTS.md`, README files, architecture documentation, and existing coding rules.
- Identify the frontend application, backend API application, shared packages, authentication implementation, authorization system, database schema, file upload infrastructure, and admin dashboard.
- Inspect existing user roles, account types, profile models, listing models, and status enums.
- Review existing API proxy/server-method integration patterns between the frontend and backend.
- Follow the existing architectural and coding patterns.
- Reuse existing authentication, authorization, validation, UI components, storage infrastructure, and shared packages wherever possible.
- Do not create duplicate implementations of existing functionality.
- Do not introduce unnecessary dependencies or architectural changes.

If a required infrastructure component is missing, propose the smallest appropriate addition and implement it consistently with the project architecture.

## 2. Verification Scope

Implement a verification system supporting these account types:

### Property Dealer

- Individual identity verification
- Mobile and email verification
- Dealer/business name
- Business address
- Business registration or supporting credentials, if applicable
- Optional agency/office details
- Identity verification status
- Business verification status

### Property Owner / Landlord

- Individual identity verification
- Mobile and email verification
- Property ownership evidence or authorization to list
- Ownership/authority verification status
- Ability to submit verification evidence for individual properties

### Builder / Developer

- Identity verification of the responsible person
- Company/business verification
- Company registration or supporting documentation
- Project-specific credentials
- RERA registration details where applicable and legally relevant
- Business and project verification status

### Service Provider

- Individual identity verification
- Mobile and email verification
- Business details, if applicable
- Service-category-specific supporting credentials
- Professional certifications where relevant
- Provider verification status

Make the system extensible so additional account types and verification requirements can be added later.

## 3. Separate Verification Levels

Do not treat all verification as a single boolean field.

Implement separate verification dimensions:

- `IDENTITY_VERIFICATION`
- `BUSINESS_VERIFICATION`
- `OWNERSHIP_VERIFICATION`
- `LISTING_AUTHORITY_VERIFICATION`
- `PROFESSIONAL_CREDENTIAL_VERIFICATION`

The verification of an individual's identity must never automatically mean that they own a property or are authorized to sell/rent it.

Each verification dimension should have its own status, review history, evidence references, and timestamps.

## 4. Verification Statuses

Use appropriate enums or equivalent types following the existing codebase conventions.

Suggested statuses:

- `NOT_STARTED`
- `PENDING`
- `IN_REVIEW`
- `VERIFIED`
- `REJECTED`
- `EXPIRED`
- `REVERIFICATION_REQUIRED`
- `SUSPENDED`

Implement valid status transitions.

Examples:

- NOT_STARTED → PENDING
- PENDING → IN_REVIEW
- IN_REVIEW → VERIFIED
- IN_REVIEW → REJECTED
- VERIFIED → EXPIRED
- VERIFIED → REVERIFICATION_REQUIRED
- VERIFIED → SUSPENDED

Ensure invalid transitions are rejected by the backend.

Do not allow users to directly set their own verification status to VERIFIED.

## 5. User Verification Workflow

Implement the following user flow:

1. User registers and logs in.
2. User selects or confirms their account type.
3. User verifies their mobile number and email through the existing authentication system.
4. User opens the Account Verification section.
5. User views the required verification steps based on their account type.
6. User provides their legal name and required profile details.
7. User accepts the verification privacy notice and provides explicit consent for the relevant processing.
8. User uploads required verification documents or starts a supported external eKYC flow.
9. User completes selfie/liveness verification if supported by the selected provider.
10. User submits the verification request.
11. The request moves to PENDING or IN_REVIEW.
12. Admin reviews the verification request or an authorized provider returns its result.
13. User receives the verification outcome.
14. Verified badges and account permissions are updated based on the result.

Allow users to view their verification progress.

If a request is rejected, display an understandable reason and allow the user to correct the issue and resubmit, subject to configured retry limits.

## 6. Manual Verification — MVP

Implement a complete manual verification workflow first.

Required features:

- Document upload
- Document type selection
- Document submission
- Secure storage
- Verification request creation
- Admin review queue
- Admin document preview/download through secure access
- Approve verification
- Reject verification
- Request additional documents
- Add internal review notes
- Record rejection reason
- User notification when the status changes
- Verification history
- Admin audit trail

Support document types through configurable enums or master data.

Suggested document types:

- GOVERNMENT_ID
- BUSINESS_REGISTRATION
- OWNERSHIP_DOCUMENT
- AUTHORIZATION_LETTER
- PROFESSIONAL_CERTIFICATE
- ADDRESS_PROOF
- OTHER

Do not assume every document type is required for every account type.

Build a configurable verification requirement matrix for account types and verification dimensions.

## 7. External eKYC Provider Architecture

Prepare the backend for future third-party eKYC integration.

Create a provider abstraction/interface so providers can be integrated without rewriting the verification business logic.

Suggested capabilities:

- Identity document verification
- OCR/document extraction
- Selfie verification
- Face matching
- Liveness detection
- Verification result retrieval
- Verification status callbacks/webhooks

Create a provider adapter architecture, such as:

- `VerificationProvider`
- `VerificationProviderFactory`
- `ManualVerificationProvider`
- Future provider adapters such as Signzy or HyperVerge

Follow existing naming and architectural conventions rather than copying these names blindly.

Requirements:

- Do not hardcode any provider credentials.
- Use environment variables and existing configuration patterns.
- Validate provider webhook signatures.
- Handle provider timeouts and failures.
- Support idempotent callbacks.
- Store provider transaction references.
- Prevent duplicate verification attempts.
- Avoid exposing provider secrets to the frontend.
- Do not fake a successful provider response.
- Do not claim automated eKYC is active when only manual verification is implemented.
- If no provider credentials are configured, use the manual verification flow.

Document the integration contract and required environment variables.

## 8. Identity and Aadhaar Privacy Safeguards

The application will operate in India.

Implement secure privacy-by-design practices.

Important requirements:

- Do not build direct UIDAI Aadhaar authentication unless the required authorization and compliance are established.
- Do not store raw Aadhaar numbers by default.
- Do not store Aadhaar biometrics.
- Do not assume that uploading an Aadhaar image gives the portal unrestricted rights to process or retain it.
- Prefer compliant third-party verification, supported offline verification, or other suitable identity documents.
- Collect only the data required for the selected verification process.
- Obtain explicit consent before starting identity verification.
- Record consent version, timestamp, and purpose.
- Provide a privacy notice explaining why verification information is collected.
- Define retention and deletion policies.
- Restrict access to verification documents.
- Avoid exposing identity information in API responses.
- Avoid logging sensitive document contents, identity numbers, selfie data, or provider secrets.
- Implement secure document deletion or retention-expiry workflows where required.
- Make the system adaptable to applicable Indian data protection and identity verification requirements.

Do not assume that an ID document being verified establishes legal ownership of a property.

## 9. Secure Document Storage

Reuse the existing file storage solution.

If storage is not already implemented, introduce an appropriate private object-storage solution following project conventions.

Requirements:

- Verification documents must not be publicly accessible.
- Do not store private documents in public listing image directories.
- Use private storage buckets or equivalent.
- Store document metadata and storage references in the database.
- Validate file MIME type and extension.
- Validate maximum file size.
- Restrict supported file formats.
- Prevent unsafe filenames and path traversal.
- Apply malware scanning if supported by the existing infrastructure.
- Generate short-lived signed URLs for authorized document viewing.
- Do not expose permanent public URLs.
- Only the document owner and explicitly authorized verification administrators should be able to access submitted documents, subject to the configured workflow.
- Do not return document storage keys in public APIs.
- Avoid copying documents unnecessarily.

## 10. Database and Prisma Implementation

Inspect the current Prisma schema and implement the verification entities using existing conventions.

Possible entities:

### UserVerification

- id
- userId
- accountType
- verificationDimension
- status
- provider
- providerReference
- verifiedName, only if justified and permitted
- verifiedAt
- expiresAt
- rejectionReason
- reviewedBy
- createdAt
- updatedAt

### VerificationAttempt

- id
- verificationId
- attemptNumber
- provider
- providerReference
- status
- submittedAt
- completedAt
- failureCode
- failureReason
- createdAt

### VerificationDocument

- id
- verificationId
- documentType
- storageReference
- mimeType
- fileSize
- status
- uploadedAt
- reviewedAt
- expiresAt

### VerificationConsent

- id
- userId
- verificationId
- consentType
- consentVersion
- acceptedAt
- purpose

### VerificationAuditLog

- id
- verificationId
- actorId
- action
- previousStatus
- newStatus
- reason
- metadata
- createdAt

### BusinessVerification

- id
- userId
- businessName
- businessType
- businessAddress
- registrationNumber, only when applicable
- status
- verifiedAt
- createdAt
- updatedAt

### ListingVerification

- id
- listingId
- ownerId
- verificationType
- status
- evidenceReference
- reviewerId
- reviewedAt
- rejectionReason
- createdAt
- updatedAt

Adjust this schema based on the current repository and avoid redundant tables or fields.

Requirements:

- Correct relationships and foreign keys
- Appropriate unique constraints
- Indexes for admin queues and user lookups
- Soft deletion or retention-compatible deletion where necessary
- Migration files
- Updated Prisma client
- Seed/configuration data where appropriate

Never store complete identity documents directly as database binary fields unless the existing architecture has a compelling, secure reason.

## 11. Backend API Implementation

Implement verification APIs following the existing NestJS module/controller/service/DTO patterns.

Suggested endpoints:

### User APIs

- `GET /verification/requirements`
- `GET /verification/me`
- `GET /verification/me/history`
- `POST /verification/identity/start`
- `POST /verification/identity/submit`
- `POST /verification/documents`
- `DELETE /verification/documents/:id`
- `POST /verification/submit`
- `POST /verification/resubmit`
- `GET /verification/listings/:listingId`
- `POST /verification/listings/:listingId/submit`

### Admin APIs

- `GET /admin/verifications`
- `GET /admin/verifications/:id`
- `POST /admin/verifications/:id/approve`
- `POST /admin/verifications/:id/reject`
- `POST /admin/verifications/:id/request-documents`
- `POST /admin/verifications/:id/suspend`
- `POST /admin/verifications/:id/revoke`
- `GET /admin/verifications/:id/audit-log`

### Provider APIs

- `POST /verification/provider/webhook`
- Provider-specific callback handling where necessary

These are proposed endpoints. Follow existing API naming and versioning conventions.

Requirements:

- Use proper DTOs and validation.
- Use Zod or the project's existing validation strategy.
- Enforce authentication.
- Enforce role-based authorization.
- Enforce ownership checks.
- Enforce admin permissions.
- Validate status transitions.
- Prevent unauthorized document access.
- Prevent users from approving their own verification requests.
- Apply rate limits to submission and retry endpoints where appropriate.
- Use transactions where needed.
- Make provider callbacks idempotent.
- Add proper error handling.
- Return consistent API response structures.
- Never expose internal review notes to regular users.

## 12. Account Permissions and Listing Rules

Integrate verification with the existing account and listing lifecycle.

Suggested rules:

- Unverified users may create accounts and complete profiles.
- Users may start verification before listing creation.
- Users cannot publish listings until the configured verification requirements are satisfied.
- Users may save drafts while verification is pending.
- Admins may configure account-type-specific requirements.
- A verified dealer does not automatically have verified ownership of every property they list.
- Each property listing may require separate ownership or listing-authority verification.
- Rejected or suspended users must not bypass verification by creating duplicate accounts.
- Expired verification must trigger the configured re-verification policy.
- Admins must be able to suspend verification and account publishing privileges when necessary.

Do not break the current listing lifecycle. Integrate verification into existing authorization and listing status logic.

## 13. Frontend Implementation

Implement responsive UI following the existing Next.js, Tailwind CSS, shadcn/ui and shared component conventions.

### User Dashboard

Add an Account Verification section containing:

- Verification overview
- Account type
- Verification progress
- Identity verification status
- Business verification status
- Listing authority status where applicable
- Required document checklist
- Upload document interface
- Consent confirmation
- Submit verification action
- Pending review state
- Rejection reason
- Additional-document request
- Retry/resubmission action
- Verification history
- Re-verification reminder

### Admin Dashboard

Create a verification management interface containing:

- Verification request list
- Search
- Filters by account type
- Filters by verification dimension
- Filters by status
- Submission date filters
- User profile summary
- Submitted documents
- Secure document preview
- Verification history
- Audit log
- Approve action
- Reject action
- Request additional documents action
- Suspend/revoke action
- Review notes
- Confirmation dialogs for sensitive actions

Use accessible UI patterns, loading states, empty states, error states, and success notifications.

### Public Marketplace

Display appropriate badges on:

- Dealer profiles
- Owner profiles
- Builder profiles
- Service provider profiles
- Property listing cards
- Property detail pages

Badge labels must accurately communicate what was verified.

Examples:

- Identity Verified
- Business Verified
- Listing Authority Checked

Do not display a generic "100% Verified Property" badge unless a clearly defined, documented verification process supports that claim.

## 14. Notifications

Reuse the existing notification system.

Notify users when:

- Verification is submitted
- Verification enters review
- Verification is approved
- Verification is rejected
- Additional documents are requested
- Verification expires
- Re-verification is required
- Verification is suspended or revoked

Support email and in-app notifications if available.

Do not introduce WhatsApp or SMS provider dependencies unnecessarily.

## 15. Security, Testing and Quality

Implement:

- Unit tests
- Service tests
- API integration tests
- Authorization tests
- Document access security tests
- Status transition tests
- Provider webhook tests
- Duplicate submission tests
- Invalid file upload tests
- Admin action tests
- Privacy-sensitive response tests

Test cases must include:

- A user cannot approve their own verification.
- A user cannot view another user's private verification documents.
- A regular user cannot call admin verification endpoints.
- A verified identity does not automatically verify listing ownership.
- A user cannot publish listings if required verification is incomplete.
- Invalid status transitions are rejected.
- Repeated provider webhooks do not create duplicate actions.
- Failed provider integration does not mark a user as verified.
- Rejected verification can be resubmitted under the configured rules.
- Suspended verification cannot be bypassed.
- Sensitive identity data is not exposed in public API responses or logs.

Follow existing lint, formatting, testing, and type-checking standards.

## 16. Documentation

Create or update documentation following the repository's current docs structure.

Include:

- Verification system architecture
- Verification workflow
- Account type and verification requirement matrix
- Database schema explanation
- API documentation
- Admin workflow
- Provider integration architecture
- Environment variables
- Document storage and security
- Consent and privacy requirements
- Status transition rules
- Badge definitions
- Testing instructions
- Deployment considerations
- Future automated eKYC integration steps

## 17. Implementation Strategy

Implement this feature incrementally.

### Phase 1 — Foundation

- Database schema
- Verification enums and models
- Requirement matrix
- Verification module
- Status transitions
- Basic APIs

### Phase 2 — Manual Verification

- Document upload
- Secure storage
- User submission flow
- Admin review workflow
- Audit log
- Notifications

### Phase 3 — Marketplace Integration

- Account verification dashboard
- Public badges
- Listing publishing restrictions
- Listing-specific authority verification

### Phase 4 — Provider Readiness

- Provider abstraction
- Manual provider adapter
- Provider transaction references
- Webhook infrastructure
- Integration documentation

### Phase 5 — Testing and Hardening

- Security tests
- Authorization tests
- Integration tests
- Error handling
- Privacy checks
- Documentation and deployment review

Complete each phase with working code and tests.

## 18. Copilot Execution Rules

- Do not blindly generate the entire feature in one large change.
- Inspect existing files before modifying them.
- Keep the implementation modular and maintainable.
- Reuse existing shared packages.
- Avoid duplicate business logic.
- Avoid unnecessary dependencies.
- Do not hardcode secrets or sensitive information.
- Do not introduce fake verification logic.
- Do not mark a user verified without a valid authorized review or provider result.
- Do not expose private documents publicly.
- Do not break existing authentication, profiles, listing creation, search, or admin functionality.
- Use backward-compatible migrations where practical.
- Follow the project's existing API proxy/server-method integration pattern.
- Ensure frontend-to-backend communication uses the existing architecture rather than calling internal API services inconsistently.
- Do not skip tests or documentation.
- If a requirement conflicts with the existing architecture, explain the conflict and propose the smallest suitable adjustment.
- Ask for clarification only when a genuine blocking decision cannot be safely inferred from the repository.

## Final Deliverables

At completion, provide:

1. Summary of implemented functionality
2. Files created and modified
3. Database schema and migration summary
4. API endpoint list
5. Frontend pages and components added
6. Admin verification workflow
7. Security and privacy safeguards
8. Test results
9. Required environment variables
10. Commands to run migrations, tests, and the application
11. Remaining tasks for future external eKYC provider integration
12. Any limitations or compliance decisions that require legal review

Start by inspecting the repository and reporting the current architecture and implementation plan. Then proceed with implementation in manageable phases.
