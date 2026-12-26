// Netlog's roster PDF (tools/netlog/js/netpdf.js) through the shared PDF
// writer: names with letters outside Latin-1 print as stored.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rosterPdf } from '../tools/netlog/js/netpdf.js';
import { useLang } from '../tools/netlog/js/i18n.js';
import { latin1, pdfTexts } from './pdf-text.mjs';

const at = hm => ({ iso: `2026-10-21T${hm}:00.000Z`, quality: 'exact' });
const person = (id, call, order, name) => ({ id, call, base: call, name, status: 'active', rosterOrder: order, presence: [{ from: at('18:00'), to: null }], deleted: null });

test('rosterPdf: a Polish name prints as stored (embedded font), no "?"', () => {
  useLang('de');
  const app = {
    s: { id: 's1', date: '2026-10-21', name: 'Abendrunde Kovačić', seriesId: null, ncsId: null, own: { call: 'OE0QXC', base: 'OE0QXC' } },
    data: { series: [], sessions: [] },
    sd: { participants: [person('a', 'OE0QXA', 1, 'Łukasz'), person('b', 'SP0ABC', 2, 'Őry Škoda')], notes: [], contributions: [], rounds: [], events: [] },
  };
  const pdf = latin1(rosterPdf(app));
  const t = pdfTexts(pdf);
  for (const w of ['Łukasz', 'Őry Škoda', 'Abendrunde Kovačić']) assert.ok(t.includes(w), w);
  assert.ok(!t.some(x => x.includes('?')));
  assert.equal(app.sd.participants[0].name, 'Łukasz');
  useLang('en');
});

test('logPdf: an operator comment is its own row marked "Kommentar", counted apart from the notes (issue #351)', async () => {
  const { logPdf } = await import('../tools/netlog/js/netpdf.js');
  useLang('de');
  const note = (id, pid, seq, hm, text) => ({ id, eventId: 's1', participantId: pid, roundId: 'r1', contributionId: null, seq, time: at(hm), created: `2026-10-21T${hm}:00.000Z`, text, deleted: null });
  const app = {
    s: { id: 's1', date: '2026-10-21', name: 'Abendrunde', seriesId: null, ncsId: null, currentRoundId: 'r1', own: { call: '', base: '' } },
    data: { series: [], sessions: [] },
    sd: {
      participants: [person('a', 'OE0QXA', 1, 'Mira')],
      rounds: [{ id: 'r1', number: 1, order: 1, deleted: null }],
      notes: [note('n1', 'a', 1, '18:01', 'Antenne neu'), note('c1', null, 2, '18:02', 'Relais ausgefallen'), note('c2', null, 3, '18:03', 'Netz pausiert'), note('n2', 'a', 4, '18:04', 'wieder da')],
      items: [], contributions: [], events: [],
    },
  };
  const t = pdfTexts(latin1(logPdf(app)));
  assert.ok(t.includes('2 Notizen · 2 Kommentare'), t.join('|'));
  assert.equal(t.filter(x => x === 'Kommentar').length, 2, 'two comment rows, not merged');
  assert.equal(t.filter(x => x === 'OE0QXA').length, 2, 'the comments end the station block');
  for (const w of ['Relais ausgefallen', 'Netz pausiert']) assert.ok(t.some(x => x.includes(w)), w);
  assert.ok(!t.some(x => x === '?' || x === '-'), 'no station placeholder');
  useLang('en');
});
