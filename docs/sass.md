# Sass / SCSS workflow

Dart Sass (the `sass` npm package) compiles SCSS on every Eleventy build and watch rebuild. No standalone Sass terminal, runtime Sass, or global install is needed. `npm run dev` is the only command you need during front-end development.

Source entry points:

- `src/assets/scss/main.scss`: global layers and partial imports.
- `src/assets/scss/transitions.scss`: separate entry point for optional cross-document transitions.
- `src/assets/scss/core/_tokens.scss`: placeholder variables and CSS custom properties.
- `src/assets/scss/components/`: BEM component partials.

Use standard SCSS features, including nesting, variables, mixins, maps and `@use` / `@forward`. Dart Sass 1.x still accepts legacy Sass `@import` with deprecation warnings; migrate toward modules gradually. Do not install Node Sass/LibSass.

Example component in `src/assets/scss/components/_example.scss`:

```scss
$card-padding: 1rem;
@mixin stack($gap: .5rem) {
  display: flex;
  flex-direction: column;
  gap: $gap;
}
.card {
  @include stack;
  padding: $card-padding;
  &__title { font-weight: 700; }
  &--featured { border: 1px solid currentColor; }
}
```

Then add this to the components layer of `main.scss`:

```scss
@layer components {
  @include meta.load-css("components/shell");
  @include meta.load-css("components/example");
}
```

Alternatively, add `@use "components/example";` at the top of the entry point if intentionally using unlayered CSS. Unlayered normal styles take precedence over layered styles, so be deliberate when porting existing work SCSS. Put `@use` before ordinary CSS rules. Partials with leading `_` are not separate entry points.

## Porting existing styles

Copy partials and utilities into the `scss/` directory; preserve their import hierarchy and fix paths. Add them to `main.scss`. Existing browser CSS custom properties and Sass variables can coexist. Sass variables inside CSS custom property values require interpolation (`#{$variable}`). Retain the neutral starter until final Figma design tokens are ready. No actual work SCSS was supplied in this release, so it has not been ported or compatibility-tested.

## Asset references

In SCSS, for a fingerprinted file use `background-image: asset-url("svg/example.svg");` or `src: asset-url("fonts/example.woff2") format("woff2");`. Put source SVGs and fonts in `src/assets/svg/` and `src/assets/fonts/`. Legacy font references like `url('../fonts/example.woff2')` continue to work because the generated stylesheet is at `/assets/build/main.<hash>.css` and stable font copies are served from `/assets/fonts/`. Prefer the Sass helper for immutable caching. Files in `src/assets/static/` are copied verbatim to `/assets/static/`; use explicit URL paths. External CSS `@import` is not bundled by Sass; avoid for performance. Sass does not automatically rebase URLs inside imported partials; use root-relative URLs or `asset-url` for local managed assets.

In Nunjucks use `{{ 'svg/example.svg' | assetUrl }}`. Source names must use ASCII letters, numbers, hyphen, underscore and dot. No spaces or traversal. Sources and partials do not ship. Dev CSS is expanded, production CSS compressed. Both use generated names. Saving a partial should trigger Eleventy watch and a page reload; verify this locally as part of the release gate.
