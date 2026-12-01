# ProgPower USA — 2027 preview skin

Additive SCSS only; this is a temporary broad-stroke color pass, not a layout redesign.

1. Copy `src/assets/scss/_theme-2027.scss` into the existing project's SCSS directory (alongside the SCSS entry point, if your local directory differs).
2. In the existing Sass entry point, add `@use "theme-2027";` as the last @use, before any style rules. If your entry point contains its own style rules after its @use statements, put the theme partial's contents at the very end instead, so they win ordinary cascade ties. Do not add it twice. No new dependency or separate CSS link is needed.
3. Run `npm run build` and your normal local dev command. Review home, lineup, artist profiles, schedule, news, tickets and the info pages on desktop/mobile. Check focus and contrast on any custom or dev-only controls.
4. To roll back, remove the @use (or appended block) and optionally delete the new partial.

This patch is not a replacement for any existing file. It preserves data, templates, SVGs, JS, spacing and typography. Selector compatibility is best-effort because the current repository and live preview could not be inspected in this conversation. It does not modify or deploy the live site. Existing high-specificity or hard-coded rules may still need to be changed directly. Annual theme scoping is intentionally deferred for this first global preview. Do not import the earlier tokens-only CSS separately if using this partial; tokens are already included.
