import { readdirSync, readFileSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';

// Pages publishes this app below /HARQ-2/. Root-relative URLs in JSX and
// dynamic loaders bypass Vite's CSS rewriting and break under that prefix.
for (const file of readdirSync('src', {recursive:true})) {
  if (!/\.tsx?$/.test(file)) continue;
  assert.doesNotMatch(readFileSync('src/'+file,'utf8'), /["'` ]\/assets\//, file);
}
assert.ok(statSync('dist/assets/ediciones/firma.jpg').size);
for (const site of ['pantheon','ronchamp']) {
  const dir = 'dist/assets/'+site;
  for (const name of readdirSync(dir+'/preview')) {
    assert.ok(statSync(dir+'/preview/'+name).size);
    assert.ok(statSync(dir+'/'+name).size);
  }
}
