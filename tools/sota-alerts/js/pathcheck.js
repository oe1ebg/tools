// The path check (#408): the sheet beside the map for the path from a summit
// to the reference. Controller and view: it loads the terrain (api.js), runs
// the two propagation models (propagation.js) and shows the estimate for each
// mode, the terrain profile and the facts. The sheet is #path-panel in
// index.html: a region, not a modal; the summit is held by its key, because
// renderAll() rebuilds the popups and the markers.

import { el, fill, trackExpanded, isComposing } from '../../shared/js/dom.js';
import { tx } from '../../shared/js/i18n.js';
import { loadModels } from './propagation.js';
import { planProfile, sampleProfile, MAX_DISTANCE_M, MAX_TILES } from './terrain.js';
import { loadTerrainTiles } from './api.js';
import { isAbort, TERRAIN_TILE_TIMEOUT_MS } from './request.js';
import { BANDS, estimate, fsplDb } from './linkbudget.js';
import { analyse } from './pathgeom.js';
import { loadPathStation, savePathStation, clearPathStation, normalizePathStation } from './store.js';
import { formatDecimal } from './format.js';
import { haversineKm } from './summits.js';

const BTN = 'btn btn-sm btn-outline-secondary';
const BAND_LABEL = { '2m': '2 m', '70cm': '70 cm', '23cm': '23 cm' };
const SCALE_DB = 30; // the scale shows −30 … +30 dB
const SYMBOL = { likely: '✓', marginal: '~', unlikely: '✕' };
const word = v => ({
  likely: tx('likely', 'wahrscheinlich'),
  marginal: tx('marginal', 'grenzwertig'),
  unlikely: tx('unlikely', 'unwahrscheinlich'),
})[v];
const polWord = p => (p === 'v' ? tx('vertical', 'vertikal') : 'horizontal');
const db = n => `${formatDecimal(n)} dB`;
const signed = n => (n > 0 && Number(n.toFixed(1)) !== 0 ? '+' : '') + formatDecimal(n);
const km = m => formatDecimal(m / 1000);
const nameOf = (s, key) => s?.name || key;

/* ---------- the chart: an inline SVG, drawn in the page's colours (style.css) ---------- */

const SVG_NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}, ...kids){
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  n.append(...kids);
  return n;
}

function niceStep(range, count){
  const raw = range / count, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

// Index ranges [from, to] of flagged points, one point wider on each side.
function runs(flags){
  const out = [];
  for (let i = 0; i < flags.length; i++){
    if (!flags[i]) continue;
    let j = i;
    while (j + 1 < flags.length && flags[j + 1]) j++;
    out.push([Math.max(0, i - 1), Math.min(flags.length - 1, j + 1)]);
    i = j;
  }
  return out;
}

// The chart in the width of its box, so its text stays 12 px (style.css
// reserves the aspect ratio, so the sheet does not move when it comes).
function drawChart(box, { an, distanceM, names, label }){
  const W = Math.max(280, Math.round(box.clientWidth) || 480), H = Math.round(W * 30 / 48);
  const L = 44, R = 8, T = 22, B = 30;
  const s = an.samples;
  let lo = Infinity, hi = -Infinity;
  for (const p of s){ lo = Math.min(lo, p.groundM, p.fresnelM); hi = Math.max(hi, p.groundM, p.losM); }
  const pad = (hi - lo) * 0.08 || 10;
  lo -= pad; hi += pad;
  const x = d => L + (d / distanceM) * (W - L - R);
  const y = h => T + (1 - (h - lo) / (hi - lo)) * (H - T - B);
  const pts = (f, from = 0, to = s.length - 1) => s.slice(from, to + 1).map(p => `${x(p.dM).toFixed(1)},${y(f(p)).toFixed(1)}`);
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label });
  root.append(svg('defs', {}, svg('pattern', { id: 'pc-hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' },
    svg('line', { class: 'pc-hatch', x1: 0, y1: 0, x2: 0, y2: 6 }))));
  const yStep = niceStep(hi - lo, 4), xStep = niceStep(distanceM / 1000, 5);
  for (let h = Math.ceil(lo / yStep) * yStep; h <= hi; h += yStep){
    root.append(svg('line', { class: 'pc-grid', x1: L, x2: W - R, y1: y(h), y2: y(h) }),
      svg('text', { x: L - 4, y: y(h) + 4, 'text-anchor': 'end' }, String(Math.round(h))));
  }
  for (let k = 0; k <= distanceM / 1000 + 1e-9; k += xStep){
    root.append(svg('line', { class: 'pc-axis', x1: x(k * 1000), x2: x(k * 1000), y1: H - B, y2: H - B + 4 }),
      svg('text', { x: x(k * 1000), y: H - B + 16, 'text-anchor': 'middle' }, Number.isInteger(+k.toFixed(6)) ? String(Math.round(k)) : formatDecimal(k)));
  }
  root.append(svg('text', { x: W - R, y: H - 2, 'text-anchor': 'end' }, 'km'), svg('text', { x: 2, y: 12 }, 'm'));
  root.append(svg('polygon', { class: 'pc-terrain', points: [`${L},${H - B}`, ...pts(p => p.groundM), `${W - R},${H - B}`].join(' ') }));
  root.append(svg('polyline', { class: 'pc-fresnel', points: pts(p => p.fresnelM).join(' ') }),
    svg('polyline', { class: 'pc-los', points: pts(p => p.losM).join(' ') }));
  // blocked terrain: hatched and a thick outline, not colour alone
  for (const [a, b] of runs(s.map(p => p.blocked))){
    root.append(svg('polygon', { class: 'pc-blocked-area', fill: 'url(#pc-hatch)', points: [`${x(s[a].dM)},${H - B}`, ...pts(p => p.groundM, a, b), `${x(s[b].dM)},${H - B}`].join(' ') }),
      svg('polyline', { class: 'pc-blocked', points: pts(p => p.groundM, a, b).join(' ') }));
  }
  root.append(svg('line', { class: 'pc-axis', x1: L, x2: W - R, y1: H - B, y2: H - B }), svg('line', { class: 'pc-axis', x1: L, x2: L, y1: T, y2: H - B }));
  for (const p of [s[0], s[s.length - 1]]) root.append(svg('line', { class: 'pc-mark', x1: x(p.dM), x2: x(p.dM), y1: y(p.groundM), y2: y(p.losM) }));
  // the names at the top, each in its half
  const fit = t => (t.length * 7 > W / 2 - 8 ? `${t.slice(0, Math.max(3, Math.floor((W / 2 - 8) / 7) - 1))}…` : t);
  root.append(svg('text', { x: L, y: T - 8 }, fit(names[0])), svg('text', { x: W - R, y: T - 8, 'text-anchor': 'end' }, fit(names[1])));
  fill(box, root);
}

/* ---------- the result table ---------- */

// The scale of a row: P.1812's pin above the track, ITM's below, the bar
// between them is how far apart they are. top is null when P.1812 gave no
// result. aria-hidden: the cells carry the numbers.
function scale(top, bottom){
  const X = m => Math.max(1, Math.min(119, (m + SCALE_DB) * 2));
  const g = svg('svg', { class: 'pc-scale', viewBox: '0 0 120 20', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' },
    svg('rect', { class: 'pc-zone-unlikely', x: 0, y: 8.5, width: 40, height: 3 }),
    svg('rect', { class: 'pc-zone-marginal', x: 40, y: 8.5, width: 40, height: 3 }),
    svg('rect', { class: 'pc-zone-likely', x: 80, y: 8.5, width: 40, height: 3 }));
  const xb = X(bottom.marginDb);
  if (top){
    const xt = X(top.marginDb);
    g.append(svg('rect', { class: 'pc-span', x: Math.min(xt, xb), y: 7.5, width: Math.abs(xt - xb), height: 5 }),
      svg('path', { class: 'pc-pin', d: `M${xt - 3.5} 0h7l-3.5 7z` }));
  }
  g.append(svg('path', { class: 'pc-pin', d: `M${xb - 3.5} 20h7l-3.5 -7z` }));
  return g;
}

const unit = () => el('span', { class: 'pc-unit' }, ' dB');

function modelCell(m){
  if (!m) return el('td', { class: 'pc-model text-body-secondary' }, tx('no result', 'kein Ergebnis'));
  return el('td', { class: `pc-model pc-${m.verdict}` },
    el('span', { class: 'pc-lamp', 'aria-hidden': 'true' }, SYMBOL[m.verdict]),
    el('span', { class: 'pc-word' }, word(m.verdict), ' '),
    el('span', { class: 'pc-num' }, signed(m.marginDb)), unit());
}

// Margins further apart than this mark a row as uncertain, also with the same verdict.
const APART_DB = 10;

// A row is uncertain when the verdicts differ or the margins are more than
// APART_DB apart. -> the note under the row, or null.
function uncertainNote(p, i){
  if (!p) return null;
  const apart = Math.abs(p.marginDb - i.marginDb);
  if (p.verdict !== i.verdict){
    return tx(`The models disagree: P.1812 says ${word(p.verdict)}, ITM says ${word(i.verdict)}. They are ${db(apart)} apart.`,
      `Die Modelle sind uneinig: P.1812 sagt ${word(p.verdict)}, ITM sagt ${word(i.verdict)}. Abstand ${db(apart)}.`);
  }
  if (apart > APART_DB){
    return tx(`Uncertain: the models are ${db(apart)} apart. This is typical for a path with deep or several obstructions.`,
      `Unsicher: Die Modelle liegen ${db(apart)} auseinander. Das ist typisch für eine Strecke mit tiefen oder mehreren Hindernissen.`);
  }
  return null;
}

// P.1812 first, ITM (always there) as the second opinion; p1812 is null
// when P.1812 gave no result.
function resultTable(band, p1812, itm){
  const head = el('tr', null,
    el('th', { scope: 'col' }, tx('mode', 'Mode')),
    el('th', { scope: 'col' }, el('span', { class: 'pc-long' }, 'ITU-R '), 'P.1812'),
    el('th', { scope: 'col' }, 'ITM', el('span', { class: 'pc-long' }, ' (Longley-Rice)')),
    el('th', { scope: 'col', class: 'pc-key' },
      el('span', { 'aria-hidden': 'true' }, '▼ P.1812'), el('span', { 'aria-hidden': 'true' }, '▲ ITM'),
      el('span', { class: 'visually-hidden' }, tx('scale', 'Skala'))),
    el('th', { scope: 'col', class: 'pc-apart' }, tx('apart', 'Abstand')));
  const body = [];
  itm.modes.forEach((i, n) => {
    const p = p1812?.modes[n];
    const note = uncertainNote(p, i);
    body.push(el('tr', { class: note ? 'pc-split' : null },
      el('th', { scope: 'row', class: n < 3 ? 'fw-semibold' : 'fw-normal' }, i.mode,
        el('span', { class: 'd-block small fw-normal text-body-secondary' }, polWord(i.pol))),
      modelCell(p), modelCell(i),
      el('td', { class: 'pc-bar' }, scale(p, i)),
      el('td', { class: note ? 'pc-apart fw-semibold' : 'pc-apart' }, p ? db(Math.abs(p.marginDb - i.marginDb)) : '')));
    if (note){
      body.push(el('tr', { class: 'pc-note' }, el('td', { colspan: '5', class: 'small' },
        el('span', { class: 'pc-flag', 'aria-hidden': 'true' }, '≠'), ' ', note)));
    }
  });
  const axis = el('div', { class: 'pc-axis-labels', 'aria-hidden': 'true' },
    // no unit here: the caption names dB, and "+30 dB" would run into "+10"
    ['−30', '−10', '+10', '+30'].map(t => el('span', null, t)));
  return el('table', { class: 'table table-sm caption-top pc-table' },
    el('caption', { class: 'small' }, tx(`Margin on ${band}, in the weaker direction. Likely from +10 dB, unlikely below −10 dB.`,
      `Reserve auf ${band}, in der schwächeren Richtung. Wahrscheinlich ab +10 dB, unwahrscheinlich unter −10 dB.`)),
    el('thead', null, head),
    el('tbody', null, body),
    el('tfoot', null, el('tr', null, el('td', { colspan: '3' }), el('td', { class: 'pc-bar' }, axis), el('td', { class: 'pc-apart' }))));
}

/* ---------- the sheet ---------- */

// panel: #path-panel; getState() -> { referenceKey, summit(key) -> record|null };
// onClose(): after the sheet closed (the map takes the room back).
export function createPathCheck({ panel, getState, onClose }){
  const $ = id => panel.querySelector(`#${id}`);
  const title = $('path-title'), status = $('path-status'), result = $('path-result'), chart = $('path-chart'), facts = $('path-facts');
  const stationInputs = [...panel.querySelectorAll('input[data-field]')];
  const stationError = $('path-station-error');

  let cur = null;        // { key, opener, a, b, refKey, sig }: the open path
  let data = null;       // { plan, elevations, models } of the loaded path
  let problem = null;    // { code, tile, detail } when the check failed
  let loading = false;
  let saveFailed = false;
  let lastChart = null;  // what the chart shows, to draw it again in a new width
  let run = 0, controller = null;
  let station = loadPathStation();
  let band = '2m';

  // the live region: written only when its text changes
  function setStatus(text, cls = 'text-body-secondary', flag = null){
    const key = `${cls}|${flag}|${text}`;
    if (status.dataset.key === key) return;
    status.dataset.key = key;
    status.className = `small mb-2 ${cls}`;
    fill(status, flag ? [el('span', { class: 'pc-flag', 'aria-hidden': 'true' }, flag), ' '] : null, text);
  }

  const end = s => ({ lat: s.lat, lon: s.lon, knownHeightM: Number.isFinite(s.altM) ? s.altM : null });

  function problemText({ code, tile, detail }){
    switch (code){
      case 'too-long': return tx(`The path is longer than ${MAX_DISTANCE_M / 1000} km.`, `Die Funkstrecke ist länger als ${MAX_DISTANCE_M / 1000} km.`);
      case 'too-many-tiles': return tx(`The path needs more than ${MAX_TILES} terrain tiles. The path check works only for shorter paths.`,
        `Die Funkstrecke braucht mehr als ${MAX_TILES} Geländekacheln. Die Prüfung geht nur für kürzere Strecken.`);
      case 'tile': return tx(`The terrain tile ${tile} did not load. Check the network connection, then select "try again".`,
        `Die Geländekachel ${tile} wurde nicht geladen. Die Netzverbindung prüfen, dann „erneut versuchen“ wählen.`);
      case 'timeout': return tx(`The terrain tile ${tile} did not arrive within ${TERRAIN_TILE_TIMEOUT_MS / 1000} s. Check the network connection, then select "try again".`,
        `Die Geländekachel ${tile} kam nicht innerhalb von ${TERRAIN_TILE_TIMEOUT_MS / 1000} s. Die Netzverbindung prüfen, dann „erneut versuchen“ wählen.`);
      case 'canvas-noise': return tx('This browser changes the pixels of images (a privacy setting or a private window). The terrain heights would be wrong. Allow canvas access for this page, or use another browser.',
        'Dieser Browser verändert die Pixel von Bildern (eine Datenschutz-Einstellung oder ein privates Fenster). Die Geländehöhen wären falsch. Den Canvas-Zugriff für diese Seite erlauben oder einen anderen Browser verwenden.');
      case 'wasm': return tx('The path check needs WebAssembly and a current browser. This browser blocks WebAssembly or cannot load the models. The rest of the map works.',
        'Die Prüfung braucht WebAssembly und einen aktuellen Browser. Dieser Browser sperrt WebAssembly oder kann die Modelle nicht laden. Der Rest der Karte funktioniert.');
      case 'position': return tx(`The page has no position for ${tile}.`, `Die Seite kennt die Position von ${tile} nicht.`);
      case 'itm': return tx(`The ITM model gave no result (code ${detail}). Change the antenna heights in "station values".`,
        `Das ITM-Modell hat kein Ergebnis (Code ${detail}). Die Antennenhöhen unter „Stationswerte“ ändern.`);
      default: return tx(`The path check failed (${detail}).`, `Die Prüfung ist fehlgeschlagen (${detail}).`);
    }
  }
  const RETRY = new Set(['tile', 'timeout', 'wasm', 'other']);

  function renderTitle(){
    const { a, b, key, refKey } = cur;
    const dist = a && b ? `${formatDecimal(haversineKm(a.lat, a.lon, b.lat, b.lon))} km` : null;
    fill(title, `${nameOf(a, key)} ↔ ${nameOf(b, refKey)}`, dist ? el('span', { class: 'fw-normal text-body-secondary' }, ` · ${dist}`) : null);
  }

  // a path beyond the limits is no failure: said as a note, not as an error
  const LIMIT = new Set(['too-long', 'too-many-tiles']);
  const LONG_PATH_M = 300_000;

  function showProblem(p){
    setStatus(problemText(p), LIMIT.has(p.code) ? '' : 'text-danger-emphasis fw-semibold');
    fill(result, RETRY.has(p.code) ? el('button', { type: 'button', class: BTN, id: 'path-retry', onclick: () => { title.focus(); check(); } }, tx('try again', 'erneut versuchen')) : null);
    chart.hidden = true;
    fill(chart);
    lastChart = null;
    fill(facts, el('p', { class: 'small text-body-secondary mb-0' }, tx('no estimate', 'keine Schätzung')));
  }

  // Everything from the state; also after a change of language, band or
  // station values (none of them sends a request).
  function render(){
    if (!cur) return;
    renderTitle();
    // room for the table while the terrain loads: the buttons under it stay where they are
    result.classList.toggle('pc-loading', !problem && (loading || !data));
    if (problem) return showProblem(problem);
    chart.hidden = false;
    if (loading || !data){
      setStatus(tx('loading terrain…', 'Gelände wird geladen …'));
      fill(result); fill(chart); lastChart = null;
      fill(facts, el('p', { class: 'small text-body-secondary mb-0' }, tx('no estimate yet', 'noch keine Schätzung')));
      return;
    }
    const { plan, elevations, models } = data;
    const fMhz = BANDS[band].fMhz, hA = station.a.heightM, hB = station.b.heightM;
    const base = { hTx: hA, hRx: hB, elevations, stepM: plan.stepM, fMhz };
    const itm = [0, 1].map(pol => models.itm({ ...base, pol }));
    const bad = itm.find(r => r.lossDb == null);
    if (bad) return showProblem({ code: 'itm', detail: bad.error });
    const p = models.p1812 ? [0, 1].map(pol => models.p1812({ ...base, pol, a: { lat: cur.a.lat, lon: cur.a.lon }, b: { lat: cur.b.lat, lon: cur.b.lon } })) : null;
    const pOk = !!p && p.every(r => r.lossDb != null);
    const ends = [station.a, station.b].map(e => ({ powerW: e.powerW, gainDbi: e.gainDbi }));
    const est = estimate({ band, lossH: itm[0].lossDb, lossV: itm[1].lossDb, ends });
    const estP = pOk ? estimate({ band, lossH: p[0].lossDb, lossV: p[1].lossDb, ends }) : null;
    const bandLabel = BAND_LABEL[band];

    // the summary line: the live region says it after each new result
    const differ = estP ? est.modes.filter((m, n) => uncertainNote(estP.modes[n], m)).map(m => m.mode) : [];
    const saveNote = saveFailed ? tx(' The page could not keep the station values in this browser.', ' Die Seite konnte die Stationswerte nicht in diesem Browser speichern.') : '';
    if (!estP) setStatus(tx('P.1812 did not load or gave an error. Only ITM gave a result.', 'P.1812 wurde nicht geladen oder hat einen Fehler gemeldet. Nur ITM hat ein Ergebnis.') + saveNote, 'fw-semibold');
    else if (differ.length) setStatus(tx(`The models differ on ${differ.length} of ${est.modes.length} modes: ${differ.join(', ')}. Treat these as uncertain.`,
      `Die Modelle weichen bei ${differ.length} von ${est.modes.length} Modes ab: ${differ.join(', ')}. Diese Ergebnisse sind unsicher.`) + saveNote, 'fw-semibold', '≠');
    else setStatus(tx('Both models give the same result for all modes.', 'Beide Modelle geben für alle Modes dasselbe Ergebnis.') + saveNote, 'text-body-secondary', '=');

    fill(result, resultTable(bandLabel, estP, est), plan.distanceM > LONG_PATH_M ? el('p', { class: 'small text-body-secondary mb-2', id: 'path-long' },
      tx(`This path is longer than ${LONG_PATH_M / 1000} km. The estimate describes normal conditions. A contact over such a path usually needs a tropospheric opening, and the path check does not include one.`,
        `Diese Funkstrecke ist länger als ${LONG_PATH_M / 1000} km. Die Schätzung beschreibt normale Bedingungen. Eine Verbindung über so eine Strecke braucht meist eine Überreichweite, und die fehlt in der Prüfung.`)) : null);

    const an = analyse({ elevations, stepM: plan.stepM }, hA, hB, fMhz);
    const aName = nameOf(cur.a, cur.key), w = an.worst, short = !Number.isFinite(w.clearanceM);
    const losText = an.losFree ? tx('free', 'frei') : tx('blocked', 'verdeckt');
    const label = tx(`Terrain profile, ${km(plan.distanceM)} km. The line of sight is ${losText}.`, `Geländeprofil, ${km(plan.distanceM)} km. Die Sichtlinie ist ${losText}.`)
      + (an.losFree || short ? '' : tx(` Highest obstacle: ${Math.round(w.heightM)} m at ${km(w.distanceM)} km from ${aName}.`, ` Höchstes Hindernis: ${Math.round(w.heightM)} m bei ${km(w.distanceM)} km von ${aName}.`));
    lastChart = { an, distanceM: plan.distanceM, names: [aName, nameOf(cur.b, cur.refKey)], label };
    drawChart(chart, lastChart);

    const fspl = fsplDb(plan.distanceM, fMhz);
    const lossText = r => tx(`${db(r[0].lossDb)} horizontal, ${db(r[1].lossDb)} vertical`, `${db(r[0].lossDb)} horizontal, ${db(r[1].lossDb)} vertikal`);
    const cost = r => db(Math.min(r[0].lossDb, r[1].lossDb) - fspl);
    const rows = [
      [tx('line of sight', 'Sichtlinie'), `${an.losFree ? '✓' : '✕'} ${losText}`],
      short ? null : an.losFree
        ? [tx('smallest clearance', 'kleinster Abstand zur Sichtlinie'), tx(`${Math.round(w.clearanceM)} m, ${km(w.distanceM)} km from ${aName}`, `${Math.round(w.clearanceM)} m, ${km(w.distanceM)} km von ${aName}`)]
        : [tx('highest obstacle', 'höchstes Hindernis'), tx(`${Math.round(w.heightM)} m, ${km(w.distanceM)} km from ${aName}, ${Math.round(-w.clearanceM)} m above the line of sight`,
          `${Math.round(w.heightM)} m, ${km(w.distanceM)} km von ${aName}, ${Math.round(-w.clearanceM)} m über der Sichtlinie`)],
      [tx('path loss, P.1812', 'Streckendämpfung, P.1812'), pOk ? lossText(p) : tx('no result', 'kein Ergebnis')],
      [tx('path loss, ITM', 'Streckendämpfung, ITM'), lossText(itm)],
      [tx('free-space loss', 'Freiraumdämpfung'), db(fspl)],
      [tx('terrain cost', 'Geländeanteil'), `P.1812 ${pOk ? cost(p) : tx('no result', 'kein Ergebnis')}, ITM ${cost(itm)}`],
    ].filter(Boolean);
    fill(facts, el('dl', { class: 'row gx-2 small mb-0' }, rows.flatMap(([k, v]) => [
      el('dt', { class: 'col-5 fw-normal text-body-secondary' }, k), el('dd', { class: 'col-7 mb-1' }, v)])));
  }

  // Loads the terrain of the open path and computes. A new check cancels the
  // one before; the same tile loads once in a visit (api.js).
  async function check(){
    controller?.abort();
    const mine = controller = new AbortController();
    const id = ++run;
    data = null; problem = null; loading = false;
    if (!cur.a || !cur.b){ problem = { code: 'position', tile: cur.a ? cur.refKey : cur.key }; render(); return; }
    const a = end(cur.a), b = end(cur.b);
    let plan;
    try { plan = planProfile(a, b); }
    catch (err){ problem = { code: err.message, detail: err.message }; render(); return; } // no request above the limit
    loading = true;
    render();
    try {
      const models = await loadModels();
      const tiles = await loadTerrainTiles(plan.tiles, { signal: mine.signal });
      if (id !== run) return;
      data = { plan, models, elevations: sampleProfile(plan, a, b, (z, x, y) => tiles.get(`${z}/${x}/${y}`)) };
    } catch (err){
      if (isAbort(err) || id !== run) return; // cancelled: a newer check or the sheet closed
      problem = { code: ['tile', 'timeout', 'canvas-noise', 'wasm'].includes(err.code) ? err.code : 'other', tile: err.tile, detail: err.message };
    }
    loading = false;
    render();
  }

  /* station values (store.js keeps them in this browser) */

  const shown = n => formatDecimal(n, (String(n).split('.')[1] || '').length);
  function fillStation(){
    for (const input of stationInputs){
      if (input.getAttribute('aria-invalid') !== 'true') input.value = shown(station[input.dataset.end][input.dataset.field]);
    }
  }
  function markField(input, bad){
    input.classList.toggle('is-invalid', bad);
    if (bad){ input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'path-station-error'); }
    else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
  }
  // The fields as values, or null while one is not valid (marked, and said
  // under the fields). The limits are those of store.js.
  function readStation(){
    const next = { a: { ...station.a }, b: { ...station.b } };
    let bad = false;
    for (const input of stationInputs){
      const { end: e, field } = input.dataset;
      const text = input.value.trim();
      const n = Number(text.replace(',', '.'));
      const ok = text !== '' && Number.isFinite(n) && normalizePathStation({ [e]: { [field]: n } })[e][field] === n;
      markField(input, !ok);
      if (ok) next[e][field] = n;
      bad ||= !ok;
    }
    stationError.hidden = !bad;
    return bad ? null : next;
  }
  function commitStation(){
    const next = readStation();
    if (!next) return;
    station = next;
    saveFailed = !savePathStation(next);
    render();
  }

  /* wiring */

  $('path-close').addEventListener('click', () => close());
  // Esc anywhere in the sheet: shared closeOnEscape() needs a button with
  // aria-expanded that stays, and the opener sits in a popup that renderAll() rebuilds.
  panel.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape' || ev.defaultPrevented || isComposing(ev)) return;
    ev.preventDefault();
    ev.stopPropagation();
    close();
  });
  panel.querySelector('#path-band').addEventListener('change', ev => { band = ev.target.value; render(); });
  for (const [btn, box] of [['path-facts-btn', 'path-facts'], ['path-station-btn', 'path-station']]){
    trackExpanded($(btn), $(box));
    $(btn).addEventListener('click', () => { $(box).hidden = !$(box).hidden; });
  }
  for (const input of stationInputs){
    input.addEventListener('change', commitStation);
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter') commitStation(); });
  }
  $('path-station-reset').addEventListener('click', () => {
    clearPathStation();
    station = loadPathStation();
    saveFailed = false;
    for (const input of stationInputs) markField(input, false);
    stationError.hidden = true;
    fillStation();
    render();
  });
  fillStation();
  // the chart again in a new width of the sheet (phone turned, window resized)
  let chartWidth = 0;
  new ResizeObserver(() => {
    const w = chart.clientWidth;
    if (lastChart && w && Math.abs(w - chartWidth) > 16){ chartWidth = w; drawChart(chart, lastChart); }
  }).observe(chart);

  // Compares the path with the state: closes the sheet when the reference is
  // gone or is the summit, checks again when an end moved, else nothing.
  function refresh(force = false){
    if (!cur) return;
    const { referenceKey, summit } = getState();
    if (!referenceKey || referenceKey === cur.key){ close(); return; }
    cur.a = summit(cur.key) || cur.a;
    cur.b = summit(referenceKey);
    cur.refKey = referenceKey;
    const sig = [referenceKey, ...[cur.a, cur.b].flatMap(s => (s ? [s.lat, s.lon, s.altM] : ['-']))].join('|');
    if (!force && sig === cur.sig) return;
    cur.sig = sig;
    check();
  }

  function open(key, opener){
    const same = cur?.key === key;
    cur = { ...(same ? cur : { key, a: null, sig: null }), opener };
    panel.hidden = false;
    refresh(!same);
    // the heading, not the close button: a screen reader then reads what
    // the sheet is about (both ends, the distance); Tab goes on to "close"
    if (cur) title.focus();
  }

  // The focus goes back to the opener when it was in the sheet. The card
  // may be gone (it closes by itself, and renderAll() builds it again):
  // then to the summit's marker, and to the map when it has none (a dot).
  function close(){
    if (!cur) return;
    const { opener, key } = cur;
    const hadFocus = panel.contains(document.activeElement);
    run++;
    controller?.abort();
    cur = null; data = null; problem = null; loading = false; lastChart = null;
    panel.hidden = true;
    if (hadFocus) (opener?.isConnected && opener.getClientRects().length ? opener
      : document.querySelector(`.leaflet-marker-icon[aria-label^="${CSS.escape(key)}:"]`) || document.getElementById('map'))?.focus();
    onClose?.();
  }

  return {
    open, close,
    refresh: () => refresh(false),
    relabel: () => { fillStation(); render(); },
    isOpen: () => !!cur,
  };
}

