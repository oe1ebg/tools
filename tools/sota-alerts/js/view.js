// DOM for the popups, the alert and pinned-summit lists, the list of the
// search, the band/mode checkboxes and the status bar. Built with el()
// (../shared/js/dom.js), never HTML strings: names, comments and
// frequencies come from the SOTA API. The actions come in as callbacks
// from app.js.

import { el, fill } from '../../shared/js/dom.js';
import { alertSummitKey, isOwnAlert, sortByOrder } from './alerts.js';
import { timeDisplayPair, cardTimePair, formatAlertsBrief } from './format.js';
import { summitMetaLine, referenceDiff, referenceDiffText, haversineKm, splitSummitKey, summitLinks, activationLine } from './summits.js';
import { tx } from '../../shared/js/i18n.js';

const BTN = 'btn btn-sm btn-outline-secondary';
// a button of a card wraps as a whole in its row, never inside its text
const CARD_BTN = `${BTN} text-nowrap`;

const refButton = (isRef, { setRef, clearRef }) => isRef
  ? el('button', { type: 'button', class: CARD_BTN, onclick: clearRef }, tx('clear reference', 'Bezug aufheben'))
  : el('button', { type: 'button', class: CARD_BTN, onclick: setRef }, tx('set as reference', 'als Bezug setzen'));

const pinButton = (pinned, { pin, unpin }) => pinned
  ? el('button', { type: 'button', class: `${CARD_BTN} danger`, onclick: unpin }, tx('remove pin', 'Pin entfernen'))
  : el('button', { type: 'button', class: CARD_BTN, onclick: pin }, tx('pin this summit', 'diesen Gipfel anheften'));

// "path check" (#408, pathcheck.js): only with a reference, and not in the
// reference's own card. The button is the opener, the focus goes back to it.
const pathButton = (show, { pathCheck }) => show
  ? el('button', { type: 'button', class: BTN, 'data-path-check': '', onclick: e => pathCheck(e.currentTarget) }, tx('path check', 'Funkstrecke prüfen'))
  : null;

const diffLine = diff => diff ? el('div', { class: 'ref-diff' }, referenceDiffText(diff)) : null;

// The head of a card: the name; the reference, height and points; the two
// links on one line.
function popupHead(name, key, meta, assoc, code){
  const links = summitLinks(assoc, code);
  return [
    el('div', { class: 'popup-title fw-semibold' }, name),
    el('div', { class: 'text-body-secondary' }, el('span', { class: 'font-monospace text-nowrap' }, key), meta ? ` · ${meta}` : ''),
    el('div', { class: 'd-flex flex-wrap column-gap-3 mb-2' },
      el('a', { class: 'text-nowrap', href: links.sotadata, target: '_blank', rel: 'noopener' }, 'sotadata ↗'),
      el('a', { class: 'text-nowrap', href: links.sotlas, target: '_blank', rel: 'noopener' }, 'sotl.as ↗')),
  ];
}

// Popup of an alerted, pinned or reference summit.
// ctx: { ownSet, referenceKey, summitMap, isCandidate, timeDisplay }
// on: { setRef, clearRef, pin, unpin, pathCheck(opener) }
export function alertPopup(group, summit, ctx, on){
  const rows = group.alerts.slice()
    .sort((a, b) => a.dateActivated.localeCompare(b.dateActivated))
    .map(a => {
      const { primary, secondary } = cardTimePair(a.dateActivated, ctx.timeDisplay);
      return el('div', { class: isOwnAlert(a, ctx.ownSet) ? 'own border-top py-1' : 'border-top py-1' },
        el('div', { class: 'd-flex flex-wrap justify-content-between column-gap-3' },
          el('b', null, a.activatingCallsign), el('span', { class: 'alert-time text-nowrap' }, primary)),
        secondary ? el('div', { class: 'alert-time-other small text-body-secondary text-end' }, secondary) : null,
        el('div', { class: 'font-monospace text-body-secondary' }, a.frequency),
        a.comments ? el('div', { class: 'comment text-body-secondary' }, a.comments) : null);
    });
  const isRef = group.key === ctx.referenceKey;
  return el('div', { class: 'sota-popup' },
    popupHead(summit.name, group.key, summitMetaLine(summit), group.associationCode, group.summitCode),
    // Popups open on hover (see map.js), so this is the one place
    // distance/elevation-vs-reference needs to live — the connecting line
    // is purely the visual/spatial aid, not a second copy of this text.
    diffLine(referenceDiff(summit, isRef ? null : ctx.referenceKey, ctx.summitMap)),
    el('div', { class: 'd-flex flex-wrap gap-1 my-2' }, refButton(isRef, on), pinButton(ctx.isCandidate, on), pathButton(!!ctx.referenceKey && !isRef, on)),
    rows.length ? rows : el('div', { class: 'border-top py-1 text-body-secondary' }, tx('no alerts in the current date range', 'keine Alerts im gewählten Zeitraum')));
}

// Popup of a dot in the "all summits" overlay; hasActivationData: whether
// the loaded list has activations at all (summits.js activationLine());
// hasRef: a reference is set.
export function allSummitPopup(entry, { pinned, isRef, hasRef, hasActivationData }, on){
  const { assoc, code } = splitSummitKey(entry.key);
  const activations = activationLine(entry, hasActivationData);
  return el('div', { class: 'sota-popup' },
    popupHead(entry.name, entry.key, summitMetaLine(entry), assoc, code),
    activations ? el('div', { class: 'activations' }, activations) : null,
    el('div', { class: 'd-flex flex-wrap gap-1 mt-2' }, refButton(isRef, on), pinButton(pinned, on), pathButton(hasRef && !isRef, on)));
}

// Hovering a list row previews the same reference distance/elevation line
// as hovering its marker on the map would. Per item, since mouseenter/
// mouseleave don't bubble; cheap, the lists are rebuilt on every render.
function hoverable(item, key, hover){
  item.addEventListener('mouseenter', () => hover(key, true));
  item.addEventListener('mouseleave', () => hover(key, false));
  return item;
}

// A row of either list: .list-item is the hook of app.js (click, keys).
const ROW = 'list-item list-group-item list-group-item-action';

function distanceToRefForAlert(a, refSummit, summitMap){
  const summit = summitMap.get(alertSummitKey(a));
  if (!summit) return null;
  return haversineKm(summit.lat, summit.lon, refSummit.lat, refSummit.lon);
}

// ctx: { ownSet, summitMap, referenceKey, timeDisplay }; hover(key, on)
export function renderAlertList(container, alerts, ctx, hover){
  if (!alerts.length){
    fill(container, el('div', { class: 'p-3 text-body-secondary' }, tx('no alerts in range', 'keine Alerts im Zeitraum')));
    return;
  }
  const { ownSet, summitMap, referenceKey } = ctx;
  // Own alerts always come first regardless of sort mode; within each
  // group, sort by distance to the reference (closest first) once one
  // is set — that's the actual question this tool exists to answer —
  // falling back to chronological order otherwise or where a summit's
  // own coordinates aren't resolvable.
  const refSummit = referenceKey ? summitMap.get(referenceKey) : null;
  const sorted = alerts.slice().sort((a, b) => {
    const aOwn = isOwnAlert(a, ownSet), bOwn = isOwnAlert(b, ownSet);
    if (aOwn !== bOwn) return aOwn ? -1 : 1;
    if (refSummit){
      const da = distanceToRefForAlert(a, refSummit, summitMap);
      const db = distanceToRefForAlert(b, refSummit, summitMap);
      if (da != null && db != null && da !== db) return da - db;
    }
    return a.dateActivated.localeCompare(b.dateActivated);
  });
  fill(container,
    refSummit ? el('div', { class: 'list-section-title list-group-item small fw-semibold text-uppercase text-body-secondary' }, tx(`sorted by distance to ${refSummit.name}`, `nach Entfernung zu ${refSummit.name} sortiert`)) : null,
    sorted.map(a => {
      const key = alertSummitKey(a);
      const isRef = key === referenceKey;
      const summit = summitMap.get(key);
      const diff = summit ? referenceDiff(summit, isRef ? null : referenceKey, summitMap) : null;
      const cls = [ROW, isOwnAlert(a, ownSet) ? 'own' : '', isRef ? 'is-ref' : ''].filter(Boolean).join(' ');
      // role=button + tabindex: the whole row is the (keyboard-reachable)
      // set/clear-reference toggle, see app.js (click + keydown, delegated).
      return hoverable(el('div', { class: cls, 'data-summit-key': key, 'data-alert-id': String(a.id ?? ''),
        role: 'button', tabindex: '0', 'aria-pressed': String(isRef), title: tx('click to set/clear as reference summit', 'klicken: als Bezugsgipfel setzen oder aufheben') },
        el('div', { class: 'd-flex justify-content-between gap-2' }, el('b', null, a.activatingCallsign), el('span', { class: 'font-monospace text-body-secondary' }, isRef ? '★ ' : '', key)),
        el('div', { class: 'li-meta text-body-secondary' }, `${timeDisplayPair(a.dateActivated, true, ctx.timeDisplay).primary} · ${a.frequency}`),
        diffLine(diff)), key, hover);
    }));
}

// Pinned candidate summits (from the search box), shown regardless of
// whether they currently have an alert — this is what makes "is this a
// good summit to activate?" answerable even with no alerts of your own.
// ctx: { summitMap, referenceKey, timeDisplay, groups }; on: { hover, unpin }
export function renderCandidatesList(container, candidates, ctx, on){
  if (!candidates.size){ fill(container); return; }
  fill(container, el('div', { class: 'list-section-title list-group-item small fw-semibold text-uppercase text-body-secondary' }, tx('pinned summits', 'angeheftete Gipfel')), [...candidates.values()].map(c => {
    const isRef = c.key === ctx.referenceKey;
    const meta = summitMetaLine(c);
    // Same alert set the map/popup would show for this summit right now
    // (ctx.groups is band/mode-filtered, unlike alertsForSummitInRange).
    const alertBrief = formatAlertsBrief((ctx.groups.get(c.key) || {}).alerts || [], ctx.timeDisplay);
    // The row holds its own "remove pin" button, so it can't be a
    // role=button itself (no nested interactive content); a visually
    // hidden real button does the row's click action (set/clear
    // reference, via the delegated click handler in app.js) for keyboard
    // and screen-reader users instead. It can't show a focus ring itself,
    // so its row does (keyboard focus only, like :focus-visible on the
    // alert rows).
    const row = el('div', { class: isRef ? `${ROW} candidate is-ref` : `${ROW} candidate`, 'data-summit-key': c.key, title: tx('click to set/clear as reference summit', 'klicken: als Bezugsgipfel setzen oder aufheben') });
    const toggle = el('button', { type: 'button', class: 'visually-hidden', 'data-toggle-ref': '', 'aria-pressed': String(isRef),
      onfocus: () => row.classList.toggle('kbd-focus', toggle.matches(':focus-visible')),
      onblur: () => row.classList.remove('kbd-focus') },
    tx(`reference summit: ${c.name} (${c.key})`, `Bezugsgipfel: ${c.name} (${c.key})`));
    fill(row,
      toggle,
      el('div', { class: 'd-flex justify-content-between gap-2' }, el('b', null, c.name), el('span', { class: 'font-monospace text-body-secondary' }, isRef ? '★ ' : '', c.key)),
      meta ? el('div', { class: 'li-meta text-body-secondary' }, meta) : null,
      alertBrief ? el('div', { class: 'text-body-secondary' }, tx(`alert: ${alertBrief}`, `Alert: ${alertBrief}`)) : null,
      diffLine(referenceDiff(c, isRef ? null : ctx.referenceKey, ctx.summitMap)),
      el('button', { type: 'button', class: `${BTN} danger mt-1`, 'data-remove-candidate': c.key,
        onclick: e => { e.stopPropagation(); on.unpin(c.key); } }, tx('remove pin', 'Pin entfernen')));
    return hoverable(row, c.key, on.hover);
  }));
}

/* ---------- the list of "find and pin" ---------- */

// The matches under the field (the shared popover(), app.js wireFind()):
// note lines, then each section with its head line and a row for each
// alert or summit, with its place.
// model: { notes: [text], sections: [{ head, rows: [{ key, rec, alert, place }] }],
//          timeDisplay }; a row without `alert` is a summit.
// on: { choose(key, rec), focus(key) (the focus or the pointer), leave() }
export function renderFindList(pop, model, on){
  const line = text => el('div', { class: 'ac-head' }, text);
  const button = (key, rec, main, detail, place) => el('button', { type: 'button', class: 'ac-item', 'data-find-key': key,
    onclick: () => on.choose(key, rec), onfocus: () => on.focus(key), onmouseenter: () => on.focus(key), onmouseleave: on.leave },
  el('b', null, main), el('small', null, detail), place ? el('span', { class: 'badge rounded-pill border text-body-secondary' }, place) : null);
  const row = ({ key, rec, alert, place }) => {
    if (!alert){
      const meta = summitMetaLine(rec);
      return button(key, rec, key, meta ? `${rec.name} · ${meta}` : rec.name, place);
    }
    const detail = [rec?.name, key, timeDisplayPair(alert.dateActivated, true, model.timeDisplay).primary, alert.frequency].filter(Boolean).join(' · ');
    // without a position there is nothing to show on the map: a line, not a choice
    return rec ? button(key, rec, alert.activatingCallsign, detail, place)
      : line(`${alert.activatingCallsign} · ${detail} · ${tx('no position', 'keine Position')}`);
  };
  fill(pop, model.notes.map(line), model.sections.map(({ head, rows }) => [line(head), rows.map(row)]));
}

/* ---------- band/mode facets, status bar ---------- */

export function renderFacetGroup(container, presentValues, sortOrder, selectedSet){
  const ordered = sortByOrder(presentValues, sortOrder);
  if (!ordered.length){ fill(container, el('span', { class: 'text-body-secondary' }, tx('none in current range', 'keine im Zeitraum'))); return; }
  fill(container, ordered.map(v => {
    const id = `${container.id}-${v.replace(/[^a-zA-Z0-9]/g, '_')}`;
    return el('div', { class: 'form-check form-check-inline' },
      el('input', { type: 'checkbox', class: 'form-check-input', id, value: v, checked: selectedSet.has(v) }),
      el('label', { class: 'form-check-label', for: id }, v));
  }));
}

export function renderStats(statsEl, { alerts, onMap, mine }){
  fill(statsEl, el('b', null, alerts), tx(' alerts · ', ' Alerts · '), el('b', null, onMap), tx(' summits on map · ', ' Gipfel auf der Karte · '), el('b', null, mine), tx(' yours', ' eigene'));
}

// The number of alerts in the folded-in area (#373), always with its word:
// a bare number beside the signs would read as a count of filters.
export function renderFoldCount(countEl, alerts){
  fill(countEl, el('b', null, alerts), tx(' alerts', ' Alerts'));
}

// A sign of the folded-in area (#373): a short word on the screen, and the
// whole statement for a screen reader. Text, not colour alone (WCAG 1.4.1).
export function renderFoldSign(signEl, on, short, full){
  signEl.hidden = !on;
  fill(signEl, el('span', { 'aria-hidden': 'true' }, short), el('span', { class: 'visually-hidden' }, full));
}

// ref: { name, key } or null
export function renderRefIndicator(refEl, ref, clearRef){
  if (!ref){ refEl.textContent = ''; return; }
  fill(refEl, tx('reference: ', 'Bezug: '), el('b', null, ref.name), ` (${ref.key}) `,
    el('button', { type: 'button', class: 'btn btn-link p-0', id: 'btn-clear-ref-toolbar', 'aria-label': tx('clear reference', 'Bezug aufheben'), onclick: clearRef }, '✕'));
}
