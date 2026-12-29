## Why

AGENTS.md, section "Writing", sets plain-language rules for English and German text. The shared UI modules under `tools/shared/js` and the Wavelog import page had semicolons, Latin abbreviations ("z. B.", "ca."), passive sentences where a real actor exists, and mixed terms ("Werkzeug" and "Tool", "Einträge" and "Datensätze"). Shared text shows in several tools at the same time, so one fix here makes each message consistent in every tool.

Fixes #392. Part of #376.

## What Changes

- Each user-facing string in `tools/shared/js` (without `adif-validate.js` and `adif-spec-data.js`) and on the Wavelog import page that breaks a rule of "Writing" gets new text. The other strings stay.
- The meaning of each string stays. A `tx()` pair or a `data-de` pair changes as a pair.
- Specs that quote a changed string get the new German and English text. No SHALL and no scenario changes in meaning.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `local-storage-recovery`: the quoted texts of the busy-storage error, the "Warte auf die Datenbank" notice and the "database taken over" notice.
- `offline-bundle`: the quoted text "Das Tool konnte die laufende Eingabe nicht sichern."
- `backup-parts`: the quoted texts "Das Tool hat nichts heruntergeladen." and "… Das Tool hat nichts importiert."
- `named-places`: the quoted text about where the places stay.
- `callsign-store`: the quoted text "Die Daten bleiben unverändert." ("Nothing changed.").
- `adif-import`: three quoted parser warnings.
- `wavelog-import`: the quoted texts about extra scopes, the stored QSOs after a cancelled import, and the network error.

## Out of scope

- The ADIF validator messages (`adif-validate.js`): the ADIF editor member of #376 owns them.
- The copies of shared notices in tool code: Netlog's `lang-de.js` and `lang-en.js`, and the copies in Confirm and Notfunk ("es wurde nichts importiert", "wird als Text gespeichert"). The per-tool members of #376 own them.
- English text for strings that are German only today. A new language is a change of behaviour.
- `locmeta.js` labels and texts, and the `DD.MM.YYYY` date in `locOriginText()`: Confirm exports them.
- The mix of "du" and "Sie" in `offline.js`: the item says to report it and not to change it.

## Impact

- Tools: Confirm, Notfunk, Netlog, SOTA Alerts and the ADIF editor where they show shared text, and the Wavelog import page. The four single-file bundles carry the new text after `just build`.
- No stable identifier, storage name, stored value or exported value changes.
