# Single public stylesheet

`npm run build` and `npm run dev` now compose the existing `main.scss` plus `transitions.scss` (when enabled) using one Sass compilation, including the configured transition duration. The sole public stylesheet is `/assets/build/main.<hash>.css`, compressed in production and expanded during development. The local editor's separate CSS is unaffected.

Keep all existing SCSS partials and theme modules; continue adding imports to `main.scss`. `transitions.scss` is still a source module, not a separate emitted asset. `settings.features.viewTransitions` and `settings.transitions.duration` remain in `src/_data/settings.js`; restart the dev process after changing these settings. Existing URL fingerprinting, asset-url(), watch behavior and production clean remain intact. Old hashed assets can remain during a watch session; a clean build removes them. External CSS imports are not automatically inlined by Sass.

The build validator checks each public page references exactly one fingerprinted main stylesheet. The local lab can still have page-specific inline diagnostics.
