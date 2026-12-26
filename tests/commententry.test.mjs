// The pure part of the shared comment mode (tools/shared/js/commententry.js,
// issue #350): "!" at the start of a field, the kind and the categories.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commentStart, isComment, COMMENT_KIND, COMMENT_CATEGORIES, CAT_FREQ, CAT_HANDOVER } from '../tools/shared/js/commententry.js';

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

test('isComment: only kind "comment"; a line without kind is a check-in', () => {
  assert.equal(COMMENT_KIND, 'comment');
  assert.equal(isComment({ kind: 'comment' }), true);
  assert.equal(isComment({ call: 'OE1ABC' }), false);
  assert.equal(isComment({ kind: 'checkin' }), false);
  assert.equal(isComment(null), false);
});

test('the stored category values do not change', () => {
  assert.deepEqual(COMMENT_CATEGORIES, ['Frequenzwechsel', 'Schichtwechsel / Übergabe', 'Unterbrechung', 'Technik', 'Sonstiges']);
  assert.equal(CAT_FREQ, COMMENT_CATEGORIES[0]);
  assert.equal(CAT_HANDOVER, COMMENT_CATEGORIES[1]);
});
