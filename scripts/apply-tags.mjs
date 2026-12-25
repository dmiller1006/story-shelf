// Merges tags copied from the "Listen and tag" screen into src/audio/sections.json.
//
// Usage: node scripts/apply-tags.mjs my-tags.json
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/apply-tags.mjs my-tags.json');
  process.exit(1);
}
const path = join(import.meta.dirname, '../src/audio/sections.json');
const sections = JSON.parse(readFileSync(path, 'utf8'));
const edits = JSON.parse(readFileSync(file, 'utf8'));
let changed = 0;
for (const [id, edit] of Object.entries(edits)) {
  const section = sections.find((s) => s.id === id);
  if (!section) {
    console.log(`skip ${id}: no such section`);
    continue;
  }
  const before = JSON.stringify(section);
  for (const key of ['tags', 'start', 'end']) if (edit[key] !== undefined) section[key] = edit[key];
  if (edit.checked) section.checked = true;
  if (JSON.stringify(section) !== before) {
    changed += 1;
    console.log(`ok   ${id}: ${section.tags.join(', ')}`);
  }
}
writeFileSync(path, `[\n${sections.map((s) => `  ${JSON.stringify(s)}`).join(',\n')}\n]\n`);
console.log(`\n${changed} section(s) updated. Run npm test to check them.`);
