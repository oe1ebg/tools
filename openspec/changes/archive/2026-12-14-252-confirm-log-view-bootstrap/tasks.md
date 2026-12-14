## 1. Confirm

- [x] 1.1 Load `bootstrap.bundle.min.js` in the CONFIRM-VENDOR block
- [x] 1.2 "Exportieren" and "Leerformular" as Bootstrap dropdowns; delete `initMenu`, `closeMenu` and the `.menu*` CSS
- [x] 1.3 "+ Neues Log" as a collapse; one `closeNewEventForm()`; delete `.panel`
- [x] 1.4 Comment rows and row actions with utilities and `.badge.chip`; delete the replaced CSS; mark the phone card block as custom
- [x] 1.5 Test: keyboard of the "Exportieren" menu, CSV options keep it open (`tests/e2e/confirm.spec.mjs`)
- [x] 1.6 Test: "+ Neues Log" focus and `aria-expanded` (`tests/e2e/confirm.spec.mjs`)
- [x] 1.7 Test: the bundle is precached and inlined (`tests/confirm-offline.test.mjs`)
- [x] 1.8 Check: phone cards still pass `tests/e2e/cards.spec.mjs`

## 2. Shared and Notfunk

- [x] 2.1 `locationui.js`: the panel opens and closes through Bootstrap's collapse; "schließen" returns the focus
- [x] 2.2 Notfunk loads the bundle; `#loc-panel` as a collapse
- [x] 2.3 Test: focus return in both tools (`tests/e2e/confirm.spec.mjs`, `tests/e2e/notfunk.spec.mjs`)
- [x] 2.4 Test: the bundle is precached and inlined (`tests/notfunk-offline.test.mjs`)
- [x] 2.5 Dropdown layer and colours in `bootstrap-theme.css`

## 3. Checks

- [x] 3.1 `just test`, `just build`, `just vnu`, header tests
- [x] 3.2 Playwright: confirm, cards, offline, notfunk, header-layout specs
- [x] 3.3 `just spec-validate`, then archive the change
