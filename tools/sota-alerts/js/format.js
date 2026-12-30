// Alert times (UTC or local, the header's toggle) and the one-line alert
// summaries. Pure; `mode` is 'utc' or 'local'.

// ISO 8601 and 24-hour in both zones (root AGENTS.md): built from the
// date's parts, never from a locale-dependent formatter.
import { tx } from '../../shared/js/i18n.js';

const pad2 = n => String(n).padStart(2, '0');
export function formatTimeUTC(t){ return t.toISOString().slice(11, 16) + 'Z'; }
export function formatTimeLocal(t){ return `${pad2(t.getHours())}:${pad2(t.getMinutes())}`; }
const formatDateLocal = t => `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}`;

// The two zones of a time, each with its label for where it is the other
// one: "UTC …" and "local …" / "lokal …". Every alert-time display in the
// app goes through these, so the header's UTC/local toggle changes them all
// in the same way.
const zones = t => ({
  utc: { date: t.toISOString().slice(0, 10), time: formatTimeUTC(t), label: s => `UTC ${s}` },
  local: { date: formatDateLocal(t), time: formatTimeLocal(t), label: s => tx(`local ${s}`, `lokal ${s}`) },
});
const other = mode => mode === 'local' ? 'utc' : 'local';
const selected = mode => mode === 'local' ? 'local' : 'utc';

// `primary` is the zone that the toggle selects; `secondary` is the other
// one, with its label.
export function timeDisplayPair(dateActivated, withDate, mode){
  const t = new Date(dateActivated);
  if (isNaN(t)) return { primary: dateActivated, secondary: '' };
  const z = zones(t);
  const show = ({ date, time }) => withDate ? `${date} ${time}` : time;
  return { primary: show(z[selected(mode)]), secondary: z[other(mode)].label(show(z[other(mode)])) };
}

// The time of an alert on the card: the date and the time in the selected
// zone, and the other zone below it, with its date only when that is
// another day.
export function cardTimePair(dateActivated, mode){
  const t = new Date(dateActivated);
  if (isNaN(t)) return { primary: dateActivated, secondary: '' };
  const z = zones(t);
  const a = z[selected(mode)], b = z[other(mode)];
  return { primary: `${a.date} ${a.time}`, secondary: b.label(b.date === a.date ? b.time : `${b.date} ${b.time}`) };
}

// One-line "when · who" summary for a single alert, shared by search-result
// cards and the pinned-summits list — anywhere a summit needs to show
// "there's an alert here" without the full popup.
export function formatAlertBrief(a, mode){
  const when = timeDisplayPair(a.dateActivated, true, mode).primary;
  const who = a.activatorName ? `${a.activatingCallsign} (${a.activatorName})` : a.activatingCallsign;
  return `${when} · ${who}`;
}

export function formatAlertsBrief(alerts, mode, cap = 3){
  if (!alerts.length) return null;
  return alerts.slice(0, cap).map(a => formatAlertBrief(a, mode)).join('; ') + (alerts.length > cap ? tx(` +${alerts.length - cap} more`, ` +${alerts.length - cap} weitere`) : '');
}

// A number with `digits` decimals: the decimal comma in German (de-AT), and a
// real minus sign (−) for a negative value; no sign for a value that rounds to 0.
export function formatDecimal(n, digits = 1){
  const s = Math.abs(n).toFixed(digits);
  const text = n < 0 && Number(s) !== 0 ? `−${s}` : s;
  return tx(text, text.replace('.', ','));
}
