# Feature: Property Discovery and Enquiry

**Status:** Approved MVP feature
**Priority:** P0 — required for launch
**Primary journey:** A customer finds a suitable property and sends a genuine enquiry to the seller.

## Purpose

Help people in Pathankot quickly find properties that match their needs, understand the important property details and contact the right seller.

The feature must:

- make property listings easy to discover on mobile and desktop;
- show the seller's trust status accurately;
- present sale, rental and PG information clearly; and
- convert interest into a tracked enquiry without exposing seller contact details too early.

This is a discovery and lead-generation feature, not a booking or transaction system.

## Who Uses This Feature

### Customer

A person browsing properties for:

- purchase;
- rent;
- lease; or
- paying-guest accommodation.

Customers do not need to create an account to browse or submit an enquiry, unless a separate product decision requires it.

### Owner or Dealer

The seller who creates a property listing. They can receive enquiries and update the listing's availability.

### Administrator

The person who approves listings, investigates duplicate or misleading listings and resolves reports.

## Main Customer Journey

1. The customer opens the property search.
2. The customer chooses **Buy**, **Rent**, **Lease** or **PG**.
3. The customer selects a property category, location and optional filters.
4. The customer reviews matching property cards.
5. The customer opens a listing for full details.
6. The customer selects **Show Contact**.
7. The customer enters a name and mobile number, with optional email and message.
8. The customer accepts the contact-use notice.
9. The system records the enquiry and reveals the seller's contact details.
10. The seller receives an email notification and updates the enquiry when contacted.

## Search

The search must support the following choices:

- purpose: sale, rent, lease or PG;
- property category;
- city and locality;
- minimum and maximum price;
- area range and area unit;
- bedrooms and bathrooms;
- furnishing;
- facing direction;
- floor and parking;
- seller type: owner or dealer;
- newest listings, lowest price or highest price.

Search must only show listings that are currently published and available. Sold, rented, leased, paused, expired and archived listings must not appear as active search results.

The MVP uses Pathankot as the launch location. Location results may include nearby towns and villages later. Customers may search using common English, Hindi or Punjabi locality names and spellings.

## Listing Results

Each property card should show the most useful decision information:

- listing title;
- purpose and property type;
- location or locality;
- price;
- area and area unit;
- bedrooms and bathrooms where relevant;
- cover image;
- publication or last-confirmed date; and
- accurate trust labels.

If no price is provided by the seller, show **Price on request**. Do not show an unknown or missing price as zero.

## Listing Details

The listing page must show:

- title and description;
- purpose and property type;
- locality and approximate location;
- asking price and whether it is negotiable;
- area value, unit and area basis;
- bedrooms, bathrooms and furnishing;
- property photos;
- floor, facing, parking, possession and construction information where relevant;
- the seller's public profile and username;
- publication date and last availability confirmation;
- the seller's applicable trust labels; and
- a clear **Show Contact** action.

The exact private address and exact map coordinates must not be publicly shown unless an approved privacy policy allows it.

### Rental Details

For rent or lease listings, the page must clearly show:

- monthly rent;
- deposit amount;
- maintenance cost and whether it is included;
- brokerage amount or disclosure;
- availability date;
- furnishing; and
- tenant preferences supplied by the seller.

Missing information must remain **unknown** or **not provided**. It must not be guessed or converted into an assumed value.

### PG Details

For PG listings, the page must clearly show:

- whether the price is for a bed, room or the whole property;
- sharing or occupancy;
- whether meals are included, optional or not provided;
- deposit and mandatory charges; and
- availability date and supplied rules.

## Trust and Verification Labels

The system must use separate, precise labels. A listing must never receive a generic label such as “Verified Property.”

| Label                          | Plain-language meaning                                                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identity Verified**          | A reviewer checked the seller's permitted identity evidence and the seller has verified their mobile number. This does not prove property ownership or title. |
| **Dealer Business Checked**    | A reviewer checked the dealer or business credentials. This is separate from listing authority.                                                               |
| **Listing Authority Reviewed** | A reviewer checked evidence that the person or dealer may advertise this particular listing. This does not prove clear title or legality.                     |

The page should show the meaning or scope of the label and the review date. Labels expire or are removed if evidence expires, is revoked or can no longer be validated.

Any RERA reference entered by a seller is seller-provided information unless it has been separately checked and clearly marked as checked.

## Contact Reveal and Enquiry

Seller phone and contact details remain hidden until the customer completes the enquiry form.

The enquiry form collects:

- customer name;
- mobile number;
- optional email address;
- optional message;
- contact-consent acceptance; and
- whether the customer also agrees to separate marketing communication.

Marketing consent must be optional and separate from the consent needed to reveal contact details.

After submission, the system:

- records the enquiry against the listing and seller;
- records the notice and consent version shown to the customer;
- reveals the seller's contact details;
- prevents clearly duplicate enquiries within the configured suppression window;
- sends the seller a notification; and
- records the contact reveal for reporting.

The system may apply CAPTCHA or an additional mobile verification step when activity appears suspicious.

The seller can update the enquiry status to:

- new;
- contacted;
- viewing arranged;
- closed; or
- spam.

These statuses help sellers manage leads. They do not represent a sale or guarantee that a transaction occurred.

## Viewing Requests

Viewing requests are a follow-on P1 capability. A request must contain one or more proposed time windows and remain **requested** until the seller confirms it.

The system must not describe a request as booked or confirmed before seller acceptance. It must not collect deposits or process property payments.

## Listing Availability and Freshness

Sellers must confirm that a published listing remains available on a regular schedule.

The system shows:

- publication date;
- last availability-confirmation date;
- expiry date where applicable; and
- stale or unconfirmed status where no recent confirmation exists.

A listing can move through these states:

- **Draft:** not submitted;
- **Pending review:** waiting for moderation;
- **Published:** visible and available;
- **Rejected:** not published, with a reason;
- **Paused:** temporarily hidden by the seller;
- **Sold / Rented / Leased:** no longer active;
- **Expired:** no longer active and awaiting renewal; or
- **Archived:** removed from active inventory.

Editing a listing must not automatically reset its availability confirmation.

## Moderation and Duplicate Handling

Before publication, an administrator reviews listings for:

- spam or scams;
- misleading prices;
- wrong location;
- inappropriate images;
- missing required information;
- prohibited content;
- duplicate listings; and
- missing authority or verification evidence.

The system may identify a likely duplicate using listing similarities, but it must not reject it automatically. An administrator receives the matching signals and must choose:

- duplicate;
- not duplicate; or
- authorized co-listing.

The listing record and its enquiries must remain available for audit.

Sellers must be able to appeal a duplicate decision. Customers may report a suspected duplicate in P1.

A separate enquiry or lead must not be silently merged or deleted between co-listing dealers.

## Privacy and Fair Use

The feature must:

- keep seller contact details hidden before consented enquiry submission;
- restrict private identity and authority documents to authorized reviewers;
- tell users what information is collected, why it is collected and how long it will be kept;
- provide a privacy and grievance contact;
- support access, correction, deletion and consent-withdrawal requests under the applicable legal process;
- avoid discriminatory or inferred tenant preferences; and
- limit analytics identifiers to what is necessary.

## Success Measures

For the first 90-day pilot:

- **100 active listings** by day 90;
- **20 onboarded eligible sellers** by day 90; and
- **50 valid enquiries** during the 90-day period.

Valid enquiries must relate to a published listing and exclude records identified as spam or duplicates.

Supporting measures include:

- listing completeness;
- listing freshness;
- search-to-detail conversion;
- contact reveal conversion;
- seller response rate;
- enquiry quality;
- duplicate-review quality; and
- moderator response time.

## MVP Included

- property search and listing detail pages;
- sale, rent, lease and PG listings;
- rental and PG-specific fields;
- locality and category data;
- seller verification labels;
- listing-authority review;
- listing moderation;
- duplicate-listing review;
- hidden seller contact details;
- enquiry capture and seller notification;
- listing availability, expiry and close status;
- English and Hindi customer-facing pages;
- Punjabi core customer journeys; and
- mobile-friendly responsive design.

## MVP Not Included

- in-app chat;
- map search with exact addresses;
- saved searches and email alerts;
- saved listings;
- viewing confirmation;
- customer reviews;
- bookings or deposits;
- rent collection;
- title or ownership verification;
- automated property recommendations;
- advertising and paid promotions.

## Source References

- Product requirements: [PRD](../property_marketplace_prd.md)
- Current database structure: [Prisma schema](../../packages/db/prisma/schema.prisma)
