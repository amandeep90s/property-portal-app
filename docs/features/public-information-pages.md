# Public information pages

Scope for the public home, about, FAQ, contact form and team overview pages.

## Home and about

- `/` is the marketplace landing page, with a split, image-led hero, integrated
  purpose/type/locality search for Pathankot, property/goods/service entry links,
  separate public inventory carousels, a three-step explanation, illustrative
  testimonials and seller/contact calls to action.
- Search submits to `/listings` with the selected fields in its query string.
  The existing full discovery screen retains its filters, validation and
  URL-backed state there. Old root search URLs with recognized filter keys
  redirect to `/listings`, preserving filter values, including empty locations.
- Featured properties and goods are the newest eligible public Pathankot offers;
  featured services are a bounded selection from the public directory, whose
  service areas may differ. Neither selection implies paid promotion,
  endorsement or a new trust check. Do not invent inventory or photos.
- At the owner's request, homepage cards without photos use local SVG
  placeholder illustrations with a visible localized caption and accessible
  description. These are not photos of the advertised records. The hero shows
  both illustrations even if inventory is empty or unavailable; failed queries
  never create fictional offers. Search/detail pages share the same labeled
  artwork when their public data has no imagery. Property previews use the
  public gallery API and prefer eligible cover photos, as do detail galleries.
- Property cards preserve the supplied price basis and optional specifications.
  Goods cards distinguish asking prices from rental rates and show the rental
  period. Goods remain separate from property search and link to `/goods`.
- The homepage goods action owns its typed Pathankot query and uses the goods
  contract's `NEWEST` default. Property discovery's lowercase `newest` is not a
  valid goods sort; do not reuse that enum across the two verticals.
- Each carousel has named previous/next buttons, keyboard and drag navigation,
  and responsive slides. Inventory has independent loading, empty and
  recoverable error states; API access stays behind feature-owned server actions.
- At the owner's request, testimonial examples are fictional and labeled both
  at section and card level. Replace them with approved, consented feedback
  before presenting real customer stories. They are not approved API reviews.
- `/about` contains clearly labeled draft company copy, vision, mission and
  approach. Do not present placeholder content as confirmed company history,
  achievements or credentials.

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
  web form prevents editing and submission when the API reports unavailable,
  including a 503 returned after initial page load. An availability-recheck
  control refreshes server status without discarding recoverable form values.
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
- Public header navigation includes Home, Properties, Goods and Services,
  centered independently of the brand and account controls on desktop.
  Home also appears in visitor and signed-in mobile menus.
- Home search arrives at `/listings` with purpose, property type, locality and
  Pathankot location prefilled; legacy shared searches retain their criteria.
- Carousels work with keyboard, touch and translated accessible controls; no
  horizontal page overflow occurs at 320, 390, 768, 1024 and 1440 px.
- Placeholder captions remain visible in both themes and all three locales;
  neither artwork nor sample testimonials may imply real photos or endorsements.
- Pages follow the shared design system and responsive/accessibility standards.
- FAQ answers do not make unsupported verification, privacy or legal claims.
- Contact submission validates input, preserves values on failure and reports
  provider acceptance without claiming confirmed inbox delivery.
- Example team profiles are clearly labeled and replaced with confirmed
  information before presenting actual team members.

Runtime, rate-limit, live delivery, responsive and browser validation remain
outstanding. Contact email is sent synchronously and is not stored in an
application queue; a network timeout can leave delivery status uncertain.
On the testing machine, configure `RESEND_API_KEY`, `EMAIL_FROM`,
`CONTACT_ADMIN_EMAIL` and, only after privacy/legal approval,
`CONTACT_FORM_ENABLED=true` in the API environment. Retain the existing web
`API_BASE_URL` and matching web/API `AUTH_PROXY_SECRET` setup.
