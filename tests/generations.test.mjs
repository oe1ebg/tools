// The version rule of replaceable lists (tools/shared/js/generations.js),
// used by the callsign store and the place lists (#301).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generationFirst, generationReplace, generationErase, generationSwap } from '../tools/shared/js/generations.js';

test('first version, next version on a replacement, also after an undo', () => {
  assert.deepEqual(generationFirst(), { gen: 1, prevGen: null });
  assert.deepEqual(generationReplace({ gen: 1, prevGen: null }), { gen: 2, prevGen: 1 });
  assert.deepEqual(generationReplace({ gen: 2, prevGen: 1 }), { gen: 3, prevGen: 2 });
  assert.deepEqual(generationReplace({ gen: 1, prevGen: 2 }), { gen: 3, prevGen: 1 });   // after an undo
});

test('a replacement erases every version but the current one', () => {
  const cur = { gen: 1, prevGen: 2 };
  assert.deepEqual([1, 2, 3].map(gen => generationErase(cur, { gen })), [false, true, true]);
});

test('undo swaps the two versions, twice gives the start; none without an earlier version', () => {
  assert.equal(generationSwap({ gen: 1, prevGen: null }), null);
  const cur = { gen: 3, prevGen: 2 };
  assert.deepEqual(generationSwap(cur), { gen: 2, prevGen: 3 });
  assert.deepEqual(generationSwap(generationSwap(cur)), cur);
});
