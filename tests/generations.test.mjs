// The version rule of replaceable lists (tools/shared/js/generations.js),
// used by the callsign store and the place lists (#301). Replace and erase
// are proven through the stores (tests/callsign-store.test.mjs,
// tests/places.test.mjs); this covers the swap without an earlier version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generationSwap } from '../tools/shared/js/generations.js';

test('undo swaps the two versions, twice gives the start; none without an earlier version', () => {
  assert.equal(generationSwap({ gen: 1, prevGen: null }), null);
  const cur = { gen: 3, prevGen: 2 };
  assert.deepEqual(generationSwap(cur), { gen: 2, prevGen: 3 });
  assert.deepEqual(generationSwap(generationSwap(cur)), cur);
});
