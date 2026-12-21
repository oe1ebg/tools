// axe-core for the accessibility checks of the specs and a11y.survey.mjs.
// Test-only, pinned in axe/package-lock.json and installed into the ignored
// axe/node_modules/ (CI, `just e2e-setup`, `just a11y-survey`).
import { existsSync, readFileSync } from 'node:fs';

const file = new URL('./axe/node_modules/axe-core/axe.min.js', import.meta.url);

/** The source of axe-core, or null when it is not installed. */
export const AXE = existsSync(file) ? readFileSync(file, 'utf8') : null;

/** Call first in a test that uses AXE: without it the test fails in CI and skips elsewhere. */
export function requireAxe(test) {
  if (AXE) return;
  const why = 'axe-core is not installed (npm ci --prefix tests/e2e/axe)';
  if (process.env.CI) throw new Error(`${why}: the accessibility checks must run in CI`);
  test.skip(true, why);
}

/** The forced-colours variant runs in the Chromium projects only (owner's decision, issue #271). */
export function chromiumForcedColors(test, forced, browserName) {
  test.skip(forced === 'active' && browserName !== 'chromium',
    'forced colours: Firefox and WebKit on Linux resolve the system colours Highlight/HighlightText to a pair below 4.5:1, and WebKit has no forced-color-adjust');
}
