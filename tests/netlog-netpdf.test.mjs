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
