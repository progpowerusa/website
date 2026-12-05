import { readFileSync } from 'node:fs';
import { buildAlumniIndex } from '../../config/festival/alumni-index-model.js';
const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
export default function alumniIndex() {
  return buildAlumniIndex(read('alumni.json'), read('artist-relationships.json'));
}
