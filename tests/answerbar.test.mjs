import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const s=fs.readFileSync(new URL('../assets/planbox.js',import.meta.url),'utf8');
test('the answer bar is in planbox.js once and names pages that exist',()=>{
  assert.equal(s.split('First tap, first answer').length,2);
  for(const p of ['1000-miles-in-a-year','couch-to-half-marathon','shift-work-running-plan','when-to-start-training-for-a-100-miler','100-mile-pace-calculator','crew-sheet'])assert.ok(s.includes('"'+p+'": ['),p);
  assert.doesNotThrow(()=>new Function(s));
});
