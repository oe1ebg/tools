## 1. Shared

- [x] 1.1 `tools/shared/js/prefs.js`: `prefRemove()`, with the same rule for blocked storage; `tools/shared/README.md`

## 2. Netlog

- [x] 2.1 `settings.js`: the names of the settings, `ERASED_PREFS` (all but the Wavelog address) and `eraseSettings()`; the other modules import the names
- [x] 2.2 `ops.js`: `eraseAll()` removes the settings after the records
- [x] 2.3 `keys.js`: `loadEditBindings()` starts from the defaults
- [x] 2.4 `app.js`, `dataui.js`: reset the bindings in this tab and, through the message `erased`, in the other tabs
- [x] 2.5 `lang-de.js`, `lang-en.js`: the first question names what goes and what stays
- [x] 2.6 `tools/netlog/README.md`; `openspec/specs/netlog-stations/design.md`

## 3. Tests

- [x] 3.1 "Settings and the own callsign": `tests/netlog-erase.test.mjs` ("erase all: the own callsign and every other Netlog setting go; …"), failing before the change; `tests/e2e/netlog.spec.mjs` reads localStorage after the erase
- [x] 3.2 "A failed erase": `tests/netlog-erase.test.mjs` ("erase all: when the record erase fails, no setting is removed")
- [x] 3.3 "Another open tab": `tests/netlog-erase.test.mjs` ("keys: loading the bindings again after an erase gives the defaults …"), failing before the change; `tests/e2e/netlog.spec.mjs` ("erase all, in German: …") with a second tab
- [x] 3.4 "The two questions": `tests/e2e/netlog.spec.mjs` in English and in German
- [x] 3.5 One place for the setting names: `tests/netlog-erase.test.mjs` ("settings.js is the one place …")

## 4. Checks

- [x] 4.1 `just test`
- [x] 4.2 `just build`; the Netlog browser specs
- [x] 4.3 `just spec-validate`, then archive the change
