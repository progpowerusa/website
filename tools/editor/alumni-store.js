import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { assert, json, atomic } from './local-files.js';
import { validateAlumni, identities, allRecords } from './alumni-model.js';
export function createAlumniStore({ root, backupDir = join(root, '.editor-backups') }) {
    const paths = { archive: join(root, 'src/_data/alumni.json'), relationships: join(root, 'src/_data/artist-relationships.json') };
    function load() { const raw = Object.fromEntries(Object.entries(paths).map(([k, p]) => [k, readFileSync(p, 'utf8')])); return { raw, revision: createHash('sha256').update(JSON.stringify(raw)).digest('hex'), archive: JSON.parse(raw.archive), relationships: JSON.parse(raw.relationships) }; }
    function alumniState() { const { raw, ...state } = load(); return state; }
    function editAlumni(body) {
        const old = load();
        assert(body.revision === old.revision, 'Alumni files changed on disk. Reload before saving; your changes have not been written.', 409);
        const { archive, relationships } = body;
        const { errors, warnings } = validateAlumni(archive, relationships);
        assert(!errors.length, errors.join('\n'));
        assert(!warnings.length || body.acceptWarnings === true, `Review duplicate identity warnings before saving:\n${warnings.join('\n')}`);
        // Reject removal of an identity still in use. The manager never renames IDs implicitly.
        const newIds = identities(archive, relationships);
        const beforeIds = identities(old.archive, old.relationships);
        for (const id of beforeIds.keys())
            if (!newIds.has(id)) {
                assert(body.confirmDestructive === true, `Identity ${id} would disappear; confirm destructive changes.`);
            }
        const removed = (before, after) => before.some(k => !after.includes(k));
        const keys = (x) => x.editions.flatMap(e => e.groups.map(g => `${e.id}/${g.id}`));
        const linkRemoved = Object.entries(old.archive.artistLinks ?? {}).some(([id, record]) => ['metalArchivesUrl', 'bandcampUrl'].some(key => record[key] && !archive.artistLinks?.[id]?.[key]));
        const reduced = linkRemoved || archive.editions.length < old.archive.editions.length || removed(old.archive.editions.map(e => e.id), archive.editions.map(e => e.id)) || removed(keys(old.archive), keys(archive)) || allRecords(archive).length < allRecords(old.archive).length || archive.editions.reduce((n, e) => n + (e.cancellations ?? []).length, 0) < old.archive.editions.reduce((n, e) => n + (e.cancellations ?? []).length, 0) || removed((old.relationships.groups ?? []).map(g => g.id), (relationships.groups ?? []).map(g => g.id)) || (old.relationships.groups ?? []).some(g => { const next = (relationships.groups ?? []).find(v => v.id === g.id); return !next || removed(g.artists, next.artists); }) || JSON.stringify(old.relationships.aliases ?? {}) !== JSON.stringify(relationships.aliases ?? {});
        assert(!reduced || body.confirmDestructive === true, 'Confirm removal or changed alias mappings before saving.');
        assert(load().revision === old.revision, 'Alumni files changed during validation. Reload before saving.', 409);
        const changed = Object.keys(paths).filter(k => JSON.stringify(body[k]) !== JSON.stringify(old[k]));
        if (!changed.length)
            return alumniState();
        const backup = join(backupDir, `${new Date().toISOString().replace(/[:.]/g, '-')}-${randomUUID()}-alumni`);
        mkdirSync(backup, { recursive: true });
        writeFileSync(join(backup, 'alumni.json'), old.raw.archive, { flag: 'wx' });
        writeFileSync(join(backup, 'artist-relationships.json'), old.raw.relationships, { flag: 'wx' });
        const written = [];
        try {
            for (const k of changed) {
                atomic(paths[k], json(body[k]));
                written.push(k);
            }
        }
        catch (e) {
            try {
                for (const k of written.reverse())
                    atomic(paths[k], old.raw[k]);
            }
            catch {
                throw Error(`Save and rollback failed. Recover from ${backup}`);
            }
            throw e;
        }
        return alumniState();
    }
    return { alumniState, editAlumni };
}
