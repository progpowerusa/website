import { dashboard, filterArtists, allRecords, identities, canonical, slugify, idPattern, validUrl, moveItem, validateAlumni } from './alumni-model.js';
const $ = id => document.getElementById(id);
let state, draft, busy = false, mode = 'artists', selected = '', destructive = false;
let derived;
const a = () => draft.archive, r = () => draft.relationships;
const dirty = () => !!draft && (JSON.stringify(draft.archive) !== JSON.stringify(state.archive) || JSON.stringify(draft.relationships) !== JSON.stringify(state.relationships));
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null)
    n.textContent = text; if (cls)
    n.className = cls; return n; };
const append = (p, ...nodes) => { p.append(...nodes); return p; };
const btn = (label, fn, cls) => { const n = el('button', label, cls); n.type = 'button'; n.addEventListener('click', fn); return n; };
const link = (label, url) => { if (!validUrl(url))
    return el('span', label + ' unavailable', 'muted'); const n = el('a', label); n.href = url; n.target = '_blank'; n.rel = 'noopener noreferrer'; return n; };
const text = (p, t, cls = 'muted') => p.append(el('p', t, cls));
const heading = (p, t) => p.append(el('h3', t));
const section = (p, t) => { const n = el('section', null, 'section'); heading(n, t); p.append(n); return n; };
const grid = p => { const n = el('div', null, 'grid2'); p.append(n); return n; };
const actions = p => { const n = el('div', null, 'alumni-manager__buttons'); p.append(n); return n; };
const detail = (p, title) => { const n = el('details', null, 'alumni-manager__row'); n.append(el('summary', title)); p.append(n); return n; };
function message(t = '', error = false) { $('message').textContent = t; $('message').classList.toggle('message--error', error); }
function field(p, label, value, onInput, { type = 'text', options, nullable = false, readOnly = false } = {}) { const wrap = el('div', null, 'alumni-manager__field'), lab = el('label', label); let input; if (options) {
    input = el('select');
    const opts = Array.from(new Set([...options, String(value ?? '')]));
    for (const val of opts) {
        const o = el('option', val || '(none)');
        o.value = val;
        input.append(o);
    }
    input.value = String(value ?? '');
}
else if (type === 'textarea') {
    input = el('textarea');
    input.rows = 2;
    input.value = value ?? '';
}
else {
    input = el('input');
    input.type = type;
    if (type === 'checkbox')
        input.checked = !!value;
    else
        input.value = value ?? '';
    input.readOnly = readOnly;
} lab.append(input); wrap.append(lab); p.append(wrap); if (!readOnly)
    input.addEventListener('input', () => { const v = type === 'checkbox' ? input.checked : type === 'number' ? (input.value === '' ? null : Number(input.value)) : nullable && input.value === '' ? null : input.value; onInput(v); changed(); }); return input; }
const setField = (p, o, key, label, opts = {}) => field(p, label, o[key], v => { o[key] = v; }, opts);
const lines = v => String(v ?? '').split('\n').map(s => s.trim()).filter(Boolean);
const sources = (p, o, key = 'sources', label = 'Source references (one per line)') => field(p, label, (o[key] ?? []).join('\n'), v => { o[key] = lines(v); }, { type: 'textarea' });
function changed() { message(); refresh(); }
function confirmRemove(t, fn) { if (confirm(t)) {
    destructive = true;
    fn();
    render();
} }
function sync() { const d = dirty(); $('save').disabled = busy || !d; $('discard').disabled = busy || !d; $('reload').disabled = busy; $('dirty').textContent = d ? 'Unsaved changes' : 'Saved'; $('detail').inert = busy; $('records').inert = busy; $('modes').inert = busy; $('link-file').disabled = busy; }
function refresh() { if (!draft)
    return; try {
    derived = dashboard(a(), r());
    showStats();
    showList();
}
catch (e) {
    $('warnings').textContent = e.message;
} sync(); }
function showStats() { const s = derived.stats; const cards = [['Unique artists', s.artistCount], ['Performances', s.performanceCount], ['Festival editions', s.editionCount], ['Returning artists', s.returningArtists], ['Special sets', s.specialCount], ['Relationship groups', s.relationshipGroups], ['Missing both links', s.missingBoth], ['Metal Archives coverage', s.metalArchives, true], ['Bandcamp coverage', s.bandcamp, true]]; $('stats').replaceChildren(); for (const [label, n, coverage] of cards) {
    const c = el('div', null, 'alumni-manager__stat');
    c.append(el('span', label), el('strong', coverage ? `${n} / ${s.artistCount}` : String(n)));
    if (coverage) {
        const bar = el('progress');
        bar.max = s.artistCount || 1;
        bar.value = n;
        bar.setAttribute('aria-label', label);
        c.append(bar, el('span', `${s.artistCount ? (n / s.artistCount * 100).toFixed(1) : '0'}%`, 'muted'));
    }
    $('stats').append(c);
} $('coverage-note').textContent = 'Coverage counts valid URL fields. Profile-located / release-located links still need manual verification. Returning = appearances at more than one edition ID. Cancellations and relationship rollups are excluded.'; $('import-links').hidden = false; const { errors, warnings } = validateAlumni(a(), r()); $('warnings').textContent = [...(!Object.keys(a().artistLinks ?? {}).length ? ['No artistLinks records found in the archive. Import your enriched JSON if available.'] : []), ...errors, ...warnings].join('\n'); }
function showList() { if (!derived || !draft)
    return; const scroll = $('records').scrollTop; const q = $('search').value.toLowerCase(); let items; if (mode === 'artists') {
    items = filterArtists(derived.artists, q, $('filter').value).map(x => ({ id: x.id, name: x.name, sub: `${x.performanceCount} sets · ${x.links.metalArchivesUrl ? 'MA' : '–'} / ${x.links.bandcampUrl ? 'BC' : '–'}` }));
}
else if (mode === 'editions') {
    items = [...a().editions].sort((x, y) => y.edition - x.edition).map(e => ({ id: e.id, name: `${e.name} · ${e.year}`, sub: e.id }));
}
else {
    items = [...(r().groups ?? []).map(g => ({ id: g.id, name: g.name, sub: g.verification })), { id: '@aliases', name: 'Aliases / alternative billing', sub: `${Object.keys(r().aliases ?? {}).length} aliases` }];
} items = items.filter(x => mode === 'artists' || `${x.name} ${x.id} ${x.sub}`.toLowerCase().includes(q)); $('list-count').textContent = `${items.length} records`; $('records').replaceChildren(); for (const x of items) {
    const n = btn('', () => { selected = x.id; render(); });
    n.append(el('span', x.name), el('small', x.sub));
    n.setAttribute('aria-current', String(x.id === selected));
    $('records').append(append(el('li'), n));
} $('records').scrollTop = scroll; }
function switchMode(next, id = '') { mode = next; selected = id; $('search').value = ''; $('filter').value = 'all'; render(); }
function render() { if (!draft)
    return; try {
    derived = dashboard(a(), r());
}
catch (e) {
    message(e.message, true);
    if (!derived)
        return;
} const modes = { artists: 'Artists', editions: 'Festival editions', relationships: 'Relationship groups' }; $('list-heading').textContent = modes[mode]; $('filter').hidden = $('filter-label').hidden = mode !== 'artists'; $('add-record').hidden = mode === 'artists'; $('add-record').textContent = mode === 'editions' ? 'Add historical edition' : 'Create relationship group'; for (const n of $('modes').querySelectorAll('button'))
    n.setAttribute('aria-pressed', String(n.dataset.mode === mode)); if (!selected)
    selected = mode === 'artists' ? derived.artists[0]?.id : mode === 'editions' ? a().editions[0]?.id : r().groups?.[0]?.id ?? '@aliases'; const p = $('detail'); const opened = new Set([...p.querySelectorAll('details[data-open-key][open]')].map(n => n.dataset.openKey)); p.replaceChildren(); if (mode === 'artists')
    artistPanel(p);
else if (mode === 'editions')
    editionPanel(p);
else
    relationshipPanel(p); for (const d of p.querySelectorAll('details[data-open-key]'))
    if (opened.has(d.dataset.openKey))
        d.open = true; refresh(); }
function newId(map, suggestion) { const id = prompt('Permanent ID (lowercase slug). This will not change when the display name changes.', suggestion); if (id === null)
    return null; if (!idPattern.test(id) || ['constructor', '__proto__'].includes(id) || map.has(id)) {
    message('ID is invalid or already exists.', true);
    return null;
} return id; }
function newIdentity() { const name = prompt('New artist display name'); if (!name?.trim())
    return null; const ids = identities(a(), r()); const id = newId(ids, slugify(name)); if (!id)
    return null; if ([...ids.values()].some(n => slugify(n) === slugify(name)) && !confirm('A similar artist name exists. Create a distinct identity anyway?'))
    return null; (a().artistNames ??= {})[id] = name.trim(); return id; }
function picker(p, label, callback, { allowNew = false, exclude = [] } = {}) { const box = el('div', null, 'alumni-manager__picker'), ids = identities(a(), r()), list = el('datalist'); list.id = `alumni-pick-${crypto.randomUUID()}`; const options = [...ids].filter(([id]) => !exclude.includes(id)).sort((x, y) => x[1].localeCompare(y[1])); for (const [id, name] of options) {
    const o = el('option');
    o.value = id;
    o.label = name;
    list.append(o);
} const input = field(box, label, '', () => { }); input.removeAttribute('name'); input.setAttribute('list', list.id); input.setAttribute('autocomplete', 'off'); box.append(list, btn('Add', () => { const id = input.value.trim(); if (!ids.has(id) || exclude.includes(id)) {
    message('Choose a valid artist ID from the search suggestions.', true);
    return;
} callback(id, ids.get(id)); render(); })); if (allowNew)
    box.append(btn('New artist', () => { const id = newIdentity(); if (id) {
        callback(id, a().artistNames[id]);
        render();
    } })); p.append(box); }
const statusOpts = ['unresolved', 'unverified', 'profile-located', 'release-located', 'verified', 'source-checked', 'user-confirmed', 'review-needed', 'not-applicable', 'invalid'];
function artistPanel(p) {
    const x = derived.artists.find(x => x.id === selected);
    if (!x) {
        text(p, 'Select an artist.');
        return;
    }
    p.append(el('h2', x.name));
    text(p, `Stable ID: ${x.id} · ${x.performanceCount} performances · ${x.editionCount} editions`, 'route');
    field(p, 'Display name', x.name, v => { (a().artistNames ??= {})[x.id] = v; });
    text(p, 'Original billing names remain unchanged. ' + x.billedNames.join(' · '), 'hint');
    const lsec = section(p, 'External references');
    const getLinks = () => ((a().artistLinks ??= {})[x.id] ??= {});
    const current = a().artistLinks?.[x.id] ?? {};
    for (const [label, urlKey, statusKey, search] of [['Metal Archives', 'metalArchivesUrl', 'status', 'https://www.metal-archives.com/search?searchString='], ['Bandcamp', 'bandcampUrl', 'bandcampStatus', 'https://bandcamp.com/search?q=']]) {
        const box = el('div', null, 'alumni-manager__row');
        const input = field(box, label + ' URL', current[urlKey], v => { const l = getLinks(); if (l[urlKey] !== v) {
            l[urlKey] = v;
            l[statusKey] = 'unverified';
            status.value = 'unverified';
        } }, { type: 'url', nullable: true });
        const status = field(box, label + ' verification status', current[statusKey] ?? 'unresolved', v => { getLinks()[statusKey] = v; }, { options: statusOpts });
        const row = el('div', null, 'alumni-manager__links');
        const open = btn('Open existing URL', () => { if (validUrl(input.value))
            window.open(input.value, '_blank', 'noopener,noreferrer');
        else
            message('Enter a valid URL first.', true); });
        const searchUrl = () => search + encodeURIComponent(a().artistNames?.[x.id] || x.name) + (label === 'Metal Archives' ? '&type=band_name' : '');
        row.append(open, btn('Search ' + label, () => window.open(searchUrl(), '_blank', 'noopener,noreferrer')), btn('Remove URL', () => confirmRemove(`Remove ${label} URL?`, () => { getLinks()[urlKey] = null; getLinks()[statusKey] = 'unresolved'; })));
        box.append(row);
        lsec.append(box);
    }
    field(lsec, 'Link notes', current.note ?? '', v => { getLinks().note = v; }, { type: 'textarea' });
    const perf = section(p, 'Historical performances');
    for (const rec of allRecords(a()).filter(z => canonical(z.entry.artistId, r()) === x.id)) {
        const d = detail(perf, `${rec.edition.name} (${rec.edition.year}) · ${rec.group.label} · ${rec.entry.name}`);
        performanceFields(d, rec.entry);
        actions(d).append(btn('Open edition', () => switchMode('editions', rec.edition.id)), btn('Remove performance', () => confirmRemove('Remove this individual performance? Other appearances are retained.', () => rec.group.artists.splice(rec.group.artists.indexOf(rec.entry), 1)), 'danger'));
    }
    const rel = section(p, 'Direct relationships (including review-needed)');
    const groups = (r().groups ?? []).filter(g => g.artists.some(id => canonical(id, r()) === x.id));
    if (!groups.length)
        text(rel, 'No direct connections.');
    for (const g of groups) {
        const box = el('div', null, 'alumni-manager__row');
        box.append(el('strong', g.name));
        text(box, `${g.type} · ${g.verification} · ${g.artists.filter(id => canonical(id, r()) !== x.id).map(id => identities(a(), r()).get(id) ?? id).join(', ')}`);
        actions(box).append(btn('Edit group', () => switchMode('relationships', g.id)), btn('Remove this artist from group', () => confirmRemove('Remove membership? If fewer than two artists remain, the group will also be removed.', () => { g.artists = g.artists.filter(id => canonical(id, r()) !== x.id); if (g.artists.length < 2)
            r().groups.splice(r().groups.indexOf(g), 1); }), 'danger'));
        rel.append(box);
    }
    picker(rel, 'Connect to artist (new direct group)', (id, name) => { const gid = newId(new Map((r().groups ?? []).map(g => [g.id, g.name])), slugify(`${x.id}-${id}`)); if (gid) {
        (r().groups ??= []).push({ id: gid, name: `${x.name} / ${name}`, type: 'related-project', artists: [x.id, id], combineHistory: false, description: '', verification: 'review-needed', sources: [] });
    } }, { exclude: [x.id, ...Object.keys(r().aliases ?? {}).filter(id => canonical(id, r()) === x.id)] });
}
function performanceFields(p, rec) { const g = grid(p); field(g, 'Artist ID', rec.artistId, () => { }, { readOnly: true }); setField(g, rec, 'name', 'Historical billing name'); setField(g, rec, 'date', 'Performance date', { type: 'date', nullable: true }); setField(p, rec, 'special', 'Special set description', { type: 'textarea', nullable: true }); setField(p, rec, 'performanceNote', 'Performance notes', { type: 'textarea', nullable: true }); setField(p, rec, 'entryType', 'Entry type', { nullable: true }); sources(p, rec); }
function editionPanel(p) {
    const e = a().editions.find(x => x.id === selected);
    if (!e) {
        text(p, 'Select a festival edition.');
        return;
    }
    p.append(el('h2', e.name));
    const g = grid(p);
    field(g, 'Edition ID', e.id, () => { }, { readOnly: true });
    for (const [k, l, t] of [['name', 'Edition name', 'text'], ['edition', 'Edition number', 'number'], ['romanNumeral', 'Roman numeral', 'text'], ['year', 'Year', 'number'], ['month', 'Month', 'number'], ['festivalDayCount', 'Day count', 'number'], ['startDate', 'Start date', 'date'], ['endDate', 'End date', 'date'], ['festivalDayCountSource', 'Day count source', 'text']])
        setField(g, e, k, l, { type: t, nullable: true });
    sources(p, e);
    const groups = section(p, 'Performance groups');
    for (const group of e.groups) {
        const box = detail(groups, `${group.label} · ${group.artists.length} performances`);
        box.dataset.openKey = `${e.id}/${group.id}`;
        box.open = e.groups.length === 1;
        const row = grid(box);
        field(row, 'Group ID', group.id, () => { }, { readOnly: true });
        for (const [k, l, t] of [['label', 'Group label', 'text'], ['type', 'Group type', 'text'], ['date', 'Date', 'date'], ['weekday', 'Weekday', 'text'], ['venue', 'Venue', 'text'], ['access', 'Access', 'text'], ['artistOrder', 'Order meaning', 'text']])
            setField(row, group, k, l, { type: t, nullable: true });
        field(row, 'Day numbers (comma separated; blank = unknown)', group.dayNumbers?.join(', ') ?? '', v => { group.dayNumbers = v.trim() ? v.split(',').map(n => Number(n.trim())) : null; });
        sources(box, group);
        let dragged = -1;
        const list = el('div');
        group.artists.forEach((rec, i) => { const d = detail(list, `${i + 1}. ${rec.name}${rec.special ? ' · Special set' : ''}`); d.dataset.openKey = `${e.id}/${group.id}/${i}`; const grip = el('button', 'Drag to reorder', 'alumni-manager__grip'); grip.type = 'button'; grip.draggable = true; grip.addEventListener('dragstart', ev => { dragged = i; ev.dataTransfer.setData('text/plain', String(i)); ev.dataTransfer.effectAllowed = 'move'; d.classList.add('alumni-manager__row--dragging'); }); grip.addEventListener('dragend', () => { dragged = -1; d.classList.remove('alumni-manager__row--dragging'); }); d.addEventListener('dragover', ev => { if (dragged >= 0) {
            ev.preventDefault();
            d.classList.add('alumni-manager__row--target');
        } }); d.addEventListener('dragleave', () => d.classList.remove('alumni-manager__row--target')); d.addEventListener('drop', ev => { if (dragged < 0)
            return; ev.preventDefault(); if (moveItem(group.artists, dragged, i))
            render(); dragged = -1; }); d.querySelector('summary').append(' '); const tools = actions(d); tools.append(grip, btn('Move up', () => { if (moveItem(group.artists, i, i - 1))
            render(); }), btn('Move down', () => { if (moveItem(group.artists, i, i + 1))
            render(); }), btn('Remove', () => confirmRemove(`Remove ${rec.name} performance?`, () => group.artists.splice(i, 1)), 'danger')); performanceFields(d, rec); if (e.groups.length > 1) {
            const move = el('select');
            move.setAttribute('aria-label', 'Move performance to group');
            for (const z of e.groups) {
                const opt = el('option', z.label);
                opt.value = z.id;
                move.append(opt);
            }
            move.value = group.id;
            actions(d).append(move, btn('Move to group', () => { const target = e.groups.find(z => z.id === move.value); if (target && target !== group) {
                group.artists.splice(i, 1);
                target.artists.push(rec);
                render();
            } }));
        } });
        box.append(list);
        picker(box, 'Add performer by artist ID or name', (id, name) => group.artists.push({ artistId: id, name }), { allowNew: true });
        actions(box).append(btn('Move group up', () => { if (moveItem(e.groups, e.groups.indexOf(group), e.groups.indexOf(group) - 1))
            render(); }), btn('Move group down', () => { if (moveItem(e.groups, e.groups.indexOf(group), e.groups.indexOf(group) + 1))
            render(); }), btn('Remove group', () => { if ((e.cancellations ?? []).some(c => c.groupId === group.id)) {
            message('Reassign cancellation group references first.', true);
            return;
        } confirmRemove('Remove this group and all its performances?', () => e.groups.splice(e.groups.indexOf(group), 1)); }, 'danger'));
    }
    groups.append(btn('Add performance group', () => { const label = prompt('Group label, e.g. Day 1'); if (!label?.trim())
        return; const id = newId(new Map(e.groups.map(g => [g.id, g.label])), slugify(label)); if (id) {
        e.groups.push({ id, label, type: 'festival-days', dayNumbers: null, artists: [] });
        render();
    } }));
    const cancelled = section(p, 'Cancelled bookings · excluded from performance counts');
    for (const c of e.cancellations ?? []) {
        const d = detail(cancelled, c.name);
        const cg = grid(d);
        field(cg, 'Artist ID', c.artistId, () => { }, { readOnly: true });
        setField(cg, c, 'name', 'Billed name');
        setField(cg, c, 'sourceName', 'Original source spelling', { nullable: true });
        setField(cg, c, 'groupId', 'Group', { options: ['', ...e.groups.map(g => g.id)], nullable: true });
        setField(cg, c, 'replacementArtistId', 'Replacement artist ID', { nullable: true });
        setField(d, c, 'reason', 'Cancellation reason', { type: 'textarea' });
        sources(d, c);
        d.append(btn('Remove cancellation', () => confirmRemove('Remove this cancellation record?', () => e.cancellations.splice(e.cancellations.indexOf(c), 1)), 'danger'));
    }
    picker(cancelled, 'Add cancelled booking', (id, name) => (e.cancellations ??= []).push({ artistId: id, name, reason: '' }), { allowNew: true });
    p.append(btn('Remove historical edition', () => confirmRemove('Delete this entire edition, including its groups, performances and cancellations?', () => { a().editions.splice(a().editions.indexOf(e), 1); selected = ''; }), 'danger'));
}
function createGroup() { const name = prompt('Relationship group name'); if (!name?.trim())
    return; const id = newId(new Map((r().groups ?? []).map(g => [g.id, g.name])), slugify(name)); if (!id)
    return; (r().groups ??= []).push({ id, name, type: 'related-project', combineHistory: false, artists: [], description: '', verification: 'review-needed', sources: [] }); selected = id; render(); }
function relationshipPanel(p) { if (selected === '@aliases') {
    p.append(el('h2', 'Aliases / alternative billing'));
    text(p, 'Aliases explicitly identify the same artist. Unlike relationship groups, aliases affect canonical counts. Historical billing records are never renamed.');
    for (const [id, target] of Object.entries(r().aliases ?? {})) {
        const d = detail(p, `${id} → ${target}`);
        d.dataset.openKey = `alias/${id}`;
        field(d, 'Alias ID', id, () => { }, { readOnly: true });
        field(d, 'Canonical artist ID', target, v => { r().aliases[id] = v; });
        const notes = () => ((r().aliasNotes ??= {})[id] ??= {});
        for (const [k, l] of [['description', 'Description'], ['verification', 'Verification']])
            field(d, l, r().aliasNotes?.[id]?.[k], v => { notes()[k] = v; }, { type: k === 'description' ? 'textarea' : 'text' });
        field(d, 'Sources (one per line)', (r().aliasNotes?.[id]?.sources ?? []).join('\n'), v => { notes().sources = lines(v); }, { type: 'textarea' });
        d.append(btn('Remove alias', () => confirmRemove('Remove alias mapping and its notes? This may change canonical counts.', () => { delete r().aliases[id]; if (r().aliasNotes)
            delete r().aliasNotes[id]; }), 'danger'));
    }
    picker(p, 'Choose existing alias identity', id => { const target = prompt('Canonical artist ID'); if (!target)
        return; if (!identities(a(), r()).has(target) || id === target || Object.hasOwn(r().aliases ?? {}, id)) {
        message('Invalid alias or target; edit an existing alias instead.', true);
        return;
    } if (confirm('Create identity alias? Canonical performance totals may change.')) {
        (r().aliases ??= {})[id] = target;
        (r().aliasNotes ??= {})[id] = { description: '', verification: 'review-needed' };
    } }, { allowNew: true });
    return;
} const g = (r().groups ?? []).find(z => z.id === selected); if (!g) {
    text(p, 'Select a relationship group.');
    return;
} p.append(el('h2', g.name)); field(p, 'Group ID', g.id, () => { }, { readOnly: true }); setField(p, g, 'name', 'Group name'); setField(p, g, 'type', 'Relationship type', { options: ['principal-artist', 'musical-legacy', 'related-project', 'legacy-lineup', 'splinter-project', 'shared-member', 'collaboration'] }); setField(p, g, 'verification', 'Verification status', { options: ['review-needed', 'source-checked', 'user-confirmed'] }); setField(p, g, 'description', 'Description', { type: 'textarea' }); setField(p, g, 'combineHistory', 'Combine history for editorial rollup', { type: 'checkbox' }); text(p, 'This flag does not modify direct artist totals, and relationships are not transitive.', 'hint'); sources(p, g, 'people', 'Associated people (one per line)'); sources(p, g); const members = section(p, 'Direct members'); for (const id of g.artists) {
    const row = actions(members);
    row.append(el('span', `${identities(a(), r()).get(id) ?? id} (${id})`), btn('Remove member', () => confirmRemove('Remove this direct membership?', () => g.artists.splice(g.artists.indexOf(id), 1)), 'danger'));
} picker(members, 'Search for an artist to connect', id => g.artists.push(id), { exclude: g.artists, allowNew: true }); p.append(btn('Remove relationship group', () => confirmRemove('Remove this relationship group? No performances will be deleted.', () => { r().groups.splice(r().groups.indexOf(g), 1); selected = ''; }), 'danger')); }
async function api(body) { const res = await fetch('/api/alumni', body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Editor-Token': state.token }, body: JSON.stringify(body) }); const data = await res.json(); if (!res.ok)
    throw Object.assign(Error(data.error || `Request failed (${res.status})`), { status: res.status }); return data; }
async function load() { busy = true; sync(); try {
    state = await api();
    draft = { archive: structuredClone(state.archive), relationships: structuredClone(state.relationships) };
    destructive = false;
    render();
    message('Files loaded.');
}
catch (e) {
    message(e.message, true);
}
finally {
    busy = false;
    sync();
} }
async function save() { if (busy || !dirty())
    return; const { errors, warnings } = validateAlumni(a(), r()); if (errors.length) {
    message(errors.join('\n'), true);
    return;
} if (warnings.length && !confirm(`Possible duplicate identities (no automatic merging):\n${warnings.join('\n')}\nSave anyway?`))
    return; const removedLinks = Object.entries(state.archive.artistLinks ?? {}).some(([id, record]) => ['metalArchivesUrl', 'bandcampUrl'].some(key => record[key] && !a().artistLinks?.[id]?.[key])); if (removedLinks && !destructive && !confirm('Remove existing external links when saving?'))
    return; const aliasesChanged = JSON.stringify(r().aliases ?? {}) !== JSON.stringify(state.relationships.aliases ?? {}); if (aliasesChanged && !confirm('Save changed alias mappings? These may change canonical artist totals; historical billing is preserved.'))
    return; const body = { ...draft, revision: state.revision, acceptWarnings: true, confirmDestructive: destructive || aliasesChanged || removedLinks }; busy = true; sync(); try {
    let saved;
    try {
        saved = await api(body);
    }
    catch (e) {
        if (e.status !== 403 || e.message !== 'Invalid editor authorization.')
            throw e;
        state.token = (await api()).token;
        saved = await api(body);
    }
    state = saved;
    draft = { archive: structuredClone(saved.archive), relationships: structuredClone(saved.relationships) };
    destructive = false;
    render();
    message('Alumni saved. Refresh the public preview after Eleventy rebuilds.');
}
catch (e) {
    message(e.message, true);
}
finally {
    busy = false;
    sync();
} }
$('modes').addEventListener('click', e => { if (draft && e.target.dataset.mode)
    switchMode(e.target.dataset.mode); });
$('search').addEventListener('input', showList);
$('filter').addEventListener('change', showList);
$('add-record').onclick = () => { if (mode === 'relationships') {
    createGroup();
    return;
} const next = Math.max(0, ...a().editions.map(e => e.edition)) + 1; const id = newId(new Map(a().editions.map(e => [e.id, e.name])), `progpower-${String(next).padStart(2, '0')}`); if (!id)
    return; const name = prompt('Edition name', `ProgPower ${next}`); if (!name?.trim())
    return; const year = Number(prompt('Festival year', String(new Date().getFullYear()))); if (!Number.isInteger(year) || year < 1900) {
    message('Enter a valid year.', true);
    return;
} a().editions.unshift({ id, edition: next, name, year, month: null, festivalDayCount: null, groups: [] }); selected = id; render(); };
$('save').onclick = save;
$('discard').onclick = () => { if (dirty() && confirm('Discard all unsaved alumni changes?')) {
    draft = { archive: structuredClone(state.archive), relationships: structuredClone(state.relationships) };
    destructive = false;
    render();
    message('Unsaved changes discarded.');
} };
$('reload').onclick = () => { if (!dirty() || confirm('Discard unsaved changes and reload files?'))
    load(); };
window.addEventListener('beforeunload', e => { if (dirty()) {
    e.preventDefault();
    e.returnValue = '';
} });
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    save();
} });
$('link-file').addEventListener('change', async (e) => { try {
    const file = e.target.files[0];
    if (!file)
        return;
    const data = JSON.parse(await file.text());
    if (!data.artistLinks || typeof data.artistLinks !== 'object' || Array.isArray(data.artistLinks))
        throw Error('This file has no artistLinks object.');
    if (!confirm('Import only missing artist-link properties from this file? Existing values and historical records will not be overwritten.'))
        return;
    const known = identities(a(), r());
    let n = 0;
    for (const [id, record] of Object.entries(data.artistLinks)) {
        if (!known.has(id) || !record || typeof record !== 'object' || Array.isArray(record))
            continue;
        const dest = ((a().artistLinks ??= {})[id] ??= {});
        for (const [key, value] of Object.entries(record)) {
            if (['__proto__', 'constructor', 'prototype'].includes(key))
                continue;
            if (!Object.hasOwn(dest, key)) {
                dest[key] = value;
                n++;
            }
        }
    }
    render();
    message(`Imported ${n} missing properties. Review and save to write the files.`);
}
catch (err) {
    message(err.message, true);
}
finally {
    e.target.value = '';
} });
await load();
