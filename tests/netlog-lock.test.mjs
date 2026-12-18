// Borrowing a session for one write (tools/netlog/js/lock.js borrow):
// refused while another live tab holds the session's Web Lock; otherwise
// the stored lease (maybe from a tab that is gone) is claimed, then the
// write runs, and the lock is free again after it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryStore } from '../tools/netlog/js/memstore.js';
import { NETLOG_STORES } from '../tools/netlog/js/db.js';
import { claimSession, LeaseError } from '../tools/netlog/js/ops.js';
import { createSessionLock } from '../tools/netlog/js/lock.js';

const locks = globalThis.navigator && globalThis.navigator.locks;
const LOCK = 'oe1ebg-netlog-session-s1';

test('borrow: a session another tab edits is refused; nothing claimed, the write not run', { skip: !locks && 'no Web Locks' }, async () => {
  const store = memoryStore(NETLOG_STORES);
  await claimSession(store, 's1', 'tab-2');
  let free;
  const holding = new Promise(r => { free = r; });
  const held = new Promise(r => locks.request(LOCK, () => { r(); return holding; }));
  await held;
  const lock = createSessionLock({ store, tab: 'tab-1', onChange: () => assert.fail('no read-only change') });
  let ran = false;
  await assert.rejects(lock.borrow('s1', () => { ran = true; }), e => e instanceof LeaseError && e.sessionId === 's1');
  assert.equal(ran, false);
  assert.equal((await store.get('meta', 'lease:s1')).tab, 'tab-2');
  free();
});

test('borrow: a stale lease of a tab that is gone is claimed, then the write runs; the lock is free after it', { skip: !locks && 'no Web Locks' }, async () => {
  const store = memoryStore(NETLOG_STORES);
  await claimSession(store, 's1', 'tab-gone');
  const lock = createSessionLock({ store, tab: 'tab-1', onChange: () => assert.fail('no read-only change') });
  const r = await lock.borrow('s1', async () => (await store.get('meta', 'lease:s1')).tab);
  assert.equal(r, 'tab-1');
  assert.equal(lock.holds('s1'), false);
  const q = await locks.query();
  assert.ok(!q.held.some(l => l.name === LOCK));
});
