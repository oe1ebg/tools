## Why

AGENTS.md, section "Writing", sets plain-language rules for English and German text. The UI text of Netlog breaks some of these rules: semicolons, sentences that are too long, "e.g.", "via", "z. B.", passives with a known actor, and terms that differ from the term list. Netlog is used during a live net with divided attention, so its text must be plain and the same in both languages. A later issue writes German manuals that quote these texts.

Fixes #389. Part of #376.

## What Changes

- `tools/netlog/js/lang-en.js` and `lang-de.js`: each value that breaks a rule of "Writing" gets new text. The keys, the placeholders and the plural pairs stay. The words for the same actions (Sichern / Wiederherstellen / Exportieren / Löschen) stay.
- Two German term fixes: "Turn" becomes "Durchgang" and "Funkleitung" becomes "Rundenleitung". "Runden" becomes "Sitzungen" where the English text says "sessions".
- `tools/netlog/index.html`: the English fallback text and attributes are now the same as `lang-en.js`. A new test in `tests/netlog-i18n.test.mjs` keeps them the same.
- The specs that quote a changed text get the new text. No SHALL changes.

## Out of scope

- Text in `tools/shared/js` (status, backup parts, lists), Confirm, Notfunk, SOTA Alerts and the ADIF editor: other members of #376.
- The inline load-failure script in `tools/netlog/index.html`: a change alters its CSP hash in `deploy/`.
- Values that go into exported data or file names (`export.role.*`, `export.file.*`, `stats.file.*`, CSV column titles).
- The form of address: the German table uses "du" and stays so.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `netlog-backup`: the quoted texts of a failed restore and of a started backup download.
- `netlog-export`: the quoted hint of the export card.
- `netlog-keyboard`: the quoted rows for `.` and Esc and the quoted help texts of the editing keys.
- `netlog-notes`: the quoted texts for an empty note and for after-net tasks.
- `netlog-saving`: the quoted banner of a lost write.
- `netlog-stations`: the quoted texts of an unconfirmed callsign, of possible matches and of "erase all".
- `netlog-statistics`: the quoted text of a failed read.

## Impact

- Tool: Netlog. Text only: no stored value, backup format, export or identifier changes.
- Tests: the new fallback test in `tests/netlog-i18n.test.mjs`. No other test quotes a changed text.
- `docs/netlog-anleitung.md` quotes no changed text.
