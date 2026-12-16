// Per-line repeater in the entry form. The field has a default: the log
// header's repeater for a new line, the line's own one while a saved line is
// edited (the Betrieb may have changed since). The default stands in the
// field (not just as a placeholder), so the form shows what will be saved;
// for exercises over a linked repeater network, a different one can be chosen
// for each line (search the ÖVSV list, or type any call). An empty field
// means "direkt" (its placeholder says so): the station came in without a
// repeater. After saving, the field returns to the header's repeater (empty
// when the Betrieb runs direct).

import { el, fill, popover } from '../../shared/js/dom.js';
import { loadRepeaterIndex, describeRepeater } from '../../shared/js/repeaterui.js';
import { searchRepeaters, positionFromLocator } from '../../shared/js/repeaters.js';
import { repeaterFields, routeCall, sameRepeater, REPEATER_KEYS } from './model.js';
import { normalizeCall } from '../../shared/js/callbook.js';

// getLine(): the route of the saved line being edited (its snapshot with
// viaRepeater), null for a new line.
export function createLineRepeater({ input, sug, getHeader, getLine, onChange }) {
  let override = null; // the repeater chosen here; null = the default
  let direct = false; // emptied on purpose: no repeater for this line
  let timer = null;

  // the route the field starts from
  function base() {
    return getLine() || getHeader();
  }

  function defaultCall() {
    return routeCall(base());
  }

  // Choosing the default's own repeater is no choice.
  function chosen(ov) {
    return ov && !sameRepeater(ov, base()) ? ov : null;
  }

  // An edited line over a repeater that was never named ("Relais" in the
  // log): its empty field does not mean direct until it is emptied on purpose.
  function unnamed() {
    const line = getLine();
    return !direct && !!line?.viaRepeater && !line.repeaterCall;
  }

  // Orange: another repeater than the Betrieb's.
  function mark() {
    const call = direct ? '' : override ? override.repeaterCall : defaultCall();
    input.classList.toggle('override', !!call && !sameRepeater(override || base(), getHeader()));
    input.placeholder = unnamed() ? 'Relais' : 'direkt';
  }

  function refreshDefault() {
    // not while the field is being typed in
    if (!override && !direct && document.activeElement !== input) input.value = defaultCall();
    mark();
  }

  function apply(ov) {
    override = chosen(ov);
    direct = false;
    input.value = override ? override.repeaterCall : defaultCall();
    sug.replaceChildren();
    pop.hide();
    refreshDefault();
    onChange();
  }

  async function suggest() {
    const q = input.value.trim();
    sug.replaceChildren();
    if (!q) {
      pop.update();
      onChange();
      return;
    }
    const idx = await loadRepeaterIndex();
    if (!idx) return;
    const hits = searchRepeaters(idx, q, { position: positionFromLocator(getHeader().myGrid), limit: 5 });
    // An exact callsign is taken right away (typing "OE3XSA" is enough). A
    // callsign can have repeaters on several bands: if the line or the Betrieb
    // has this one, it is theirs, not the first of the list.
    const call = normalizeCall(q);
    const exact = hits.find(h => h.r.call === call);
    if (exact) {
      const known = [base(), getHeader()].find(route => routeCall(route) === call && route.repeaterFreq);
      override = chosen(known ? Object.fromEntries(REPEATER_KEYS.map(k => [k, known[k] ?? ''])) : repeaterFields(exact.r));
      refreshDefault();
      onChange();
    }
    if (hits.length) {
      fill(sug, el('div', { class: 'ac-head' }, 'Relais für diese Zeile (↓, Enter):'),
        hits.map(({ r, distKm }) => el('button', { type: 'button', class: 'ac-item', onclick: () => { apply(repeaterFields(r)); input.focus(); } },
          el('b', {}, r.call), el('small', {}, describeRepeater(r, distKm).split(' · ').slice(1).join(' · ')))));
    }
    pop.update();
  }

  input.addEventListener('input', () => {
    // at once, not after the delay: a save may come first
    override = null;
    direct = !input.value.trim();
    mark();
    clearTimeout(timer);
    timer = setTimeout(suggest, 120);
  });
  // Esc with the dropdown closed: back to the default (registered before the
  // dropdown's own handler, which closes the dropdown first).
  input.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && input.value && sug.hidden) {
      ev.stopPropagation();
      apply(null);
    }
  });
  const pop = popover(input, sug);

  return {
    refreshDefault,
    // over a repeater at all
    via() {
      return !!input.value.trim() || unnamed();
    },
    // Value for saving: null = the default (the Betrieb's repeater, or the
    // edited line's own); an unknown typed call is kept as call-only override
    // (the line then has no frequency; the ADIF export names it).
    get() {
      const q = normalizeCall(input.value);
      if (override || !q) return override;
      return chosen({ ...Object.fromEntries(REPEATER_KEYS.map(k => [k, ''])), repeaterCall: q });
    },
    // puts a saved form state back: a choice, the default (null), or no
    // repeater (via false)
    set(ov, via = true) {
      clearTimeout(timer);
      override = via && ov ? chosen(ov) : null;
      direct = !via;
      input.value = !via ? '' : override ? override.repeaterCall : defaultCall();
      sug.replaceChildren();
      refreshDefault();
    },
    // the default, after the line to edit changed (getLine)
    reset() {
      this.set(null);
    },
  };
}
