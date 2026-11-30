# Architectural decision register

| ID | Decision | Status / rationale |
| --- | --- | --- |
| ADR-001 | Eleventy static MPA | Accepted: small payload and portable static output |
| ADR-002 | $0 recurring costs target | Accepted goal, not guarantee; track traffic/build allowances |
| ADR-003 | Independent administrative accounts | Established per project owner; avoid personal dependencies |
| ADR-004 | Reusable core + festival layer | Implemented in one repo; extraction deferred |
| ADR-005 | Permanent year URLs | Implemented; temporary convenience redirects; root landing distinct |
| ADR-006 | Native CSS View Transitions | Implemented basic opt-in, reduced-motion fallback; shared elements deferred |
| ADR-007 | Cloudinary image delivery | v1.0 helper retained; test fixture added; v1.2 optimization |
| ADR-008 | Performance budgets | Planned for v1.2; compare real baseline and launch results |
| ADR-009 | Develop/main deployment split | Config prepared; Netlify branch deployment must be enabled manually |
| ADR-010 | Automated tests | Unit, integration and optional browser suites; full rendering unverified here |
| ADR-011 | Preserve yearly archives | URL and collection foundation implemented; immutable snapshots deferred |
| ADR-012 | Minimal dependencies | Eleventy plus dev-only Playwright; no runtime frameworks |
| ADR-013 | Design-neutral architecture | No final branding before Figma; BEM and CSS layers |
| ADR-014 | Dynamic news | Deferred; compare Blobs and static Markdown before committing |

## v1.2 additions

- ADR-013: Dart Sass SCSS modules and build-time compression. User wants to reuse established Sass workflows and BEM CSS; no runtime dependency.
- ADR-014: SHA-256 fingerprinted assets and immutable caching only in managed namespace. Keep original sources.
- ADR-015: Conservative opt-in standalone SVG optimization; interactive posters bypass it by default.
- ADR-016: Device-appropriate srcset/sizes, zero-request color placeholder and one-shot error recovery. Real performance measurements remain browser-based.
- ADR-017: Local build reports are estimates, with configurable warning budgets; no paid infrastructure or public diagnostic pages.

## v1.3 additions

- ADR-018: Separate stable artist identity from edition-specific biography, logo, image, country, genre and links; join with annual performance records by ID. Published slugs remain stable.
- ADR-019: Source-only JSON data, build-time validation, and generated static HTML; no new runtime dependencies or database. Plain-text paragraphs are escaped; final rich-text format deferred.
- ADR-020: Fixture records remain in test/fixtures/festival, never used in hosted builds. Explicit record status; noindex and unlisted have distinct meanings. Embargoed data/assets must not be committed or uploaded publicly.
- ADR-021: Conditional MusicEvent/MusicGroup/NewsArticle schema only for published data on indexable builds. Historical URLs canonical. Ticket schema offers deferred pending actual seller/purchase semantics.
- ADR-022: Test the production-like launch path in a disposable copy, never by toggling the real site indexing flag.
