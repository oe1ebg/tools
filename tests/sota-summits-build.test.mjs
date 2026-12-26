// scripts/fetch_summits.py: the number of activations and the date of the
// last one go into data/summits.json, only for an activated summit; a value
// that is not valid adds nothing; summit-lookup.json keeps its shape (#344).
// No network: parse_summits() gets the CSV as a string.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DATA_REQUIRED } from './real-data.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const CSV = [
  'SOTA Summits List (Date=26/12/2026)',
  'SummitCode,AssociationName,RegionName,SummitName,AltM,AltFt,GridRef1,GridRef2,Longitude,Latitude,Points,BonusPoints,ValidFrom,ValidTo,ActivationCount,ActivationDate,ActivationCall',
  'ZZ/TE-001,Test,Test,Never,1000,3281,15.5,47.5,15.50000,47.50000,4,0,01/01/2010,31/12/2099,0,,',
  'ZZ/TE-002,Test,Test,Often,2000,6562,15.6,47.6,15.60000,47.60000,10,3,01/01/2010,31/12/2099,80,26/08/2026,OE1ABC/P',
  'ZZ/TE-003,Test,Test,Bad count,900,2953,15.7,47.7,15.70000,47.70000,2,0,01/01/2010,31/12/2099,x,26/08/2026,OE1ABC',
  'ZZ/TE-004,Test,Test,Bad date,800,2625,15.8,47.8,15.80000,47.80000,1,0,01/01/2010,31/12/2099,3,2026-08-26,OE1ABC',
].join('\n');

const PYTHON = `
import json, sys
sys.path.insert(0, "scripts")
import fetch_summits as f
summits = f.parse_summits(sys.argv[1])
print(json.dumps({"summits": summits, "lookup": f.build_lookup_rows(summits)}))
`;

function run() {
  const env = { ...process.env, PYTHONDONTWRITEBYTECODE: '1' };
  for (const [cmd, pre] of [['uv', ['run', '--no-project', 'python']], ['python3', []]]) {
    try {
      return JSON.parse(execFileSync(cmd, [...pre, '-c', PYTHON, CSV], { cwd: ROOT, env, stdio: 'pipe', encoding: 'utf8' }));
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
    }
  }
  return null;
}

test('fetch_summits: activations and the last date only for an activated summit', t => {
  const out = run();
  if (!out) {
    assert.ok(!DATA_REQUIRED, 'DATA_TESTS=require, but no Python');
    return t.skip('no Python');
  }
  const byKey = Object.fromEntries(out.summits.map(s => [s.key, s]));
  assert.equal(out.summits.length, 4);
  assert.equal('activations' in byKey['ZZ/TE-001'], false);
  assert.equal('lastActivated' in byKey['ZZ/TE-001'], false);
  assert.equal(byKey['ZZ/TE-002'].activations, 80);
  assert.equal(byKey['ZZ/TE-002'].lastActivated, '2026-08-26');
  assert.equal(byKey['ZZ/TE-002'].bonusPoints, 3);
  assert.equal('activations' in byKey['ZZ/TE-003'], false); // bad count: nothing
  assert.equal(byKey['ZZ/TE-004'].activations, 3); // bad date: the count only
  assert.equal('lastActivated' in byKey['ZZ/TE-004'], false);
  // the lookup keeps its seven columns
  assert.deepEqual(out.lookup[1], ['ZZ/TE-002', 47.6, 15.6, 'Often', 2000, 10, 3]);
});
