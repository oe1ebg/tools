// "!" at the start of a field (tools/shared/js/commententry.js, issue #350).
// The kind and the categories are checked in confirm-comments.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commentStart } from '../tools/shared/js/commententry.js';

test('commentStart: no "!" gives null', () => {
  assert.equal(commentStart('OE1ABC'), null);
  assert.equal(commentStart(''), null);
  assert.equal(commentStart(null), null);
  assert.equal(commentStart(undefined), null);
});

test('commentStart: "!" alone gives an empty text', () => {
  assert.equal(commentStart('!'), '');
});

test('commentStart: "!text" gives the text as typed', () => {
  assert.equal(commentStart('!Netz pausiert'), 'Netz pausiert');
  assert.equal(commentStart('! Netz'), ' Netz');
  assert.equal(commentStart('!!'), '!');
});

test('commentStart: "!" not in first place gives null', () => {
  assert.equal(commentStart(' !x'), null);
  assert.equal(commentStart('OE!1'), null);
  assert.equal(commentStart('OE1ABC!'), null);
});
