// One writing tab per session. With Web Locks the tab that opens a session
// takes the lock `oe1ebg-netlog-session-<id>`; another tab opening the same
// session gets none and is read-only until the user picks "Edit here"
// (which steals the lock; the first tab then turns read-only). Without Web
// Locks (plain http://) a BroadcastChannel claim does the same for tabs
// that can hear each other. Either way the writer also stores its tab id
// in the session (ops.js claimSession), and every write checks it, so a
// tab that missed the handover cannot overwrite: it gets a LeaseError.
//
// A lease stays stored after its tab is gone. A write to a session this
// tab has not open (the list, the station history) borrows it: when no
// live tab edits that session, the tab claims it the same way and holds
// the lock only while that one write runs.

import { claimSession, LeaseError } from './ops.js';

export const CHANNEL_NAME = 'oe1ebg-netlog';
const LOCK_PREFIX = 'oe1ebg-netlog-session-';

// opts: store, tab (this tab's id), onChange(readOnly, reason) with reason
// 'other-tab' (opened elsewhere), 'taken' (another tab took over), or null.
export function createSessionLock({ store, tab, onChange, channel }) {
  let held = null; // { sessionId, release }
  let wanted = null;
  const locks = globalThis.navigator && globalThis.navigator.locks;

  const writable = async sessionId => {
    await claimSession(store, sessionId, tab);
    if (wanted === sessionId) onChange(false, null);
  };

  async function acquire(sessionId, steal = false) {
    release();
    wanted = sessionId;
    if (locks) {
      return new Promise(resolve => {
        locks.request(LOCK_PREFIX + sessionId, steal ? { steal: true } : { ifAvailable: true }, lock => {
          if (wanted !== sessionId) return undefined;
          if (!lock) {
            onChange(true, 'other-tab');
            resolve(false);
            return undefined;
          }
          return new Promise(rel => {
            held = { sessionId, release: rel };
            writable(sessionId).then(() => resolve(true), e => { console.warn(e); onChange(true, 'taken'); resolve(false); });
          });
        }).catch(() => {
          // stolen by another tab
          if (held && held.sessionId === sessionId) held = null;
          if (wanted === sessionId) onChange(true, 'taken');
        });
      });
    }
    if (!steal && await askBusy(sessionId)) { onChange(true, 'other-tab'); return false; }
    if (channel && steal) channel.postMessage({ type: 'takeover', sessionId, tab });
    held = { sessionId, release: () => {} };
    try {
      await writable(sessionId);
      return true;
    } catch (e) {
      console.warn(e);
      onChange(true, 'taken');
      return false;
    }
  }

  // No Web Locks: ask the other tabs (if they can hear us) whether one
  // edits the session.
  function askBusy(sessionId) {
    if (!channel) return false;
    return new Promise(resolve => {
      const timer = setTimeout(() => { channel.removeEventListener('message', on); resolve(false); }, 300);
      function on(ev) {
        const d = ev.data || {};
        if (d.type === 'held' && d.sessionId === sessionId && d.tab !== tab) {
          clearTimeout(timer);
          channel.removeEventListener('message', on);
          resolve(true);
        }
      }
      channel.addEventListener('message', on);
      channel.postMessage({ type: 'claim', sessionId, tab });
    });
  }

  // Run one write `fn` to a session this tab has not open: a LeaseError
  // when another live tab edits it, otherwise claim it first (its stored
  // lease may be from a tab that is gone). Read-only state is not touched.
  async function borrow(sessionId, fn) {
    if (held && held.sessionId === sessionId) return fn();
    const claimed = async () => {
      await claimSession(store, sessionId, tab);
      return fn();
    };
    if (locks) {
      return locks.request(LOCK_PREFIX + sessionId, { ifAvailable: true }, lock => {
        if (!lock) throw new LeaseError(sessionId);
        return claimed();
      });
    }
    if (await askBusy(sessionId)) throw new LeaseError(sessionId);
    return claimed();
  }

  function release() {
    if (held) {
      held.release();
      held = null;
    }
    wanted = null;
  }

  // Messages of other tabs (no Web Locks): answer claims, give way to a
  // takeover.
  function onMessage(d) {
    if (locks || !held || d.tab === tab || d.sessionId !== held.sessionId) return;
    if (d.type === 'claim') channel.postMessage({ type: 'held', sessionId: d.sessionId, tab });
    if (d.type === 'takeover') {
      held = null;
      onChange(true, 'taken');
    }
  }

  return { acquire, borrow, release, onMessage, hasWebLocks: !!locks, holds: id => !!held && held.sessionId === id };
}
