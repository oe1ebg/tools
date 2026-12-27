// Operator comments in an entry form (issue #350): "!" at the start of a
// field (the callsign) turns the line into a comment. The pure part (kind,
// categories, commentStart) is imported by the tools' models and the node
// tests; commentEntry() is the UI controller of the form (UI module: it
// touches the DOM only when called). It holds no user-facing text: the tool
// passes in every text, and shows a refusal where it wants (callbacks).

import { el, fill, radioDigitKey } from './dom.js';

// Entry kinds. A line without `kind` is a check-in (all data from before
// operator comments existed, and every JSON backup of it); `kind:
// 'comment'` is an operator comment / log marker: no callsign, no seq, no
// check-in number, not counted in statistics, the map, KML or ADIF.
// The values are stored data: never change them.
export const COMMENT_KIND = 'comment';
export const CAT_FREQ = 'Frequenzwechsel';
export const CAT_HANDOVER = 'Schichtwechsel / Übergabe';
export const COMMENT_CATEGORIES = [CAT_FREQ, CAT_HANDOVER, 'Unterbrechung', 'Technik', 'Sonstiges'];

export function isComment(e) {
  return e?.kind === COMMENT_KIND;
}

// The comment text when `value` starts with "!" (everything after it, as
// typed), else null.
export function commentStart(value) {
  return typeof value === 'string' && value.startsWith('!') ? value.slice(1) : null;
}

// The comment mode of an entry form. The check-in fields and the comment
// fields are shown and hidden by CSS from the class `comment-mode` on
// `form`. Typed input of the other kind is never thrown away: a switch with
// such input is refused (save or discard it first), and a saved line being
// edited keeps its kind.
//
// opts:
//   form        gets the class `comment-mode`
//   buttons     the switch buttons, `data-mode="checkin"` / `"comment"`
//               (aria-pressed is set on them)
//   starts      inputs where "!" as the first character switches to a comment
//   text        the comment text input; Backspace in it while empty goes back
//   categories  optional { box, name, labels }: radio chips (digits 1–n,
//               Backspace/Delete clears, a click on the chosen one clears);
//               labels default to COMMENT_CATEGORIES
//   texts       { refuseComment, refuseCheckin, keepKind }: refusal texts
//   hasOtherInput()  true when there is check-in input outside `starts`
//   isTyped(input)   optional: a start field holds typed input (default:
//               not blank; a tool whose form prefills a start field passes
//               one that does not count its default)
//   isEditing()      true while a saved line is edited
//   refuse(message, input)  show a refusal: `input` is the start field for
//               "!", null for a switch button; '' clears a refusal (on every
//               change of mode by the user)
//   onSet(on), onSwitch(), onCategory()  optional hooks: after every set(),
//               after a switch by the user, after a category change
export function commentEntry(opts) {
  const { form, buttons, starts, text, categories, texts, hasOtherInput, isEditing, refuse } = opts;
  const onSet = opts.onSet || (() => {});
  const onSwitch = opts.onSwitch || (() => {});
  const onCategory = opts.onCategory || (() => {});
  const isTyped = opts.isTyped || (s => !!s.value.trim());
  let mode = false;
  const radios = categories ? buildChips(categories, onCategory) : [];

  const category = () => radios.find(r => r.checked)?.value || '';
  function setCategory(v) {
    for (const r of radios) {
      r.checked = r.value === v;
      r.dataset.was = r.checked ? '1' : '';
    }
  }
  function set(on) {
    mode = on;
    form.classList.toggle('comment-mode', on);
    for (const b of buttons) b.setAttribute('aria-pressed', String((b.dataset.mode === 'comment') === on));
    if (!on) {
      text.value = '';
      setCategory('');
    }
    onSet(on);
  }
  // First field of the form: the start field, or the comment text.
  function focusStart() {
    const input = mode ? text : starts[0];
    input.focus();
    if (mode) input.setSelectionRange(input.value.length, input.value.length);
  }
  // A change of mode by the user (button, "!", Backspace): a refusal shown
  // before is out of date (issue #356), the tool saves the draft, the focus
  // goes to the first field.
  function changeTo(on) {
    refuse('', null);
    set(on);
    onSwitch();
    focusStart();
  }
  function switchTo(comment) {
    if (comment === mode) return;
    const warn = isEditing() ? texts.keepKind
      : comment ? (starts.some(isTyped) || hasOtherInput() ? texts.refuseComment : '')
        : (text.value.trim() || category() ? texts.refuseCheckin : '');
    if (warn) {
      refuse(warn, null);
      return;
    }
    changeTo(comment);
  }
  function onStartInput(input) {
    const rest = commentStart(input.value);
    if (rest === null || isEditing() || mode) return;
    if (hasOtherInput() || starts.some(s => s !== input && isTyped(s))) {
      input.value = rest;
      refuse(texts.refuseComment, input);
      return;
    }
    input.value = '';
    text.value = rest.replace(/^\s+/, '');
    changeTo(true);
  }

  for (const b of buttons) b.addEventListener('click', () => switchTo(b.dataset.mode === 'comment'));
  for (const s of starts) s.addEventListener('input', () => onStartInput(s));
  text.addEventListener('keydown', ev => {
    if (ev.key === 'Backspace' && !text.value && !isEditing() && !category()) {
      ev.preventDefault();
      changeTo(false);
    }
  });

  return { on: () => mode, set, back: () => changeTo(false), focusStart, category, setCategory };
}

function buildChips({ box, name, labels = COMMENT_CATEGORIES }, after) {
  fill(box, COMMENT_CATEGORIES.flatMap((c, i) => {
    const r = el('input', { type: 'radio', class: 'btn-check', id: `${name}-${i}`, name, value: c });
    r.addEventListener('click', () => {
      if (r.dataset.was === '1') { r.checked = false; r.dataset.was = ''; }
      else box.querySelectorAll('input').forEach(o => { o.dataset.was = o === r ? '1' : ''; });
      after();
    });
    r.addEventListener('keydown', ev => radioDigitKey(ev, [...box.querySelectorAll('input')], after));
    return [r, el('label', { class: 'btn', for: r.id, 'data-value': c }, `${i + 1} ${labels[i]}`)];
  }));
  return [...box.querySelectorAll('input')];
}
