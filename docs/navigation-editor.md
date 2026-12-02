# Navigation visibility — v1.5.2 supplemental patch

Run `npm run editor` and open http://127.0.0.1:8090/navigation/ or click **Navigation** alongside Artists and News. Toggle each major navigation item and choose **Save navigation** (Ctrl+S works too). Discard changes restores the last saved selection. All items are visible by default. The first changed save creates `content/navigation.json`; commit that file with your other source content. No data file is included in the patch, so existing settings cannot be overwritten by installation.

## Scope

The switches apply globally to all live menus that use the shared `navigationFor` filter, including menus on older editions still built from the shared templates. They do not modify frozen archived HTML, page publication, redirects, sitemap, indexing, breadcrumbs, contextual article links, or the header brand link. This is navigation visibility, **not** access control or a way to hide unpublished content. Use the relevant publication controls for that purpose. Changes are local until a normal build and deployment.

## Frontend integration

The existing `src/_includes/partials/navigation.njk` works unchanged. Use the same filter for desktop/mobile/footer menus:

```njk
{% for item in edition.year | navigationFor(settings.currentEdition) %}
  <a href="{{ item.url }}">{{ item.label }}</a>
{% endfor %}
```

It now returns a stable `item.key` as well as `label` and `url`. If writing a bespoke section shortcut that should also respect the switches, use the new filter:

```njk
{% if 'tickets' | navigationEnabled %}
  <a href="{{ '/tickets/' | editionUrl(edition.year) }}">Get tickets</a>
{% endif %}
```

On a non-edition page use `settings.currentEdition` for the destination year. Keys: `home`, `lineup`, `schedule`, `tickets`, `information`, `news`, `about`, `alumni`, `archive`. Hardcoded links are not automatically removed; opt them in deliberately. For new major menu entries, update `config/festival/navigation-visibility.js` and `config/festival/navigation.js` together. Missing recognized settings default to true.

## Safety and testing

The editor uses its existing loopback-only HTTP server, origin checks and token authorization. Navigation has a separate revision so unrelated artist and news saves do not invalidate navigation edits. Saves are atomic and backed up under `.editor-backups/`. The first backup records the effective all-visible defaults if no navigation file existed. On a stale revision, reload rather than overwrite a concurrent change. A server restart can refresh the navigation editor token without discarding its draft (revision remains checked).

After applying the patch, restart Eleventy and the editor once, since both have changed server-side code. Then toggle Schedule off, save, verify it is absent from the primary menu on two pages, and verify `/2027/schedule/` still loads. Toggle back on if desired. Run `npm test` and `npm run build` when ready. New unit tests are included in `test/unit/editor.test.js`; browser tests cover toggling, saving, reloading and discarding, plus shared menu visibility. No new dependencies or public JavaScript are introduced.

The patch is based on the distributed v1.5.2 SVG library, lineup integration and artist reorder patches. Merge any local customizations to overlapping files. It intentionally does not replace public Nunjucks templates, SCSS, content, or package files.

## Alumni — v1.5.3 supplemental patch

The global `Alumni` menu entry points to `/alumni/` and appears between About and Archives. Existing `content/navigation.json` files without an `alumni` key default to visible; other saved switches retain their values. The editor automatically exposes the new switch. Saving it writes `alumni: true` or `alumni: false` to the existing navigation settings. The `/alumni/` and `/alumni/lineups/` routes, their templates, and `settings.features.alumni` remain unchanged. No edition redirects or separate lineups menu entry are added. Restart both servers once after applying the two config changes. Toggle Alumni off and save, verify the shared menu no longer displays Alumni, then visit both routes directly. Turn it back on to restore the menu entry.
