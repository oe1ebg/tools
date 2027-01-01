// Netlog's settings on this device (localStorage, through prefs.js): the
// one place that names their keys, and the list that "erase all" removes
// (ops.js eraseAll, after the records). The names never change. The other
// oe1ebg-netlog-* names are no settings: the session locks (lock.js) and
// the backup format (backup.js).

import { prefRemove } from '../../shared/js/prefs.js';

export const OWN_PREF = 'oe1ebg-netlog-own-call';
export const LANG_PREF = 'oe1ebg-netlog-lang';
export const TIME_PREF = 'oe1ebg-netlog-time';
export const KEYS_PREF = 'oe1ebg-netlog-keys';
export const UI_PREF = 'oe1ebg-netlog-ui';
export const OPEN_PREF = 'oe1ebg-netlog-series-open';
export const EXPANDED_PREF = 'oe1ebg-netlog-expanded';
// The Wavelog address: the Wavelog import page (tools/wavelog-import)
// reads and writes the same key, so "erase all" keeps it (owner ruling
// 2026-12-18, issue #320).
export const WAVELOG_PREF = 'oe1ebg-netlog-wavelog';

export const ERASED_PREFS = [OWN_PREF, LANG_PREF, TIME_PREF, KEYS_PREF, UI_PREF, OPEN_PREF, EXPANDED_PREF];

export function eraseSettings() {
  ERASED_PREFS.forEach(prefRemove);
}
