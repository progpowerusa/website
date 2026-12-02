# Festival information migration — v1.5.3 supplemental patch

Extracted from the four supplied WordPress HTML files. The original text is retained in the FAQ, hotel and transportation entries (whitespace and markup cleaned). The overview uses the old venue details and signing rules, with new section links and a pending-confirmation note. No external links were checked live. No CSS, JS, JSON, admin or ticket changes.

## Installation
Extract into repository root. This replaces only `src/editions/2027/information/index.njk` and adds three subpages; the shared festival partial is unchanged. Run `npm run build` and `npm run dev` and check all four pages. Existing structured venues/FAQ/sponsors still render on the overview if present; if overlapping records exist, decide which copy to retain before launch. Remove the review notices only after checking the content.

## Review before publication
- 2026 running order, doors, autograph times and poster are deliberately excluded from 2027 pages. Historical tables are in `2026-event-reference.md`.
- FAQ COVID policy, ticket resale, individual-day sale timing, Gold Badge/sponsor availability, and refund terms require organizer confirmation. First-person references to Glenn and the Friday roster announcement tradition may need updating; wording retained.
- MARTA fare ($2.25 in FAQ), late-night operating hours, old taxi contacts and the airport/MARTA superlative/age claims require verification.
- The Loft capacity conflicts: FAQ 600, event page 650. Both preserved with this warning. Verify room roles, capacities, bars and admission/camera/merch rules.
- Hotel names, addresses, phone numbers, distances and URLs are the legacy values. W Atlanta, Regency Suites, Days Inn, America’s Best Value Inn and Sonesta (links to Marriott) deserve particular review. No room blocks or rates inferred. Canopy points to a brand landing page.
- No parking map was included in the transportation content; its reference to a map/list below was removed from the public draft and preserved in the historical reference. The existing venue parking link from the FAQ is used instead.
- Old WordPress photos and transportation logos are listed in the reference file for later Cloudinary/local asset migration; no hotlinks or image files included.
- Source FAQ links with known new routes were remapped; remaining legacy URLs are retained for review, including the Twitter link which actually points to a PNG.

## Legacy links still needing a migration decision
- http://progpowerusa.com/advertise-with-us/
- http://progpowerusa.com/advertise-with-us/compilation-cd-booking-info/
- http://progpowerusa.com/advertise-with-us/festival-sponsors/
- http://progpowerusa.com/advertise-with-us/print-advertising/
- http://progpowerusa.com/center-stage-atlanta-concert-venue/seat-chart/
- http://progpowerusa.com/contact-progpower-usa/
- http://progpowerusa.com/event-info/restaurants-midtown-atlanta/
- http://progpowerusa.com/festival-merchandise/
- http://progpowerusa.com/media-galleries/media-promo-free-download/festival-event-programs/
- http://progpowerusa.com/media-galleries/video-collections/roster-presentations/
- http://progpowerusa.com/wp-content/themes/geode/images/social-icons/social-hotspot.png

## Proposed permanent redirects at launch (not installed)

| Legacy URL | Target for current edition |
|---|---|
| /event-info/ | /2027/information/ |
| /contact-progpower-usa/everything-you-need-to-know/ | /2027/information/faq/ |
| /event-info/hotels-midtown-atlanta/ | /2027/information/hotels/ |
| /event-info/travel-info/ | /2027/information/transportation/ |
| /event-info/travel-info/vehicle-parking-information/ | /2027/information/transportation/#parking (review when parking source is available) |

