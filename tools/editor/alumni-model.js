import { buildAlumniIndex } from '../../config/festival/alumni-index-model.js';
export const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugify = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
export const validUrl = v => { if (typeof v !== 'string')
    return false; try {
    const u = new URL(v);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password;
}
catch {
    return false;
} };
export function canonical(id, rel) { const seen = new Set(); while (Object.hasOwn(rel.aliases ?? {}, id)) {
    if (seen.has(id))
        throw Error(`Alias cycle: ${id}`);
    seen.add(id);
    id = rel.aliases[id];
} return id; }
export function allRecords(a) { return a.editions.flatMap(edition => edition.groups.flatMap(group => group.artists.map((entry, index) => ({ edition, group, entry, index })))); }
export function identities(a, r) { const ids = new Map(); for (const { entry } of allRecords(a))
    ids.set(entry.artistId, entry.name); for (const e of a.editions)
    for (const c of e.cancellations ?? [])
        if (!ids.has(c.artistId))
            ids.set(c.artistId, c.name); for (const [id, v] of Object.entries(r.externalArtists ?? {}))
    if (!ids.has(id))
        ids.set(id, v.name); for (const id of Object.keys(a.artistLinks ?? {}))
    if (!ids.has(id))
        ids.set(id, id); for (const [id, name] of Object.entries(a.artistNames ?? {}))
    ids.set(id, name); return ids; }
const confirmed = new Set(['verified', 'source-checked', 'user-confirmed']);
export function linkUnverified(l) { return (!!l.metalArchivesUrl && !confirmed.has(l.status)) || (!!l.bandcampUrl && !confirmed.has(l.bandcampStatus)); }
export function dashboard(a, r) { const idx = buildAlumniIndex(a, r); const artists = idx.artists.map(x => ({ ...x, links: a.artistLinks?.[x.id] ?? {}, returning: x.editionCount > 1, special: x.performances.some(p => p.special) })); const count = key => artists.filter(x => validUrl(x.links[key])).length; return { artists, stats: { ...idx.stats, returningArtists: artists.filter(x => x.returning).length, relationshipGroups: (r.groups ?? []).length, metalArchives: count('metalArchivesUrl'), bandcamp: count('bandcampUrl'), missingBoth: artists.filter(x => !validUrl(x.links.metalArchivesUrl) && !validUrl(x.links.bandcampUrl)).length } }; }
export function filterArtists(artists, query = '', filter = 'all') { const q = query.toLowerCase(); return artists.filter(x => [x.name, x.id, ...x.billedNames].some(s => s.toLowerCase().includes(q)) && ({ all: true, ma: !validUrl(x.links.metalArchivesUrl), bc: !validUrl(x.links.bandcampUrl), both: !validUrl(x.links.metalArchivesUrl) && !validUrl(x.links.bandcampUrl), unverified: linkUnverified(x.links), returning: x.returning, special: x.special }[filter] ?? true)); }
export function moveItem(array, from, to) { if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= array.length || to >= array.length)
    return false; array.splice(to, 0, array.splice(from, 1)[0]); return true; }
export function validateAlumni(a, r) {
    const errors = [], warnings = [];
    const check = (v, m) => { if (!v)
        errors.push(m); };
    const id = v => typeof v === 'string' && idPattern.test(v) && !['constructor', '__proto__'].includes(v);
    const str = v => typeof v === 'string' && v.trim().length > 0;
    const array = (v, m) => { check(Array.isArray(v), m); return Array.isArray(v) ? v : []; };
    const obj = (v, m) => { check(isObject(v), m); return isObject(v) ? v : {}; };
    const unique = (v, set, m) => { check(id(v), `${m}: invalid ID`); check(!set.has(v), `${m}: duplicate ID ${v}`); set.add(v); };
    if (!isObject(a) || !isObject(r))
        return { errors: ['Expected two JSON objects.'], warnings };
    check(a.schemaVersion === 1 && r.schemaVersion === 1, 'Expected schemaVersion 1 in both files.');
    const validateSources = (v, m) => { if (v != null)
        check(Array.isArray(v) && v.every(str), `${m}: sources must be a list of nonempty strings`); };
    const validDate = (v, m) => { if (v != null && v !== '')
        check(typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v, `${m}: invalid date`); };
    const known = new Map(), editions = new Set(), editionNos = new Set(), groups = new Set();
    const references = [];
    for (const [k, v] of Object.entries(obj(a.artistNames ?? {}, 'Invalid artistNames'))) {
        check(id(k) && str(v), `Invalid display name: ${k}`);
        known.set(k, v);
    }
    for (const [k, v] of Object.entries(obj(a.artistLinks ?? {}, 'Invalid artistLinks'))) {
        check(id(k) && isObject(v), `Invalid artist link record ${k}`);
        if (!isObject(v))
            continue;
        known.set(k, known.get(k) ?? k);
        for (const key of ['metalArchivesUrl', 'bandcampUrl'])
            if (v[key] != null && v[key] !== '')
                check(validUrl(v[key]), `${k}: invalid ${key}`);
        for (const key of ['status', 'bandcampStatus'])
            if (v[key] != null)
                check(str(v[key]), `${k}: invalid ${key}`);
    }
    for (const [k, v] of Object.entries(obj(r.externalArtists ?? {}, 'Invalid externalArtists'))) {
        check(id(k) && isObject(v) && str(v.name), `Invalid external identity ${k}`);
        known.set(k, v?.name ?? k);
    }
    for (const e of array(a.editions, 'Invalid editions')) {
        if (!isObject(e)) {
            errors.push('Invalid edition');
            continue;
        }
        unique(e.id, editions, 'Edition');
        check(Number.isInteger(e.edition) && e.edition > 0 && !editionNos.has(e.edition), `${e.id}: invalid or duplicate edition number`);
        editionNos.add(e.edition);
        check(str(e.name) && Number.isInteger(e.year) && e.year >= 1900, `${e.id}: invalid metadata`);
        for (const [k, min, max] of [['month', 1, 12], ['festivalDayCount', 1, 31]])
            if (e[k] != null)
                check(Number.isInteger(e[k]) && e[k] >= min && e[k] <= max, `${e.id}: invalid ${k}`);
        validateSources(e.sources, e.id);
        validDate(e.startDate, e.id);
        validDate(e.endDate, e.id);
        if (e.startDate && e.endDate)
            check(e.startDate <= e.endDate, `${e.id}: end date precedes start date`);
        const gids = new Set();
        for (const g of array(e.groups, `${e.id}: invalid groups`)) {
            if (!isObject(g)) {
                errors.push('Invalid group');
                continue;
            }
            unique(g.id, gids, e.id);
            validateSources(g.sources, g.id);
            validDate(g.date, g.id);
            check(str(g.label) && str(g.type), `${e.id}/${g.id}: label and type required`);
            if (g.dayNumbers != null)
                check(Array.isArray(g.dayNumbers) && g.dayNumbers.length > 0 && g.dayNumbers.every(n => Number.isInteger(n) && n > 0 && (e.festivalDayCount == null || n <= e.festivalDayCount)) && new Set(g.dayNumbers).size === g.dayNumbers.length, `${e.id}/${g.id}: invalid day numbers`);
            for (const p of array(g.artists, `${g.id}: invalid performances`)) {
                if (!isObject(p) || !id(p.artistId) || !str(p.name)) {
                    errors.push(`${e.id}/${g.id}: invalid performance`);
                    continue;
                }
                known.set(p.artistId, known.get(p.artistId) ?? p.name);
                validateSources(p.sources, p.artistId);
                validDate(p.date, p.artistId);
                if (p.special != null)
                    check(typeof p.special === 'string', `${p.artistId}: invalid special set`);
            }
        }
        for (const c of array(e.cancellations ?? [], `${e.id}: invalid cancellations`)) {
            if (!isObject(c) || !id(c.artistId) || !str(c.name)) {
                errors.push(`${e.id}: invalid cancellation`);
                continue;
            }
            known.set(c.artistId, known.get(c.artistId) ?? c.name);
            validateSources(c.sources, c.artistId);
            if (c.groupId)
                check(gids.has(c.groupId), `${e.id}: cancellation group missing: ${c.groupId}`);
            if (c.replacementArtistId)
                references.push([c.replacementArtistId, `${e.id}: replacement`]);
        }
    }
    const aliases = obj(r.aliases ?? {}, 'Invalid aliases');
    for (const [k, v] of Object.entries(aliases)) {
        check(id(k) && id(v), `Invalid alias ${k}`);
        references.push([k, 'Alias source'], [v, 'Alias target']);
        try {
            canonical(k, r);
        }
        catch (e) {
            errors.push(e.message);
        }
    }
    for (const g of array(r.groups ?? [], 'Invalid relationships')) {
        if (!isObject(g)) {
            errors.push('Invalid relationship group');
            continue;
        }
        unique(g.id, groups, 'Relationship');
        validateSources(g.sources, g.id);
        if (g.people != null)
            check(Array.isArray(g.people) && g.people.every(str), `${g.id}: invalid associated people`);
        check(str(g.name) && str(g.type) && str(g.verification) && typeof g.combineHistory === 'boolean', `${g.id}: invalid relationship metadata`);
        const members = array(g.artists, `${g.id}: invalid members`);
        check(members.length >= 2 && new Set(members).size === members.length, `${g.id}: at least two distinct members required`);
        for (const m of members) {
            check(id(m), `${g.id}: invalid member ID`);
            references.push([m, g.id]);
        }
        try {
            check(new Set(members.map(x => canonical(x, r))).size === members.length, `${g.id}: aliases duplicate canonical members`);
        }
        catch (e) {
            errors.push(e.message);
        }
    }
    for (const [k, where] of references)
        check(known.has(k), `${where}: unknown artist ${k}`);
    if (!errors.length) {
        const names = new Map(), ma = new Map();
        for (const x of dashboard(a, r).artists) {
            const k = slugify(x.name);
            if (names.has(k))
                warnings.push(`Possible duplicate name: ${names.get(k)} / ${x.id}`);
            else
                names.set(k, x.id);
            const match = x.links.metalArchivesUrl?.match(/\/(\d+)\/?(?:[?#].*)?$/);
            if (match) {
                if (ma.has(match[1]))
                    warnings.push(`Shared Metal Archives profile: ${ma.get(match[1])} / ${x.id}`);
                else
                    ma.set(match[1], x.id);
            }
        }
    }
    return { errors, warnings };
}
