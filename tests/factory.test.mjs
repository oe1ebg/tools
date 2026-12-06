// The Archon factory's handoff and status steps (.archon/scripts/factory_pr.py
// and factory_status.py, used by .archon/workflows/tools-handoff and
// tools-status): reading the Pages preview comment and the CI gate, the tools
// a change affects, the commit identity check, the verdict, and the issue's
// status comment and label. Pure functions only, no network; stdlib Python.
// Skips without python3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = spawnSync('python3', ['--version'], { stdio: 'ignore' }).status === 0 ? false : 'needs python3';

// callIn(module, fn, ...args): <module>.<fn>(*args) with JSON in and out
const callIn = (mod, fn, ...args) => JSON.parse(execFileSync('python3', ['-c',
  `import sys, json, importlib; sys.path.insert(0, ".archon/scripts"); f = importlib.import_module(sys.argv[1]); print(json.dumps(getattr(f, sys.argv[2])(*json.loads(sys.argv[3]))))`,
  mod, fn, JSON.stringify(args)], { cwd: ROOT, encoding: 'utf8' }));
const call = (fn, ...args) => callIn('factory_pr', fn, ...args);
const status = (fn, ...args) => callIn('factory_status', fn, ...args);

const SHA = '0123456789abcdef0123456789abcdef01234567';
const MARKER = '<!-- oe1ebg-pages-preview -->';
const bot = body => ({ user: { login: 'github-actions[bot]' }, body });

test('preview_state follows the sticky comment of scripts/pages_comment.py', { skip: SKIP }, () => {
  const url = 'https://oe1ebg.github.io/tools/pr/7/';
  assert.deepEqual(call('preview_state', [bot(`${MARKER}\nPreview of 0123456: ${url}\n\nShared browser origin…`)], SHA), ['published', url]);
  assert.deepEqual(call('preview_state', [bot(`${MARKER}\nThe build of 0123456 failed, so the preview was not updated: ${url}`)], SHA), ['build-failed', url]);
  assert.deepEqual(call('preview_state', [bot(`${MARKER}\nNo preview of 0123456: the Pages site is full.`)], SHA), ['full', '']);
  // an older commit's preview is not this head's
  assert.deepEqual(call('preview_state', [bot(`${MARKER}\nPreview of fedcba9: ${url}`)], SHA), ['pending', url]);
  // only the bot's comment with the marker counts
  assert.deepEqual(call('preview_state', [{ user: { login: 'someone' }, body: `${MARKER}\nPreview of 0123456: ${url}` }], SHA), ['pending', '']);
  assert.deepEqual(call('preview_state', [], SHA), ['pending', '']);
});

test('the marker matches scripts/pages_comment.py', () => {
  const marker = s => /MARKER = "([^"]+)"/.exec(readFileSync(join(ROOT, s), 'utf8'))[1];
  assert.equal(marker('.archon/scripts/factory_pr.py'), marker('scripts/pages_comment.py'));
});

test('ci_state reads the latest ci-result check', { skip: SKIP }, () => {
  const run = (status, conclusion, started_at = '2026-12-02T10:00:00Z') => ({ name: 'ci-result', status, conclusion, started_at });
  assert.equal(call('ci_state', []), 'pending');
  assert.equal(call('ci_state', [{ name: 'test', status: 'completed', conclusion: 'success' }]), 'pending');
  assert.equal(call('ci_state', [run('in_progress', null)]), 'pending');
  assert.equal(call('ci_state', [run('completed', 'success')]), 'success');
  assert.equal(call('ci_state', [run('completed', 'failure')]), 'failure');
  // a re-run that passed replaces the earlier red one
  assert.equal(call('ci_state', [run('completed', 'failure', '2026-12-02T10:00:00Z'), run('completed', 'success', '2026-12-02T11:00:00Z')]), 'success');
});

test('ci-result is the gate job of ci.yml', () => {
  const ci = readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  assert.match(readFileSync(join(ROOT, '.archon/scripts/factory_pr.py'), 'utf8'), /GATE = "ci-result"/);
  assert.ok(ci.includes('\n  ci-result:\n'));
});

test('affected_tools: own directory, shared code and docs affect every tool', { skip: SKIP }, () => {
  assert.deepEqual(call('affected_tools', ['tools/netlog/js/roster.js', 'tests/netlog.test.mjs']), ['netlog']);
  assert.deepEqual(call('affected_tools', ['tools/confirm/index.html', 'tools/adif/js/x.js']), ['confirm', 'adif']);
  assert.deepEqual(call('affected_tools', ['tools/shared/js/dom.js']).length, 6);
  assert.deepEqual(call('affected_tools', ['docs/confirm-anleitung.md']).length, 6);
  assert.deepEqual(call('affected_tools', ['README.md', '.archon/config.yaml']), []);
});

test('affected_tools knows every tool directory', { skip: SKIP }, () => {
  const all = call('affected_tools', ['tools/shared/x.js']);
  for (const t of all) assert.ok(readFileSync(join(ROOT, 'tools', t, 'index.html'), 'utf8'), t);
});

test('bad_commits: author ebirn-machine and a verified signature', { skip: SKIP }, () => {
  const c = (login, verified, sha = SHA) => ({ sha, author: login ? { login } : null, commit: { message: 'fix: x\n\nbody', verification: { verified } } });
  assert.deepEqual(call('bad_commits', [c('ebirn-machine', true)], 'ebirn-machine'), []);
  assert.match(call('bad_commits', [c('ebirn', true)], 'ebirn-machine')[0], /^0123456 fix: x \(author ebirn, verified true\)$/);
  assert.equal(call('bad_commits', [c('ebirn-machine', false), c(null, true)], 'ebirn-machine').length, 2);
});

test('closes: a closing reference or a closing keyword in the body', { skip: SKIP }, () => {
  assert.equal(call('closes', { closingIssuesReferences: [{ number: 202 }] }, 202), true);
  assert.equal(call('closes', { body: 'Fixes #202.' }, 202), true);
  assert.equal(call('closes', { body: 'Part of #202' }, 202), false);
  assert.equal(call('closes', { body: 'Fixes #2020' }, 202), false);
});

test('verdict: ready only when CI, preview, smoke test and commits passed', { skip: SKIP }, () => {
  assert.deepEqual(call('verdict', 'success', 'published', true, true), [true, []]);
  assert.deepEqual(call('verdict', 'failure', 'published', true, true), [false, ['CI gate ci-result: failure']]);
  // no preview: the smoke test is not reported on its own
  assert.deepEqual(call('verdict', 'success', 'full', false, true), [false, ['Pages preview: full']]);
  assert.deepEqual(call('verdict', 'success', 'published', false, true), [false, ['smoke test of the preview failed']]);
  assert.equal(call('verdict', 'timeout', 'timeout', false, false)[1].length, 3);
});

test('status comment: headline, detail, history kept and capped', { skip: SKIP }, () => {
  const first = status('render', 'queued', '', '2026-12-02 20:00');
  assert.ok(first.startsWith('<!-- oe1ebg-factory-status -->\n**Factory status: queued**'));
  assert.match(first, /^- 2026-12-02 20:00 UTC `factory: queued`$/m);
  const second = status('render', 'question', 'Which <b>list</b>?\nSecond line', '2026-12-02 20:30', first);
  assert.equal(status('history_of', second).length, 2);
  // detail is one line without markup
  assert.match(second, /^- 2026-12-02 20:30 UTC `factory: question`: Which b list \/b \? Second line$/m);
  let body = '';
  for (let i = 0; i < 25; i++) body = status('render', 'building', '', `2026-12-02 21:${String(i).padStart(2, '0')}`, body);
  const h = status('history_of', body);
  assert.equal(h.length, 20);
  assert.match(h[19], /21:24 UTC/);
});

test('status label: exactly one factory label, other labels untouched', { skip: SKIP }, () => {
  assert.deepEqual(status('label_changes', ['bug', 'archon-ready'], 'queued'), [['factory: queued'], []]);
  assert.deepEqual(status('label_changes', ['bug', 'factory: queued', 'factory: building'], 'question'), [['factory: question'], ['factory: queued', 'factory: building']]);
  assert.deepEqual(status('label_changes', ['factory: ready for review'], 'ready'), [[], []]);
});

test('every state the workflows set is known to factory_status.py', () => {
  const known = [...readFileSync(join(ROOT, '.archon/scripts/factory_status.py'), 'utf8').matchAll(/^    "([a-z-]+)": \("factory: /gm)].map(m => m[1]);
  const handoff = readFileSync(join(ROOT, '.archon/workflows/tools-handoff/tools-handoff.yaml'), 'utf8');
  for (const s of ['checking', 'ready', 'not-ready']) assert.ok(known.includes(s) && handoff.includes(s), s);
  for (const s of ['queued', 'building', 'question', 'parked']) assert.ok(known.includes(s), s);
});

test('build lane: a running archon-build-queue run marks its issue as building', { skip: SKIP }, () => {
  const run = (workflow, status) => ({ workflow, status });
  assert.equal(status('build_running', { runs: [run('archon-intake', 'completed'), run('archon-build-queue', 'running')] }), true);
  assert.equal(status('build_running', { runs: [run('archon-build-queue', 'completed'), run('tools-status', 'running')] }), false);
  assert.equal(status('build_running', {}), false);
  const item = (key, runs) => ({ item: { key }, runs });
  assert.deepEqual(status('running_build_issues', { items: [
    item('issue-215', [run('archon-build-queue', 'running')]),
    item('issue-208', [run('archon-build-queue', 'completed')]),
    item('pr-9', [run('archon-build-queue', 'running')]),
    item('issue-7', [run('archon-build-queue', 'running')]),
  ] }), [7, 215]);
});

test('the status and handoff workflows observe the item (no "stopped" attention entry)', () => {
  for (const w of ['tools-status', 'tools-handoff']) {
    assert.match(readFileSync(join(ROOT, `.archon/workflows/${w}/${w}.yaml`), 'utf8'), /^observes: true$/m, w);
  }
});

test('write: sets the comment and the label through gh (a stub gh on PATH)', { skip: SKIP }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'factory-gh-'));
  try {
    const log = join(dir, 'calls.log');
    // answers the reads of write(); logs every call
    writeFileSync(join(dir, 'gh'), `#!/usr/bin/env python3
import json, sys
a = sys.argv[1:]
open(${JSON.stringify(log)}, "a").write(json.dumps(a) + "\\n")
if a[:2] == ["api", "user"]: print("ebirn-machine")
elif a[:2] == ["api", "repos/o/r/issues/5"]: print(json.dumps({"labels": [{"name": "factory: queued"}, {"name": "bug"}]}))
elif a[:1] == ["api"] and a[1].startswith("repos/o/r/issues/5/comments"): print("[]")
`);
    chmodSync(join(dir, 'gh'), 0o755);
    const out = JSON.parse(execFileSync('python3', ['-c',
      'import sys, json; sys.path.insert(0, ".archon/scripts"); import factory_status as f; print(json.dumps(f.write("o/r", 5, "building", "")))'],
      { cwd: ROOT, encoding: 'utf8', env: { ...process.env, FACTORY_GH_TOKEN: '', PATH: dir + delimiter + process.env.PATH } }));
    assert.deepEqual(out, { issue: 5, state: 'building', added: ['factory: building'], removed: ['factory: queued'] });
    const calls = readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l));
    assert.ok(calls.some(c => c[0] === 'label' && c[1] === 'create' && c.includes('o/r')), 'label create names the repo');
    assert.ok(calls.some(c => c.includes('repos/o/r/issues/5/labels') && c.includes('labels[]=factory: building')), 'label added');
    assert.ok(calls.some(c => c.includes('repos/o/r/issues/5/comments') && c.includes('POST')), 'comment posted');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
