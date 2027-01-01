// Log templates: which extra fields a line has beyond callsign, time,
// repeater flag and note. Field `adif` names a standard ADIF field; fields
// without one are exported as APP_OE1EBG_<KEY> (see export.js).
//
// Field types: text, rst, radio (options [value, label] or [value, label,
// label on screen] when the screen says it shorter than the exports), location (free
// text resolved with the offline Vienna lookup; the resolution is stored on
// the line as `loc`, and `plzKey` names a field that gets the resolved PLZ).
// `showIf` hides a field unless another field has the given value (or one
// of the given values). `optionsBy: [fieldKey, { value: options }]` makes
// a radio field's options depend on another field. `grade` marks school
// grades 1-5 (averaged in the summary). `short` is the label in compact
// views (map cards; '' = value only, missing = left out there); fields with
// the same `group` are shown together under that name. `example` is a
// sample value for the template preview in "+ Neues Log" (exampleValues()).
// A template's `formOrder` (field keys) is the order of the entry form and
// the log's cells (entryFields()); `fields` keeps the stored and exported
// order. `hint` is the field's title (for radio groups also its description).

// School grades for the siren test: 1 = sehr gut hörbar ... 5 = nicht hörbar.
const GRADES = [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']];
const GRADE_HINT = 'Schulnote: 1 = sehr gut hörbar, 2 = gut, 3 = befriedigend, 4 = kaum, 5 = nicht hörbar';

// Major OS versions offered for the AT-Alert question (newest first).
// Values carry the platform prefix so "iOS 17" and "Android 17" differ.
const OS_VERSIONS = {
  ios: [['ios27', 'iOS 27'], ['ios26', 'iOS 26'], ['ios18', 'iOS 18'], ['ios17', 'iOS 17'], ['ios16', 'iOS 16'],
    ['ios15', 'iOS 15'], ['ios_old', 'iOS älter'], ['ios_unknown', 'weiß nicht']],
  android: [['android17', 'Android 17'], ['android16', 'Android 16'], ['android15', 'Android 15'], ['android14', 'Android 14'],
    ['android13', 'Android 13'], ['android12', 'Android 12'], ['android11', 'Android 11'], ['android10', 'Android 10'],
    ['android_old', 'Android älter'], ['android_unknown', 'weiß nicht']],
};

export const TEMPLATES = [
  {
    key: 'calls',
    label: 'Bestätigungsverkehr',
    hint: 'Rufzeichen + QTH, zum Beispiel nach Rundspruch',
    fields: [
      { key: 'qth', label: 'QTH / Standort', type: 'location', size: 24, adif: 'QTH', example: 'Wien 1220, Wagramer Str.' },
    ],
  },
  {
    key: 'rst',
    label: 'Rufzeichen + RST',
    hint: 'Rapport, optional Name und QTH',
    fields: [
      // (stored and exported in this order; the form asks name first, then
      // the report we give, which is the one usually taken: formOrder)
      { key: 'rst_rcvd', label: 'RST erhalten', placeholder: 'erh', type: 'rst', adif: 'RST_RCVD', short: 'erh.', example: '59',
        hint: 'wie die Station uns hört' },
      { key: 'rst_sent', label: 'RST gegeben', placeholder: 'geg', type: 'rst', adif: 'RST_SENT', short: 'geg.', example: '57',
        hint: 'wie wir die Station hören' },
      { key: 'name', label: 'Name', type: 'text', size: 18, adif: 'NAME', short: '', example: 'Karl' },
      { key: 'qth', label: 'QTH / Standort', type: 'location', size: 22, adif: 'QTH', example: 'Mödling' },
    ],
    formOrder: ['name', 'rst_sent', 'rst_rcvd', 'qth'],
  },
  {
    key: 'zivilschutz',
    label: 'Zivilschutz-Probealarm',
    hint: 'Standort/PLZ (Wien offline aufgelöst), Sirene, AT-Alert',
    fields: [
      { key: 'address', label: 'Standort (Adresse, Ort, PLZ, Locator)', caption: 'Standort', type: 'location', size: 28, plzKey: 'plz', example: 'Favoritenstraße 10' },
      { key: 'plz', label: 'PLZ', type: 'text', size: 5, inputmode: 'numeric', example: '1040' },
      // Audibility of the warning siren, one school grade (1-5) per situation.
      { key: 'siren_closed', label: 'Sirene innen, Fenster zu', type: 'radio', options: GRADES, grade: true, hint: GRADE_HINT, group: 'Sirene', short: 'zu', example: '2' },
      { key: 'siren_open', label: 'Sirene innen, Fenster offen', type: 'radio', options: GRADES, grade: true, hint: GRADE_HINT, group: 'Sirene', short: 'offen', example: '1' },
      { key: 'siren_outside', label: 'Sirene im Freien', type: 'radio', options: GRADES, grade: true, hint: GRADE_HINT, group: 'Sirene', short: 'außen', example: '1' },
      {
        key: 'atalert', label: 'AT-Alert', type: 'radio', short: 'AT-Alert', example: 'nein',
        // [value, label in the exports, label on screen]: short on screen
        // ("✓ ok", "✕ fehlt": the alert should have come); the exports keep
        // "erhalten" / "nicht erhalten"
        options: [['ja', 'erhalten', 'ok'], ['nein', 'nicht erhalten', 'fehlt']],
      },
      {
        key: 'platform', label: 'Handy', type: 'radio', showIf: ['atalert', 'nein'], short: '', example: 'android',
        options: [['android', 'Android'], ['ios', 'iOS'], ['andere', 'andere']],
      },
      {
        // Major OS version; the options depend on the chosen platform.
        key: 'os_version', label: 'Version', type: 'radio', showIf: ['platform', ['ios', 'android']], short: '', example: 'android15',
        optionsBy: ['platform', OS_VERSIONS],
      },
    ],
  },
];

export function hasLocationField(tpl) {
  return tpl.fields.some(f => f.type === 'location');
}

// Sample line values for the template preview ("+ Neues Log").
export function exampleValues(tpl) {
  return Object.fromEntries(tpl.fields.filter(f => f.example !== undefined).map(f => [f.key, f.example]));
}

export function templateFor(key) {
  return TEMPLATES.find(t => t.key === key) || TEMPLATES[0];
}

// Pass the template to make visibility transitive: a field depending on a
// hidden field is hidden too (os_version -> platform -> atalert).
export function fieldVisible(field, values, tpl) {
  if (!field.showIf) return true;
  const [k, v] = field.showIf;
  const ok = Array.isArray(v) ? v.includes(values?.[k]) : values?.[k] === v;
  if (!ok || !tpl) return ok;
  const parent = tpl.fields.find(f => f.key === k);
  return parent ? fieldVisible(parent, values, tpl) : ok;
}

// All options of a radio field, across groups for `optionsBy` fields.
export function fieldOptions(field) {
  return field.optionsBy ? Object.values(field.optionsBy[1]).flat() : field.options || [];
}

// The options to offer given the current values (`optionsBy` fields).
export function currentOptions(field, values) {
  if (!field.optionsBy) return field.options || [];
  const [k, groups] = field.optionsBy;
  return groups[values?.[k]] || [];
}

// Human-readable value of a field ("innen, Fenster zu" instead of "innen_zu").
// screen: the label on screen (an option's third entry), not the one the
// exports write.
export function fieldDisplay(field, value, { screen = false } = {}) {
  if (value === undefined || value === null || value === '') return '';
  if (field.type === 'radio') {
    const opt = fieldOptions(field).find(o => o[0] === value);
    return opt ? (screen && opt[2]) || opt[1] : String(value);
  }
  return String(value);
}

// Compact one-line summary of a line's values for the map cards, e.g.
// "Sirene zu 2 offen 1 außen 1 · AT-Alert fehlt · Android 14".
// Only fields with a `short` label; a value that the next one repeats
// ("Android", then "Android 14") is dropped.
export function shortSummary(tpl, values) {
  const parts = [];
  let group = null;
  for (const f of entryFields(tpl)) {
    if (f.short === undefined || !fieldVisible(f, values, tpl)) continue;
    const v = fieldDisplay(f, values?.[f.key], { screen: true });
    if (!v) continue;
    const text = f.short ? `${f.short} ${v}` : v;
    if (f.group && group === f.group) {
      parts[parts.length - 1] += ` ${text}`;
      continue;
    }
    group = f.group || null;
    parts.push(f.group ? `${f.group} ${text}` : text);
  }
  return parts.filter((p, i) => !(parts[i + 1] || '').startsWith(p)).join(' · ');
}

// The log's columns (display only; the form and the exports keep one field
// each). Fields that belong together share a cell, so the header is one
// line and a check-in takes few lines:
//   call     shown under the callsign (the name)
//   rst      "55 / 59" (received / sent)
//   location the place: text, then PLZ · locator · where it came from
//   grades   school grades as small chips (the siren test)
//   chain    a value and the ones that depend on it ("fehlt ·
//            Android 15"; a value the next one repeats is left out)
// Any other field is its own column. -> [{ key, head, title, kind, fields }]
const LOG_COLUMNS = {
  name: { head: 'Name', title: 'Name, wie genannt. Darunter grau der Name laut Rufzeichenliste, wo er anders ist' },
  rst: { head: 'RST', title: 'RST gegeben (wie wir die Station hören) / erhalten (wie sie uns hört)' },
  location: { head: 'Standort', title: 'Standort, wie gehört. Darunter PLZ, Locator und woher der Standort stammt' },
  grades: { head: 'Sirene', title: `Sirene: innen Fenster zu · innen Fenster offen · im Freien (${GRADE_HINT})` },
};
// The fields in the order the entry form and the log show them.
export function entryFields(tpl) {
  if (!tpl.formOrder) return tpl.fields;
  const rank = k => {
    const i = tpl.formOrder.indexOf(k);
    return i < 0 ? tpl.formOrder.length : i;
  };
  return [...tpl.fields].sort((a, b) => rank(a.key) - rank(b.key));
}

export function logColumns(tpl) {
  const cols = [];
  const byKey = new Map();
  const add = (key, kind, f, extra = {}) => {
    if (!byKey.has(key)) {
      const c = { key, kind, fields: [], ...LOG_COLUMNS[kind], ...extra };
      byKey.set(key, c);
      cols.push(c);
    }
    byKey.get(key).fields.push(f);
  };
  for (const f of entryFields(tpl)) {
    if (f.key === 'name') add('name', 'name', f);
    else if (f.type === 'rst') add('rst', 'rst', f);
    else if (f.type === 'location') add(f.key, 'location', f);
    else if (tpl.fields.some(l => l.plzKey === f.key)) continue; // in the location cell
    else if (f.grade) add(`grades-${f.group}`, 'grades', f, { head: f.group || LOG_COLUMNS.grades.head });
    else if (f.showIf && byKey.has(`chain-${f.showIf[0]}`)) {
      // depends on a field already in a chain: same cell
      const c = byKey.get(`chain-${f.showIf[0]}`);
      c.fields.push(f);
      byKey.set(`chain-${f.key}`, c);
    } else add(`chain-${f.key}`, 'chain', f, { head: f.label, title: f.label });
  }
  return cols;
}

// The visible values of a chain column, without one the next repeats
// ("Android", "Android 15" -> "Android 15").
export function chainValues(col, values, tpl) {
  const vs = col.fields.filter(f => fieldVisible(f, values, tpl)).map(f => fieldDisplay(f, values?.[f.key], { screen: true })).filter(Boolean);
  return vs.filter((v, i) => !(vs[i + 1] || '').startsWith(v));
}

// The name a station gave (the template's `name` field), if any.
export function nameField(tpl) {
  return tpl.fields.find(f => f.key === 'name') || null;
}
