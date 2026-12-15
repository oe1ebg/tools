// ADIF editor: the filter bar (#filter-bar in index.html). Turns the
// controls into a filter state (./filter.js) and back; it knows nothing
// about the table: app.js passes onChange and feeds it the columns, file
// names and the shown/total counts.

import { el, fill } from '../../shared/js/dom.js';
import { emptyFilter, isFilterActive } from './filter.js';
import { isoBindDateField } from '../../shared/js/isodate.js';
import { tx } from '../../shared/js/i18n.js';

const filterOpLabels = () => [
  ['eq', tx('equals', 'ist gleich')], ['starts', tx('starts with', 'beginnt mit')], ['contains', tx('contains', 'enthält')], ['empty', tx('is empty', 'ist leer')], ['notempty', tx('is not empty', 'ist nicht leer')],
];
const FILTER_DEBOUNCE_MS = 150;

export function initFilterUI({ onChange }){
  const $f = id => document.getElementById(id);
  const bar = $f('filter-bar');
  const text = $f('flt-text');
  const textField = $f('flt-text-field');
  const status = $f('flt-status');
  const fileWrap = $f('flt-file-wrap');
  const file = $f('flt-file');
  const from = $f('flt-from');
  const to = $f('flt-to');
  const condBox = $f('flt-conds');
  const count = $f('flt-count');
  const note = $f('flt-note');
  let condSeq = 0;
  let timer = 0;
  let fieldsKey = null, filesKey = null; // what the options were built from

  const fire = () => { clearTimeout(timer); onChange(readState()); };
  const fireLater = () => { clearTimeout(timer); timer = setTimeout(fire, FILTER_DEBOUNCE_MS); };

  function readState(){
    return {
      text: text.value,
      textField: textField.value,
      status: status.value,
      file: fileWrap.hidden ? '' : file.value,
      dateFrom: from.value,
      dateTo: to.value,
      conditions: [...condBox.querySelectorAll('.flt-cond')].map(row => ({
        field: row.querySelector('.flt-cond-field').value.trim().toUpperCase(),
        op: row.querySelector('.flt-cond-op').value,
        value: row.querySelector('.flt-cond-value').value,
      })),
    };
  }

  function condRow(c = { field: '', op: 'eq', value: '' }){
    const n = ++condSeq;
    const value = el('input', { type: 'text', class: 'flt-cond-value form-control form-control-sm', 'aria-label': tx(`condition ${n} value`, `Bedingung ${n}: Wert`),
      placeholder: tx('value…', 'Wert…'), autocomplete: 'off', spellcheck: 'false', oninput: fireLater });
    value.value = c.value || '';
    const op = el('select', { class: 'flt-cond-op form-select form-select-sm w-auto', 'aria-label': tx(`condition ${n} operator`, `Bedingung ${n}: Vergleich`) },
      filterOpLabels().map(([v, label]) => el('option', { value: v }, label)));
    op.value = c.op || 'eq';
    const syncValue = () => { value.hidden = op.value === 'empty' || op.value === 'notempty'; };
    syncValue();
    op.addEventListener('change', () => { syncValue(); fire(); });
    const field = el('input', { type: 'text', class: 'flt-cond-field form-control form-control-sm', list: 'adif-field-list', 'aria-label': tx(`condition ${n} field`, `Bedingung ${n}: Feld`),
      placeholder: tx('field…', 'Feld…'), autocomplete: 'off', spellcheck: 'false', autocapitalize: 'characters', oninput: fireLater });
    field.value = c.field || '';
    const row = el('div', { class: 'flt-cond d-flex flex-wrap align-items-center gap-2 mt-2' }, field, op, value);
    row.append(el('button', { type: 'button', class: 'btn btn-sm btn-outline-secondary', 'aria-label': tx(`remove condition ${n}`, `Bedingung ${n} entfernen`), title: tx('remove condition', 'Bedingung entfernen'),
      onclick: () => { row.remove(); fire(); text.focus(); } }, '×'));
    return row;
  }

  function setState(s){
    s = { ...emptyFilter(), ...(s || {}) };
    clearTimeout(timer);
    text.value = s.text;
    if (s.textField && ![...textField.options].some(o => o.value === s.textField)) textField.append(el('option', { value: s.textField }, s.textField));
    textField.value = s.textField;
    status.value = s.status;
    file.value = s.file;
    from.value = s.dateFrom;
    to.value = s.dateTo;
    checkFrom();
    checkTo();
    fill(condBox, s.conditions.map(c => condRow(c)));
  }

  text.addEventListener('input', fireLater);
  for (const c of [textField, status, file]) c.addEventListener('change', fire);
  // QSO_DATE range: ISO dates typed as text (2026-09-01, 2026-9-1 or
  // 20260901), with the browser's calendar as a picker only
  // (../../shared/js/isodate.js).
  for (const input of [from, to]) input.addEventListener('input', fireLater);
  const checkFrom = isoBindDateField(from, bar.querySelector('button.date-pick[data-for="flt-from"]'));
  const checkTo = isoBindDateField(to, bar.querySelector('button.date-pick[data-for="flt-to"]'));
  for (const input of [from, to]) input.addEventListener('change', fire);
  $f('flt-add-cond').addEventListener('click', () => {
    const row = condRow();
    condBox.append(row);
    row.querySelector('.flt-cond-field').focus();
  });
  $f('flt-clear').addEventListener('click', () => { setState(emptyFilter()); fire(); });

  return {
    getState: readState,
    setState,
    // After a change of language: the built texts again, the filter as it is.
    relabel(){ fieldsKey = null; filesKey = null; setState(readState()); },
    // Show the bar only when there is a log to filter.
    show(on){ bar.hidden = !on; },
    // The present columns for "search in"; a field no longer present is kept
    // while it is selected.
    setFields(columns){
      const key = columns.join('\n');
      if (key === fieldsKey) return; // unchanged: keep the options
      fieldsKey = key;
      const cur = textField.value;
      const names = columns.includes(cur) || !cur ? columns : [cur, ...columns];
      fill(textField, el('option', { value: '' }, tx('all fields', 'alle Felder')), names.map(c => el('option', { value: c }, c)));
      textField.value = cur;
    },
    // The source file filter, only with more than one file.
    setFiles(names){
      const key = names.join('\n');
      if (key === filesKey) return;
      filesKey = key;
      const cur = file.value;
      fill(file, el('option', { value: '' }, tx('all files', 'alle Dateien')), names.map(n => el('option', { value: n }, n)));
      file.value = names.includes(cur) ? cur : '';
      fileWrap.hidden = names.length < 2;
    },
    // "n of N QSOs shown" (a status region: only rewritten when it changes).
    setCount(shown, total){
      const active = isFilterActive(readState());
      const msg = active ? tx(`${shown} of ${total} QSO${total === 1 ? '' : 's'} shown`, `${shown} von ${total} QSO${total === 1 ? '' : 's'} angezeigt`) : '';
      if (count.textContent !== msg) count.textContent = msg;
      note.hidden = !active;
    },
  };
}
