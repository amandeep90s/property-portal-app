# Public information pages

Scope for the public FAQ, contact form and team overview pages.

## FAQ

- Explain property search using the available purpose, property type, location,
  price, area and sorting filters.
- Describe the consented seller-contact flow and keep marketing opt-in separate.
- Explain listing moderation and distinguish phone, identity, dealer-business
  and listing-authority checks. Do not imply that every listing detail is
  independently verified or that a check guarantees suitability.
- Describe public location and contact privacy, and the status-only privacy
  request workflow, using the current API behavior.
- Keep answers consistent with implemented product behavior and available in
  Punjabi, English and Hindi.

## Contact form

- Provide a public contact page with name, email and message fields.
- A feature-owned server action validates the shared contract and sends the
  message through the rate-limited API to a server-configured admin inbox.
  The API returns success only after the email provider accepts the message.
- Contact delivery remains disabled unless explicitly enabled after the
  documented privacy/legal gate and a support inbox is configured. An
  unavailable service returns an error, never a success-shaped response; the
  web form disables its fields when the API reports unavailable.
- The form explains that the details are sent to support and asks users not to
  include sensitive information. Do not invent public contact details.

## Team overview

- Provide one public team overview page.
- Show three clearly labeled example profiles with generic avatar placeholders
  until the owner supplies and approves real team details. Do not present
  sample names, roles or biographies as facts, or invent photos or credentials.

## Acceptance outcomes

- Public routes are linked from the shared footer and render in Punjabi, English
  and Hindi.
- Pages follow the shared design system and responsive/accessibility standards.
- FAQ answers do not make unsupported verification, privacy or legal claims.
- Contact submission validates input, preserves values on failure and reports
  provider acceptance without claiming confirmed inbox delivery.
- Example team profiles are clearly labeled and replaced with confirmed
  information before presenting actual team members.

Runtime, rate-limit, live delivery, responsive and browser validation remain
outstanding. Contact email is sent synchronously and is not stored in an
application queue; a network timeout can leave delivery status uncertain.
