// The Archon factory's preview step (.archon/scripts/factory_pr.py, used by
// .archon/workflows/tools-preview): reading the Pages preview comment and the
// CI gate, the tools a change affects, and the commit identity check. Pure
// functions only, no network; stdlib Python. Skips without python3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = spawnSync('python3', ['--version'], { stdio: 'ignore' }).status === 0 ? false : 'needs python3';

// call(fn, ...args): factory_pr.<fn>(*args) with JSON in and out
const call = (fn, ...args) => JSON.parse(execFileSync('python3', ['-c',
  `import sys, json; sys.path.insert(0, ".archon/scripts"); import factory_pr as f; print(json.dumps(getattr(f, sys.argv[1])(*json.loads(sys.argv[2]))))`,
  fn, JSON.stringify(args)], { cwd: ROOT, encoding: 'utf8' }));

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
