import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const root = path.resolve(process.argv[2] ?? '.');
const require = createRequire(import.meta.url);
require('node:module').registerHooks({resolve(s: string, c: unknown, next: (s: string,c: unknown)=>unknown) {
  return s === 'server-only' ? {url:'data:text/javascript,export{}',shortCircuit:true} : next(s,c);
}});
const {sqlText,sqlJson,activityKeyInsert} = await import(pathToFileURL(root+'/scripts/lib/journey-seed-sql.mjs').href);
assert.equal(sqlText(`Let's "read" \\ now`), `'Let''s "read" \\ now'`);
assert.equal(sqlJson({a:'text'}), `'{"a":"text"}'::jsonb`);
assert.throws(()=>sqlText({}));
assert.throws(()=>sqlText('\0'));
const {pilotArtifacts} = await import(pathToFileURL(root+'/scripts/seed-lesson-journey-pilot.mjs').href);
for (const artifact of pilotArtifacts()) for (const key of artifact.keys) {
  const query = activityKeyInsert('11111111-1111-4111-8111-111111111111',key);
  assert.ok(query.endsWith(','+sqlText(key.expected_display)+');'));
  assert.ok(!query.endsWith(','+sqlJson(key.expected_display)+');'));
}
console.log('PASS typed text/jsonb SQL literals and all nine pilot display exports');
