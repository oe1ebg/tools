// An operator comment on the net from an entry form (issue #351): the
// check-in box (roster.js) and the add line of Net Control (control.js).
// "!" as the first character of the callsign, or the switch "Check-in |
// Kommentar", makes the form a comment form (the shared commententry.js);
// input of the other kind is never hidden, the switch is refused with the
// reason. The text is saved as an operator comment of the current round (a
// note with no station, model.js isCommentNote) and is a draft until then.

import { newId } from '../../shared/js/time.js';
import { commentEntry } from '../../shared/js/commententry.js';
import { t } from './i18n.js';
import { setText } from './keyed.js';
import { createNote } from './ops.js';
import { commentKey } from './notes.js';

// opts: name ('checkin' | 'control': the draft key), form, call (the
// callsign field), text (the comment field), refuse (the line for a
// refusal), hasOtherInput() (check-in input besides the callsign).
// Returns { on(), save(), render() }: the submit handler calls save() while
// on(); render() brings back a comment draft of the session once.
export function initCommentForm(app, { name, form, call, text, refuse, hasOtherInput }) {
  const key = commentKey(name);
  const entry = commentEntry({
    form,
    buttons: [...form.querySelectorAll('button[data-mode]')],
    starts: [call],
    text,
    // getters: a change of language applies to the next refusal
    texts: {
      get refuseComment() { return t('comment.refuseComment'); },
      get refuseCheckin() { return t('comment.refuseCheckin'); },
      keepKind: '',
    },
    hasOtherInput,
    isEditing: () => false,
    refuse: msg => setText(refuse, msg),
    onSwitch: () => app.drafts.typed(key, text),
  });
  text.addEventListener('input', () => app.drafts.typed(key, text));

  async function save() {
    const value = text.value.trim();
    if (!value) {
      // an empty comment is not saved
      setText(refuse, t('comment.empty'));
      text.focus();
      return;
    }
    const id = newId();
    // back to the check-in at once: the next station is the frequent task
    entry.set(false);
    setText(refuse, '');
    call.focus();
    const note = await app.drafts.commit(key, k => app.act(store => createNote(store, app.ctx(), { participantId: null, text: value, id, draftKey: k })));
    if (!note) {
      // not saved: the comment comes back (unless a check-in was typed meanwhile)
      if (!entry.on() && !call.value.trim() && !hasOtherInput()) {
        entry.set(true);
        text.value = value;
        app.drafts.typed(key, text);
      }
      return;
    }
    app.announce(t('comment.saved'));
  }

  // A comment draft of the session (after a reload or a switch of
  // session): the form opens as a comment with its text, once, when the
  // session's drafts are loaded.
  let shown = null;
  function render() {
    const sid = app.sessionId();
    if (sid === shown || app.drafts.session() !== sid) return;
    shown = sid;
    const d = sid && app.drafts.get(key);
    if (entry.on() !== !!(d && d.text)) entry.set(!!(d && d.text));
    if (d && d.text) text.value = d.text;
  }

  return { on: entry.on, save, render };
}
