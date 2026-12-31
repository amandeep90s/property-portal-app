# Header advertising

The first release supports free, admin-assisted text placements in the public
header ticker. Advertisers contact Grihzo through its existing business
channels; an administrator with global `CONFIGURATION` access creates and
schedules the campaign. There is no advertiser account, checkout, pricing,
invoice or refund flow.

## Campaign flow

1. An administrator records the advertiser name, localized English/Punjabi/
   Hindi ticker text, destination, whether it should open in a new tab, display
   order and start/end times.
2. Saving creates a scheduled campaign. The API validates the destination and
   date order; every create/update is audited.
3. The public endpoint returns only scheduled campaigns whose time window is
   currently active. Paused, cancelled, draft and expired campaigns stay out
   of the ticker. Campaigns stop displaying at the end time without a worker.
4. Administrators can edit, pause, resume, cancel or delete a campaign.
   Resuming a campaign retains the original dates, so it appears only if that
   window is still open. Delete requires an explicit confirmation.
5. The ticker is labeled Sponsored, uses the visitor's selected language,
   retains pause/reduced-motion behavior, and is hidden when no campaign is
   eligible.

Campaign records are not tied to listing-promotion payments. The initial
release is entirely free. Advertiser self-service and paid campaigns are
follow-on work requiring approved pricing, eligibility, payment and refund
rules, support ownership and operational readiness. Image creatives, campaign
requests, and impression/click analytics are not part of this release.

## Acceptance outcomes

- Only an admin with an active global Configuration grant can manage campaigns;
  API operations enforce the grant independently of UI visibility.
- Campaign text is required in all supported locales. Destinations accept a
  single-slash local path or HTTP(S) URL.
- Campaign destinations open in the same tab by default. Admins may choose a
  new tab; those links use `noopener noreferrer` and localized screen-reader
  text announces the new tab.
- Start/end dates are valid and end after start. The ticker excludes campaigns
  before start, at/after end, paused, cancelled or in draft.
- Pausing, resuming and cancelling update the audit trail and affect public
  display on the next API refresh.
- Empty/error public campaign reads do not break the shared site header.

## Implementation status

Admin campaign scheduling and lifecycle, API authorization, localized public
display, expiry-by-query and audit events are implemented. Advertising remains
free; no billing or advertiser self-service is enabled.
