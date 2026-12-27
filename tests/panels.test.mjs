// tools/shared/js/panels.js, closeOnEscape(): Esc in an open panel closes it
// and gives the focus back to its button (spec accessible-ui, "The look of a
// button that opens a panel"). Fakes for the panel, its button and Bootstrap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { closeOnEscape } from '../tools/shared/js/panels.js';

function setup({ expanded = 'true', shown = true, close } = {}) {
  const calls = [];
  globalThis.bootstrap = { Collapse: { getOrCreateInstance: () => ({ hide: () => calls.push('hide'), show: () => calls.push('show') }) } };
  const panel = new EventTarget();
  panel.classList = { contains: () => false };
  const button = {
    getAttribute: name => (name === 'aria-expanded' ? expanded : null),
    getClientRects: () => (shown ? [{}] : []),
    focus: () => calls.push('focus'),
  };
  closeOnEscape(panel, button, close?.(calls));
  const press = (key, init = {}) => {
    const ev = new Event('keydown', { cancelable: true, bubbles: true });
    Object.assign(ev, { key, isComposing: false, keyCode: 0, ...init });
    let stopped = false;
    ev.stopPropagation = () => { stopped = true; };
    if (init.prevented) ev.preventDefault();
    panel.dispatchEvent(ev);
    return { ev, stopped };
  };
  return { calls, press };
}

test('Esc in an open panel closes it (Bootstrap collapse), then focuses its button', () => {
  const { calls, press } = setup();
  const { ev, stopped } = press('Escape');
  assert.deepEqual(calls, ['hide', 'focus']);
  assert.equal(ev.defaultPrevented, true);
  assert.equal(stopped, true);
});

test('a panel with its own way to close: that one, not the collapse', () => {
  const { calls, press } = setup({ close: calls => () => calls.push('own close') });
  press('Escape');
  assert.deepEqual(calls, ['own close', 'focus']);
});

test('nothing happens: a closed panel, a handled Esc, a composition, a hidden button, another key', () => {
  for (const [why, opts, key, init] of [
    ['closed', { expanded: 'false' }, 'Escape', {}],
    ['handled by a field first', {}, 'Escape', { prevented: true }],
    ['composing', {}, 'Escape', { isComposing: true }],
    ['composing (Safari)', {}, 'Escape', { keyCode: 229 }],
    ['the button is not shown (wide window)', { shown: false }, 'Escape', {}],
    ['another key', {}, 'Enter', {}],
  ]) {
    const { calls, press } = setup(opts);
    const { stopped } = press(key, init);
    assert.deepEqual(calls, [], why);
    assert.equal(stopped, false, why);
  }
});
