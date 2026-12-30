import { test } from 'node:test';
import assert from 'node:assert/strict';

let version = 0;
const api = () => import(`../tools/sota-alerts/js/api.js?test=${version++}`);

// The search API answers HTTP 400 for a text with "/" (#401): only the part
// after the association goes out, and "OE/" sends nothing.
test('summit search: never sends "/", only the part after the association', async t => {
  const { searchSummits } = await api();
  const urls = [];
  t.mock.method(globalThis, 'fetch', async url => { urls.push(String(url)); return Response.json([]); });
  assert.deepEqual(await searchSummits('OE/NO-001'), []);
  assert.deepEqual(await searchSummits('schneeberg'), []);
  assert.deepEqual(await searchSummits('OE/'), []);
  assert.deepEqual(urls, ['https://api2.sota.org.uk/api/summits/search/NO-001', 'https://api2.sota.org.uk/api/summits/search/schneeberg']);
  for (const url of urls) assert.ok(!/%2F/i.test(url), url);
});

test('summit search: an HTTP error or another shape rejects with its reason', async t => {
  const { searchSummits } = await api();
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  await assert.rejects(searchSummits('mount'), /HTTP 503/);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ x: 1 }));
  await assert.rejects(searchSummits('mount'), /unexpected response/);
});

// #421: the minimum applies to the part that goes out, so a callsign with
// a suffix ("OE1ABC/P" would send "P", a 25 MB answer) sends nothing.
test('summit search: a part shorter than 3 characters is not sent', async t => {
  const { searchSummits, searchText, SEARCH_MIN_CHARS } = await api();
  const urls = [];
  t.mock.method(globalThis, 'fetch', async url => { urls.push(String(url)); return Response.json([]); });
  for (const term of ['OE1ABC/P', 'OE/', 'ab', 'OE/NO', ' OE/NO ']) {
    assert.ok(searchText(term).length < SEARCH_MIN_CHARS, term);
    assert.deepEqual(await searchSummits(term), [], term);
  }
  assert.deepEqual(urls, []);
  await searchSummits('OE/NO-');
  assert.deepEqual(urls, ['https://api2.sota.org.uk/api/summits/search/NO-']);
});
