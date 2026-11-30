# SVG library — v1.5.2

A general SVG library and one artist SVG library per festival edition. This is a build-time feature, not an SVG JavaScript loader. The existing image and asset helpers remain available.

## Where to put files

```text
src/assets/
  svg/
    sprite/           # General reusable static symbols; nested folders supported
      icons/
        calendar.svg
      social/
      branding/
      decorative/
    inline/           # Complex singleton artwork that needs actual inline paths
    optimized/        # Existing opt-in standalone SVG optimizer
  editions/
    2027/
      lineup.svg      # Original interactive lineup poster; not in the sprite
      logos/          # Automatically included in the 2027 artist sprite
        advent-horizon.svg
        nevermore.svg
      backgrounds/    # Standalone assets, not in the sprite
```

Use lowercase, hyphenated filenames. The artist editor's existing auto-assignment still uses the artist slug and current edition. No new artist fields. The generated sprite includes the SVGs in that directory regardless of artist publication status: like existing source assets, they are public. Do not place embargoed artwork there until it can be publicly accessible.

The build generates these logical keys only when a group has usable symbols:

- `svg/sprites/general.svg`
- `editions/2027/sprites/artists.svg` (one per populated year)

The asset pipeline adds the content fingerprint to each URL. Individual files remain available to support `<img>`, CSS backgrounds and standalone fallback. No sprite is forced into every page, and no explicit preload is added. The browser requests a same-origin sprite when a `<use>` refers to it; the existing immutable cache rule enables reuse on later pages. Changing one annual sprite does not invalidate the general sprite or other annual sprites. An empty group creates no sprite file.

## Nunjucks component reference

Import the macros once per template that uses them (or only import the ones you need):

```njk
{% from "components/svg.njk" import svg, artistLogo, svgAsset, svgInline, svgImage %}
```

### General sprite

```njk
{{ svg("icons/calendar", { className: "schedule__icon", width: 24 }) }}
{{ svg("social/instagram", { label: "Instagram", width: 24 }) }}
{{ svg("branding/progpower", { label: "ProgPower USA", width: 240 }) }}
```

Use the path relative to `svg/sprite/` without `.svg`. Decorative is the default when no label is supplied; meaningful artwork needs a label. For an icon-only button or link, label the button/link itself and keep its icon decorative.

### Artist logos

```njk
{% from "components/svg.njk" import artistLogo %}
{% for artist in festival.listedArtists %}
  <a href="{{ artist.url }}" class="lineup__artist-link">
    {{ artistLogo(artist, { className: "lineup__logo" }) }}
  </a>
{% endfor %}
```

The helper uses `artist.logo.path` and resolves the corresponding year automatically. The default accessible name is the artist name; if no SVG is assigned or exists, it displays escaped artist name text. If the artwork is unsuitable for the sprite, it uses the original fingerprinted image when dimensions are available. For an artist name printed next to the logo, use `decorative: true` to avoid duplicate names:

```njk
<a href="{{ artist.url }}">
  {{ artistLogo(artist, { className: "lineup__logo", decorative: true }) }}
  {{ artist.name }}
</a>
```

In `src/generated/artist.njk`, the existing profile object is named `entry`:

```njk
{% from "components/svg.njk" import artistLogo %}
{{ artistLogo(entry, { className: "band__logo", decorative: true }) }}
```

The decorative example is appropriate if an adjacent heading already names the artist. These are opt-in template changes: this patch intentionally does not overwrite your current lineup or profile layouts.

### Other SVG artwork

```njk
{{ svgAsset("editions/2027/logos/nevermore.svg", { label: "Nevermore" }) }}
{{ svgImage("editions/2027/backgrounds/texture.svg", { decorative: true }) }}
{{ svgInline("editions/2027/lineup.svg", { className: "lineup__poster" }) }}
```

`svgAsset` accepts an asset-relative path including `.svg`, using a sprite if registered or a standalone image otherwise. `svgImage` explicitly uses a standalone image. For SVGs in `src/assets/svg/`, `src/assets/editions/`, and `src/assets/fonts/`, paths follow the existing fingerprinted `assetUrl` convention. Files in `assets/static/` remain outside the compiled SVG library; use `img` or move them into one of the compiled directories. `assetUrl` and Sass `asset-url()` still work as before.

`svgInline` inserts actual SVG markup. Use for the interactive poster or other singleton complex graphics; source IDs, links, styles and animations are retained (not namespaced or optimized). It strips the XML document wrapper; script elements, inline event handlers, foreignObject and unsafe link schemes are rejected. Put behavior in your existing JS modules. This mode is for trusted repository-authored SVG only, NOT a general-purpose untrusted upload sanitizer. Existing SVG style rules can affect the page; scope them yourself. Don't inline the same ID-bearing artwork twice in one document. For a linked interactive poster, do not use `decorative: true` or hide the links with `role="img"`. The inline helper preserves original root dimensions; size inline artwork using CSS.

### Options

| Option | Behavior |
|---|---|
| `className` | Optional CSS/BEM classes |
| `label` | Accessible name (artist helper defaults to artist name) |
| `decorative` | Hides repeated/inconsequential SVG from accessibility tree; img uses empty alt |
| `width`, `height` | Output dimensions for sprite/image; specifying only one derives the other from the source aspect ratio |
| `mode: "image"` | Force standalone for sprite-capable helpers |
| `fallback` | Text for unknown or unusable assets; artist helper defaults to artist name |

SVG viewBox takes priority for sprite aspect ratio, including nonzero x/y origins and fractional dimensions. Explicit numeric width/height are used if viewBox is missing. For image fallback without intrinsic dimensions, supply both width and height. For inline artwork, use CSS for dimensions. Generic unknown assets fail with a descriptive build error unless fallback is supplied.

### CSS (example, not installed into your styles)

```scss
.lineup__logo {
  display: block;
  width: 100%;
  height: auto;
  color: var(--color-text);
}
.schedule__icon {
  width: 1em;
  height: 1em;
  flex: none;
}
```

Prepare monochrome SVGs with `fill="currentColor"` or `stroke="currentColor"` if the artwork should inherit page colour. Existing fixed colours remain fixed. For white-only vector logos that should change colour, update their SVG export deliberately. External `<use>` supports inherited styling and outer SVG transforms/filters; it does not expose all vector paths for page CSS/JS selection.

## Conversion and validation

The existing SVGO parser is used with explicit plugins, not the default optimization preset. Basic Illustrator class styles are inlined, presentation attributes preserved, and internal IDs and local URL/href/ARIA references are namespaced for each symbol. XML declarations, the standard legacy SVG public DTD and editor metadata do not enter sprites; arbitrary DTD/entity declarations are rejected. Static SVG artwork with unsupported features (e.g. remaining stylesheets, external references, embedded raster images, links, scripts or animation) is not silently rewritten; it stays available as a standalone asset and a warning identifies the file. Inspect the catalogue and choose a more suitable export or inline mode as needed. This validates a supported static subset, not arbitrary hostile XML.

## Development reference

Start `npm run dev`, then visit `http://localhost:8080/dev/svg-library/`. The catalogue shows source paths, symbol IDs, dimensions, source byte sizes, rendering examples on light/dark backgrounds and fallback warnings. The local fixture uses a separate lab-only sprite; it is excluded from production. The existing `/dev/svg/` page links to the catalogue.

The production performance report includes generated sprite file sizes and counts same-origin `<use href="...#symbol">` dependencies once per page, regardless of how many symbols are referenced. These are estimated compressed sizes, not observed network transfer or cache metrics. Use DevTools Network to confirm actual transfer and cross-page reuse with cache enabled. The build validator checks compiled sprite fragment targets.

## Install and test

Apply the overlay on top of v1.5.1 including the two earlier artist logo editor fixes. The editor code and content are not modified. If you customized any overwritten configuration or script files, merge instead. `npm install` updates the package-lock's root version (there are no new dependencies). Run `npm test`, `npm run dev`, then `npm run build` and `npm run test:all` when convenient.

This release was tested with 49 passing dependency-free tests. SVGO-dependent tests (4), existing Markdown tests (2), full Eleventy build and browser checks require local execution because npm packages were unavailable in the build-authoring environment. Inspect your actual Illustrator exports in the catalogue before replacing production image tags. No real logo files were included in this patch.
