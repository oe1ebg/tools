// Net Control: the roster with its planned speaking order. Planning and
// display order never change the actual speaking history, and nothing
// here starts a round.

import { $, el, fill } from '../../shared/js/dom.js';
import { t } from './i18n.js';
import { keyedList, setText, setAttr, setValue, setNamed, rowButton, linkButton, pill, emptyRow } from './keyed.js';
import { rosterSorted, liveOf, cmp, timeOf, callBase, STATUSES, netStyle, ncsFirst, isUnresolved, normCall } from './model.js';
import { updateSession, closeNet, addParticipant, setStatus, moveParticipant, setItemDone, addTask, setItemText, setNcs, setEventTime, deleteParticipant, eraseParticipant } from './ops.js';
import { callText, statusLabel, callbookEntry } from './roster.js';
import { hm, zone, parseHm } from './clock.js';
import { STATUS_MARK } from './roster.js';
import { startNextRound, turnMark } from './speak.js';
import { initExport, renderExport } from './exportui.js';
import { provenanceButton, renderProvenance, openProvenance } from './historyui.js';
import { prefSet } from '../../shared/js/prefs.js';
import { OWN_PREF } from './settings.js';
import { isOwn } from './roster.js';
import { attachRepeaterField, attachCallField } from './fieldsearch.js';
import { initCommentForm } from './commentform.js';

// Planned order first (stations without one after them, in roster order).
// The list in Net Control: the roster (= speaking) order, the NCS first.
export function plannedOrder(participants, ncsId = null) {
  return ncsFirst(rosterSorted(participants), ncsId);
}

export function initControl(app) {
  $('#btn-close-net').addEventListener('click', async () => {
    if (app.readOnly) return;
    const r = await app.act(store => closeNet(store, app.ctx()));
    if (r) app.announce(t('control.netClosed', { n: r.checkedOut }));
  });
  // add a station right under the list, with its status and who it is: the
  // net control opening the net enters itself here (me, NCS); "!" first in
  // the callsign, or the switch: an operator comment on the net
  app.controlComment = initCommentForm(app, {
    name: 'control', form: $('#ctl-add-form'), call: $('#ctl-add-call'), text: $('#ctl-add-ctext'), refuse: $('#ctl-add-refuse'),
    hasOtherInput: () => !!$('#ctl-add-name').value.trim() || $('#ctl-add-me').checked || $('#ctl-add-ncs').checked
      || ($('#ctl-add-status').value || 'active') !== 'active',
  });
  $('#ctl-add-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (app.readOnly) return;
    if (app.controlComment.on()) { app.controlComment.save(); return; }
    const call = $('#ctl-add-call');
    const name = $('#ctl-add-name');
    const status = $('#ctl-add-status').value || 'active';
    const me = $('#ctl-add-me').checked;
    const ncs = $('#ctl-add-ncs').checked;
    const c = normCall(call.value) || '?';
    const typed = { call: call.value, name: name.value };
    call.value = '';
    name.value = '';
    $('#ctl-add-me').checked = false;
    $('#ctl-add-ncs').checked = false;
    $('#ctl-add-status').value = 'active';
    call.focus();
    const fields = { call: c, name: typed.name.trim(), qth: '' };
    const e = callbookEntry(app, c);
    if (e) { if (!fields.name) fields.name = e.name; fields.qth = e.qth || ''; }
    const rec = await app.act(store => addParticipant(store, app.ctx(), fields));
    if (!rec) { if (!call.value && !name.value) { call.value = typed.call; name.value = typed.name; } return; }
    if (status !== 'active') await app.act(store => setStatus(store, app.ctx(), rec.id, status));
    if (ncs) await app.act(store => setNcs(store, app.ctx(), rec.id));
    if (me && !isUnresolved(rec.call)) {
      const r = await app.act(store => updateSession(store, app.ctx(), app.s.id, { own: rec.call }));
      if (r && r.own.call) prefSet(OWN_PREF, r.own.call);
    }
    app.announce(t('checkin.done', { call: callText(rec) }));
  });
  initExport(app);
  // one click: the next round starts (number and topic are corrected in
  // the round list; undo takes it back)
  $('#btn-new-round').addEventListener('click', () => startNextRound(app));
  // the session's own facts, changed in place: my callsign (marked "me"),
  // name, repeater
  const se = $('#session-edit');
  attachRepeaterField(app, $('#se-repeater'), { freq: $('#se-freq'), mode: $('#se-mode'), hint: $('#se-mode-hint') });
  attachCallField(app, $('#se-own'));
  se.addEventListener('submit', ev => ev.preventDefault());
  se.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('input')) { ev.preventDefault(); ev.target.dispatchEvent(new Event('change', { bubbles: true })); } });
  se.addEventListener('change', async ev => {
    const f = ev.target;
    if (f.id === 'se-own') {
      const r = await app.act(store => updateSession(store, app.ctx(), app.s.id, { own: f.value }));
      if (r && r.own.call) prefSet(OWN_PREF, r.own.call);
      if (r) app.announce(t('control.ownSaved', { call: r.own.call || '—' }));
    }
    if (f.id === 'se-name') await app.act(store => updateSession(store, app.ctx(), app.s.id, { name: f.value.trim() }));
    if (f.id === 'se-style') {
      const r = await app.act(store => updateSession(store, app.ctx(), app.s.id, { style: f.value }));
      if (r) app.announce(t(`style.${r.style}`));
    }
    if (f.id === 'se-repeater') await app.act(store => updateSession(store, app.ctx(), app.s.id, { radio: { repeater: f.value.trim() } }));
    if (f.id === 'se-freq') await app.act(store => updateSession(store, app.ctx(), app.s.id, { radio: { freq: f.value.trim() } }));
    if (f.id === 'se-mode') await app.act(store => updateSession(store, app.ctx(), app.s.id, { radio: { mode: f.value } }));
  });
  $('#btn-checkin-own').addEventListener('click', async () => {
    const r = await app.act(store => addParticipant(store, app.ctx(), { call: app.s.own.call }));
    if (r) app.announce(t('checkin.done', { call: callText(r) }));
  });
  $('#ncs-suggest').addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-pid]');
    if (b) await app.act(store => setNcs(store, app.ctx(), b.dataset.pid));
  });
  // a handover's time: HH:MM in the shown zone (UTC or local, on the
  // event's date there) and whether it is an estimate; a correction keeps
  // a revision and can be undone
  $('#ncs-history').addEventListener('change', async ev => {
    const li = ev.target.closest('li');
    if (!li) return;
    const ev0 = app.sd.events.find(e => e.id === li.dataset.key);
    const tf = li.querySelector('input.ev-time');
    const est = li.querySelector('input.ev-est');
    const base = ev0.time && ev0.time.iso ? ev0.time.iso : ev0.created;
    const typed = tf.value.trim();
    const iso = typed ? (/^\d{1,2}:\d{2}$/.test(typed) ? parseHm(typed, base) : null) : null;
    if (typed && !iso) { tf.setAttribute('aria-invalid', 'true'); app.announce(t('ncs.badTime', { zone: zone(base) })); return; }
    tf.removeAttribute('aria-invalid');
    await app.act(store => setEventTime(store, app.ctx(), ev0.id, timeOf(iso, est.checked ? 'estimated' : 'exact')));
  });
  $('#removed-list').addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-act]');
    if (!b) return;
    const id = b.closest('li').dataset.key;
    const p = app.sd.participants.find(x => x.id === id);
    if (b.dataset.act === 'restore') {
      const r = await app.act(store => deleteParticipant(store, app.ctx(), id, true));
      if (r) app.announce(t('station.restored', { call: callText(p) }));
    }
    if (b.dataset.act === 'erase' && globalThis.confirm(t('station.eraseConfirm', { call: callText(p) }))) {
      const r = await app.act(store => eraseParticipant(store, app.ctx(), id));
      if (r) app.announce(t('station.erased', { call: callText(p) }));
    }
  });
  $('#task-list').addEventListener('change', ev => {
    const cb = ev.target.closest('input.item-done');
    if (cb) app.act(store => setItemDone(store, app.ctx(), cb.closest('li').dataset.key, cb.checked));
    const tx = ev.target.closest('input.task-text');
    if (tx) app.act(store => setItemText(store, app.ctx(), tx.closest('li').dataset.key, tx.value.trim()));
  });
  $('#task-list').addEventListener('click', ev => {
    const b = ev.target.closest('button[data-act=open]');
    if (b) app.openFrom(b.dataset.pid, { noteId: b.dataset.note });
    const f = ev.target.closest('button[data-act=from]');
    if (f) openProvenance(app, app.sd.items.find(i => i.id === f.closest('li').dataset.key));
  });
  $('#task-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    const f = $('#task-text');
    const text = f.value.trim();
    if (!text) return;
    f.value = '';
    const r = await app.act(store => addTask(store, app.ctx(), text));
    if (!r && !f.value) f.value = text;
  });

  $('#order-list').addEventListener('change', async ev => {
    const sel = ev.target.closest('select.status-sel');
    if (!sel) return;
    const id = sel.closest('li').dataset.key;
    const p = app.participant(id);
    const r = await app.act(store => setStatus(store, app.ctx(), id, sel.value));
    if (r && p) app.announce(t('control.statusChanged', { call: callText(p), status: statusLabel(sel.value) }));
  });
  $('#order-list').addEventListener('click', async ev => {
    const b = ev.target.closest('button[data-act]');
    if (!b) return;
    const id = b.closest('li').dataset.key;
    if (b.dataset.act === 'open') { app.openStation(id); return; }
    if (b.dataset.act === 'return') {
      const p = app.participant(id);
      const r = await app.act(store => setStatus(store, app.ctx(), id, 'active'));
      if (r && p) app.announce(t('control.statusChanged', { call: callText(p), status: statusLabel('active') }));
      return;
    }
    if (b.dataset.act === 'me') {
      // this station is me: the session's own callsign
      const p = app.participant(id);
      const r = await app.act(store => updateSession(store, app.ctx(), app.s.id, { own: isOwn(app, p) ? '' : p.call }));
      if (r && r.own.call) prefSet(OWN_PREF, r.own.call);
      if (r) app.announce(t('control.ownSaved', { call: r.own.call || '—' }));
      $('#order-list').querySelector(`li[data-key="${CSS.escape(id)}"] button[data-act="me"]`)?.focus();
      return;
    }
    if (b.dataset.act === 'ncs') {
      const on = app.s.ncsId !== id;
      const r = await app.act(store => setNcs(store, app.ctx(), on ? id : null));
      if (r) app.announce(t(on ? 'ncs.assigned' : 'ncs.cleared', { call: callText(app.participant(id)) }));
      $('#order-list').querySelector(`li[data-key="${CSS.escape(id)}"] button[data-act="ncs"]`)?.focus();
      return;
    }
    const dir = b.dataset.act === 'up' ? -1 : 1;
    const moved = await app.act(store => moveParticipant(store, app.ctx(), id, dir, 'rosterOrder'));
    if (moved) {
      app.announce(t(dir < 0 ? 'roster.movedUp' : 'roster.movedDown', { call: callText(app.participant(id)) }));
      // keep the keyboard on the same button of the moved row
      const row = $('#order-list').querySelector(`li[data-key="${CSS.escape(id)}"] button[data-act="${b.dataset.act}"]`);
      if (row && !row.disabled) row.focus();
      else $('#order-list').querySelector(`li[data-key="${CSS.escape(id)}"] button[data-act="open"]`)?.focus();
    }
  });
}

export function renderControl(app) {
  const list = plannedOrder(app.sd.participants, app.s.ncsId);
  keyedList($('#order-list'), list, {
    key: p => p.id,
    create: () => el('li', { class: 'order-row list-group-item d-flex flex-wrap align-items-center gap-2 px-2' },
      el('span', { class: 'st-mark', 'aria-hidden': 'true' }),
      linkButton({ class: 'open d-inline-flex align-items-baseline gap-2 text-start', 'data-act': 'open' }, el('b', { class: 'call font-monospace' }), el('small', { class: 'pname text-body-secondary' })),
      el('span', { class: 'badges d-inline-flex gap-1' }),
      el('label', {}, el('span', { class: 'visually-hidden' }), el('select', { class: 'form-select form-select-sm status-sel' })),
      rowButton({ class: 'reactivate', 'data-act': 'return' }),
      rowButton({ class: 'ms-auto', 'data-act': 'me' }),
      rowButton({ 'data-act': 'ncs' }),
      rowButton({ 'data-act': 'up' }, '↑'),
      rowButton({ 'data-act': 'down' }, '↓')),
    update: (li, p) => {
      const [mark, open, badges, status, back, meB, ncsB, up, down] = li.children;
      const isNcs = app.s.ncsId === p.id;
      const me = isOwn(app, p);
      // the same marks as the roster: status, speaking now, next
      const turn = turnMark(app, p);
      // like the participants list: only who is on air, and the status symbol
      setText(mark, turn === 'on-air' ? '●' : STATUS_MARK[p.status] || '');
      li.classList.toggle('on-air', turn === 'on-air');
      setText(meB, me ? `★ ${t('own.badge')}` : `☆ ${t('own.badge')}`);
      setAttr(meB, 'aria-pressed', String(me));
      setAttr(meB, 'aria-label', t('own.setLabel', { call: callText(p) }));
      meB.disabled = app.readOnly || isUnresolved(p.call);
      li.classList.toggle('own', isOwn(app, p));
      li.classList.toggle('ncs', isNcs);
      setText(ncsB, isNcs ? '★ NCS' : '☆ NCS');
      setAttr(ncsB, 'aria-pressed', String(isNcs));
      setNamed(ncsB, t('ncs.assignLabel', { call: callText(p) }));
      ncsB.disabled = app.readOnly;
      // the same [me] / [NCS] boxes as in the participants list
      const marks = app.rowBadges(p).filter(m => m.cls === 'own' || m.cls === 'ncs');
      const sig = marks.map(m => m.text).join('|');
      if (badges.dataset.sig !== sig) {
        badges.dataset.sig = sig;
        fill(badges, marks.map(m => pill(m.text, m.cls, m.title)));
      }
      const i = list.indexOf(p);
      setText(open.firstChild, callText(p));
      setText(open.lastChild, `${p.name || ''}${isOwn(app, p) ? ` (${t('own.badge')})` : ''}`);
      setNamed(open, t('control.openLabel', { call: callText(p) }));
      // the station's state, switched here like in its head: checking out
      // closes its presence, coming back opens a new interval
      const [lab, sel] = status.children;
      setText(lab, t('control.statusLabel', { call: callText(p) }));
      if (sel.options.length !== STATUSES.length || sel.dataset.lang !== app.lang()) {
        fill(sel, STATUSES.map(st => el('option', { value: st }, statusLabel(st))));
        sel.dataset.lang = app.lang();
      }
      if (document.activeElement !== sel) sel.value = p.status;
      sel.disabled = app.readOnly;
      li.classList.toggle('out', p.status === 'out');
      // a skipped station comes back right in its line
      back.hidden = p.status === 'active' || p.status === 'unconfirmed';
      setText(back, t('station.return'));
      setAttr(back, 'aria-label', `${t('station.return')}: ${callText(p)}`);
      back.disabled = app.readOnly;
      for (const s of STATUSES) li.classList.toggle(`st-${s}`, p.status === s);

      setAttr(up, 'aria-label', t('roster.upLabel', { call: callText(p) }));
      setAttr(down, 'aria-label', t('roster.downLabel', { call: callText(p) }));
      // the NCS stays first
      const ncsTop = list[0] && list[0].id === app.s.ncsId ? 1 : 0;
      up.disabled = isNcs || i <= ncsTop || app.readOnly;
      down.disabled = isNcs || i === list.length - 1 || app.readOnly;
    },
  });
  if (!list.length) fill($('#order-list'), emptyRow(t('control.empty')));

  for (const f of $('#ctl-add-form').elements) f.disabled = app.readOnly;
  app.controlComment.render();
  $('#btn-close-net').disabled = app.readOnly;
  const addStatus = $('#ctl-add-status');
  if (addStatus.options.length !== STATUSES.length || addStatus.dataset.lang !== app.lang()) {
    const keep = addStatus.value || 'active';
    fill(addStatus, STATUSES.map(st => el('option', { value: st }, statusLabel(st))));
    addStatus.dataset.lang = app.lang();
    addStatus.value = keep;
  }
  setValue($('#se-own'), app.s.own.call || '');
  setValue($('#se-name'), app.s.name || '');
  setValue($('#se-repeater'), (app.s.radio && app.s.radio.repeater) || '');
  setValue($('#se-freq'), (app.s.radio && app.s.radio.freq) || '');
  if (document.activeElement !== $('#se-style')) $('#se-style').value = netStyle(app.s);
  if (document.activeElement !== $('#se-mode')) $('#se-mode').value = (app.s.radio && app.s.radio.mode) || '';
  renderExport(app);
  for (const f of $('#session-edit').elements) f.disabled = app.readOnly;
  const ownIn = app.s.own.base && app.sd.participants.some(p => !p.deleted && p.base === app.s.own.base);
  const ob = $('#btn-checkin-own');
  ob.hidden = !app.s.own.call || ownIn;
  setText(ob, t('control.checkinOwn', { call: app.s.own.call || '' }));
  ob.disabled = app.readOnly;

  // net control: current, the series' suggestion, the handovers
  const ncs = app.participant(app.s.ncsId);
  setText($('#ncs-current'), ncs ? t('ncs.is', { call: `${callText(ncs)}${ncs.name ? ` · ${ncs.name}` : ''}` }) : t('ncs.none'));
  const sug = app.s.suggestedNcs;
  const sugP = sug && app.sd.participants.find(p => p.base === callBase(sug) && !p.deleted);
  const sugBox = $('#ncs-suggest');
  sugBox.hidden = !sug || (sugP && sugP.id === app.s.ncsId);
  if (!sugBox.hidden) {
    const sig = `${sug}|${sugP ? sugP.id : ''}|${app.lang()}|${app.readOnly}`;
    if (sugBox.dataset.sig !== sig) {
      sugBox.dataset.sig = sig;
      fill(sugBox, t('ncs.suggestion', { call: sug }), ' ', sugP ? rowButton({ 'data-pid': sugP.id, disabled: app.readOnly }, t('ncs.assignSuggested', { call: callText(sugP) })) : t('ncs.notCheckedIn'));
    }
  }
  const handovers = liveOf(app.sd.events).filter(e => e.type === 'ncs').sort((a, b) => cmp(a.created, b.created));
  const byId = new Map(app.sd.participants.map(p => [p.id, p]));
  keyedList($('#ncs-history'), handovers, {
    key: e => e.id,
    create: () => el('li', { class: 'list-group-item d-flex flex-wrap align-items-center gap-2 px-0' },
      el('label', { class: 'hint d-inline-flex align-items-center gap-2' }, el('span', {}), el('input', { class: 'form-control w-auto ev-time font-monospace', inputmode: 'numeric', size: 5, autocorrect: 'off', placeholder: 'HH:MM' })),
      el('label', { class: 'check' }, el('input', { type: 'checkbox', class: 'ev-est' }), el('span', {})),
      el('span', { class: 'ev-what' })),
    update: (li, e) => {
      const [tl, el2, what] = li.children;
      setText(tl.firstChild, t('ncs.time', { zone: zone(e.time && e.time.iso) }));
      setValue(tl.lastChild, e.time && e.time.iso ? hm(e.time.iso) : '');
      tl.lastChild.disabled = app.readOnly;
      // set the box only when the stored value changed: a click waiting for
      // its save is not undone by a re-render (Safari does not focus a
      // clicked checkbox, so focus cannot tell)
      const stored = String(!!(e.time && e.time.quality === 'estimated'));
      if (el2.firstChild.dataset.stored !== stored) {
        el2.firstChild.dataset.stored = stored;
        el2.firstChild.checked = stored === 'true';
      }
      el2.firstChild.disabled = app.readOnly;
      setText(el2.lastChild, t('ncs.estimated'));
      const name = id => (id && byId.get(id) ? callText(byId.get(id)) : '—');
      setText(what, `${name(e.from)} → ${name(e.to)}`);
    },
  });
  if (!handovers.length) fill($('#ncs-history'), emptyRow(t('ncs.noHandovers')));

  // removed (soft-deleted) stations: restore or erase; merged ones are
  // part of another station now and only come back through undo
  const removed = app.sd.participants.filter(p => p.deleted && !p.mergedInto).sort((a, b) => cmp(b.deleted, a.deleted));
  keyedList($('#removed-list'), removed, {
    key: p => p.id,
    create: () => el('li', { class: 'task-row list-group-item d-flex flex-wrap align-items-center gap-2 px-0' }, el('span', { class: 'task-note flex-fill' }),
      rowButton({ 'data-act': 'restore' }),
      rowButton({ class: 'danger', 'data-act': 'erase' })),
    update: (li, p) => {
      const [name, rb, eb] = li.children;
      setText(name, `${callText(p)}${p.name ? ` · ${p.name}` : ''}`);
      setText(rb, t('common.restore'));
      setText(eb, t('station.erase'));
      rb.setAttribute('aria-label', t('station.restoreLabel', { call: callText(p) }));
      eb.setAttribute('aria-label', t('station.eraseLabel', { call: callText(p) }));
      rb.disabled = eb.disabled = app.readOnly;
    },
  });
  if (!removed.length) fill($('#removed-list'), emptyRow(t('control.noRemoved')));

  const notes = new Map(app.sd.notes.map(n => [n.id, n]));
  const tasks = liveOf(app.sd.items).filter(i => i.kind === 'task' && i.active !== false && (!i.noteId || (notes.get(i.noteId) && !notes.get(i.noteId).deleted)))
    .sort((a, b) => (a.state === 'done') - (b.state === 'done') || cmp(a.created, b.created));
  keyedList($('#task-list'), tasks, {
    key: i => i.id,
    create: i => el('li', { class: 'task-row list-group-item d-flex flex-wrap align-items-center gap-2 px-0' },
      el('input', { type: 'checkbox', class: 'item-done' }),
      i.noteId ? el('span', { class: 'task-note flex-fill' }) : el('input', { class: 'form-control flex-fill w-auto task-text', autocorrect: 'off' }),
      i.noteId ? linkButton({ 'data-act': 'open' }) : provenanceButton(i)),
    update: (li, i) => {
      const [cb, body, open] = li.children;
      const n = i.noteId ? notes.get(i.noteId) : null;
      const p = n ? app.sd.participants.find(x => x.id === n.participantId) : null;
      const what = n ? `${p ? callText(p) : '?'}: ${n.text}` : i.text;
      cb.checked = i.state === 'done';
      cb.disabled = app.readOnly;
      setAttr(cb, 'aria-label', t('control.taskDone', { what }));
      li.classList.toggle('done', i.state === 'done');
      if (n) setText(body, what); else { setValue(body, i.text); setAttr(body, 'aria-label', t('control.taskText')); body.disabled = app.readOnly; }
      if (open && !n) renderProvenance(open, i);
      if (open && n) { open.dataset.pid = p ? p.id : ''; open.dataset.note = n.id; setText(open, t('turn.toNote')); setNamed(open, t('turn.toNoteLabel', { call: p ? callText(p) : '?' })); }
    },
  });
  if (!tasks.length) fill($('#task-list'), emptyRow(t('control.noTasks')));
  for (const f of $('#task-form').elements) f.disabled = app.readOnly;
  $('#btn-new-round').disabled = app.readOnly;
}
