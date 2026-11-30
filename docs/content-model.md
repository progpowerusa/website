# Festival content architecture — v1.3

This is a design-neutral, initial model, not a final navigation design. All content is rendered into static HTML by Eleventy. `content/` is outside `src/` and never copied to public. No new libraries or runtime API calls. Production records are intentionally empty; the sample records in `test/fixtures/festival/` are fictional and only loaded locally. Keep IDs and slugs stable after publication.

## File map

- `content/artists.json`: stable identities, e.g. `[{"id":"artist-id","slug":"artist-slug"}]`.
- `content/editions/2027.json`: annual content records, including each artist's presentation and all performance information.
- `src/editions/2027/edition.json`: existing year metadata (year, theme, status, fixture). Actual event dates for the content views/schema are authoritative in `content/editions/2027.json` under `event`; do not duplicate them in the legacy nullable edition metadata fields.
- `config/festival/content.js`: validation and data joins; `src/_data/festivalContent.js`: Eleventy global data adapter.
- `src/generated/artist.njk`, `news.njk`: paginated static page generators. `src/_includes/festival/`: shared views.
- `test/fixtures/festival/`: sample records; never mark these up as real information. Production validator explicitly reserves `example-band`, `example-announcement`, `example-draft` and the supplied demo fixture paths. Use distinct real artist/news slugs; do not create Markdown pages with the same URL as a generated page.

## Publishing and privacy

Every annual record has an explicit `status`: `published` (included in deployable builds), `draft` (local direct pages, never listed), or `fixture` (local tests only). Fixture records may appear in local listings. `unlisted: true` hides a generated page from ordinary listings but does NOT make it private; `noindex: true` removes it from the sitemap and requests search exclusion. For a public share-only page set both flags. Non-page records with `unlisted` are omitted from public views. A published performance must reference published artist/day/stage/venue records. Preview deployments still include all published data and assets even when indexing is disabled. **Do not commit embargoed lineups or put embargoed graphics into public asset folders or public Cloudinary URLs.** Local drafts can still exist in source-control history. The asset pipeline copies all source files in managed asset directories; data status does not gate file delivery.

## Artists and performances

Artist registry identity is separate from annual presentation. Each annual profile stores its own public name, biography, photo, logo and genres. This prevents an edit to the 2028 biography from changing 2027. One artist may have multiple performances in one edition. `billingOrder` controls lineup order independently of chronological performance order. Null times are acceptable when the schedule isn't announced yet. Actual timestamp offsets must be supplied correctly for the local venue/date. Times display in 24-hour format as entered, not the visitor's timezone. Dates may cross midnight; the assigned day must match the start date. Full time-zone database validation and stage conflict checking are future enhancements.

Illustrative shape (not a real artist):

```json
{
  "artistId": "artist-id",
  "status": "draft",
  "name": "Artist name",
  "country": "Country",
  "genres": ["Progressive metal"],
  "description": "Short SEO description.",
  "biography": ["First paragraph.", "Second paragraph."],
  "billingOrder": 10,
  "links": [{"label": "Official website", "url": "https://example.com/"}],
  "logo": {"path": "editions/2027/logos/artist-id.svg", "width": 400, "height": 100},
  "image": {"id": "2027/bands/artist-id/promo", "alt": "Artist promotional photograph", "width": 1600, "height": 900, "fit": "preserve", "version": "v1234567890"}
}
```

`logo` and `image` are optional. The logo path is relative to `src/assets/`; the v1.2 pipeline fingerprints it. Explicit dimensions must match its aspect ratio. Image dimensions must match the source when `fit: preserve`; use `crop` when intentionally changing aspect. Cloudinary public IDs must begin with the year (set the public ID, not merely a folder label, if using dynamic folders). Keep original historical assets and never overwrite historical IDs. `version` is optional, but use an immutable original asset path/version for archives. Cloudinary must be configured before publishing a record with a photo if image delivery is enabled. Sample fixtures omit real media; use `/dev/images/` for existing image tests. Links accept HTTPS URLs only. Text is escaped; `biography`, news `body` and FAQ `answer` are arrays of plain text paragraphs, not HTML or Markdown. Rich text can be added deliberately later.

A performance links identities within the same edition:

```json
{
  "id": "artist-set-one",
  "status": "draft",
  "artistId": "artist-id",
  "dayId": "day-one",
  "stageId": "main-stage",
  "start": "2027-09-10T20:00:00-04:00",
  "end": "2027-09-10T21:00:00-04:00",
  "order": 10,
  "note": "Optional description"
}
```

`dayId`, `stageId`, `start`, and `end` may be null for unscheduled sets. When times are provided both must be present, with day/stage and correct offset; end must follow start. `days` records have `id`, `status`, `label`, `date` (`YYYY-MM-DD`), `order`. `stages` have `id`, `status`, `name`, `venueId`. `venues` have `id`, `status`, `name`, optional description/website, optional address `{street,city,region,postalCode,country}`. Duplicate IDs, unknown references and invalid dates fail the build.

## Other annual records

| Key | Required fields (plus id/status unless stated) | Optional fields |
| --- | --- | --- |
| event | status, name, venueId, startDate/endDate (explicit-offset timestamps) | null until confirmed |
| tickets | name, description, availability | price `{minorUnits,currency}`, url, order |
| sponsors | name, tier | url, logo, order |
| faq | category, question, answer (paragraph array) | order |
| news | title, description, publishedAt (date), body (paragraph array) | image, lastModified, unlisted, noindex |

Ticket availability is one of `announced`, `on-sale`, `sold-out`, `not-yet-on-sale`, `cancelled`. Purchase link is displayed only for `on-sale` tickets with URL. Price is integer minor currency units (e.g. 12500 USD = $125.00); supported currencies USD, EUR, GBP, CAD, AUD. Never infer availability from dates or expose a purchase link for a sold-out fixture. `order` defaults to 999 where optional. News `publishedAt` sorts newest first; publication is explicit status, not scheduled by wall-clock time. For timed publishing or dynamic changes, implement editorial workflows later. Event `published` means a confirmed scheduled, in-person event with a published complete venue address. Leave event null or draft if not confirmed; cancellation/rescheduling and ticket offer schema need deliberate extensions before use.

## Generated output and SEO

| Data | Views |
| --- | --- |
| Artist profile | `/<year>/bands/<slug>/`, lineup, edition landing, schedule link and SEO |
| Performance | `/<year>/schedule/`, artist profile |
| News | `/<year>/news/<id>/`, news index, edition and current homepage summaries |
| Tickets | `/<year>/tickets/` |
| Venue, FAQ, sponsors | `/<year>/information/` (can split after IA approval) |

Generated profiles and announcements have permanent year-specific canonical URLs and automatically join the year-aware navigation/breadcrumbs. The sitemap merges eligible generated routes with existing Eleventy collections. `MusicGroup`, `NewsArticle` and confirmed `MusicEvent` schema are added only in indexable builds. Schema validity is not a guarantee of rich search results. Ticket offers and FAQ rich-result schema are deliberately deferred. Current `/lineup/` aliases are unchanged. Actual 2027 information, final copy, SVG poster binding and layout are not included. Local fixtures can be explored at `/dev/content/`. Annual static snapshot export is still deferred; preserved records render using shared code today.

## Adding a future edition

Create and register the edition directory as described in annual-archives.md. Create `content/editions/<year>.json` using the empty 2027 structure (change year). Copy the six thin route templates from 2027, adjust front matter, and use the shared includes. The new year requires no additional artist or news template. When replacing fictional 2028, remove fixture designation and update test expectations; the provided local fixtures still deliberately appear in local mode until retired. Never change a historical slug without a redirect. For future artist websites the core remains reusable; no standalone artist-site boilerplate is introduced here.
