## Context

Issue #376 asks for a text review of all tools against AGENTS.md, "Writing". It is split into members. This member (#392) owns the shared modules under `tools/shared/js` and the Wavelog import page. The other members edit the text of each tool. They use the same phrases, so this document records the wording for them.

## Decisions

### Change only a string that breaks a rule

A label, a button, a heading, a chip text and a column title can stay a fragment. These keep their text unless they have a banned token. This keeps the action words Sichern / Wiederherstellen / Exportieren / Löschen and the accessible names that the tests use.

Short status fragments in the passive stay as they are, for example "Offline-Kopie wird repariert…", "Wien-Daten werden geladen…" and "nicht zugeordnet – wird als Text gespeichert". They are chip and list-head texts, and Notfunk has a copy of the last one in its own code.

### One wording for each recurring phrase

| Before | After |
| --- | --- |
| Es wurde nichts geändert. / Nothing was changed. | Die Daten bleiben unverändert. / Nothing changed. |
| …; es wurde nichts importiert. | … Das Tool hat nichts importiert. |
| Es wurde nichts heruntergeladen. | Das Tool hat nichts heruntergeladen. |
| Die Liste konnte nicht gespeichert werden: … / The list could not be saved: … | Das Tool konnte die Liste nicht speichern: … / The tool could not save the list: … (the same form for "die Änderung" / "the change" and "die laufende Eingabe") |
| …? Das lässt sich nicht rückgängig machen; die Originaldatei bleibt unberührt. / This cannot be undone; the original file is not touched. | …? Das lässt sich nicht rückgängig machen. Die Originaldatei bleibt unberührt. / You cannot undo this. The original file stays as it is. |
| …; Wavelog bleibt unberührt. / …; Wavelog is not touched. | … Wavelog bleibt unberührt. / … Wavelog stays as it is. |
| Diese Offline-Datei hat einen eigenen Speicher; … | Diese Offline-Datei hat einen eigenen Speicher. … |
| … braucht IndexedDB, das dieser Browser nicht bietet. / … needs IndexedDB, which this browser does not offer. | unchanged |
| Wiederherstellen ist möglich. / It can be restored. | unchanged |

### The actor

A sentence about what the software did names the tool ("Das Tool hat …", "The tool …"). On the Wavelog import page the actor is "die Seite" / "the page", as the page already says in its own text. A state stays a state ("12 QSOs sind gespeichert", "12 QSOs are stored").

### Terms

- "Tool", not "Werkzeug", in shared German text. The page headers ("← Alle Tools") and the shared panels ("Gemeinsam für alle Tools") use "Tool".
- "Datensätze", not "Einträge", for the records in the localStorage fallback (`storageui.js`).

### Separators

A list in one line uses " · ", as the other shared lists do, and not a semicolon. This applies to the skipped lines of a place list ("Zeile 6 ohne gültige Breite/Länge · Zeile 7 …") and to the list heads "Rufzeichenlisten (Stand … · ↓, Enter):" and "Relais (ÖVSV, Stand … · ↓, Enter):".

### Form of address

Each string keeps the form of address that it has. No string gets a new "du" or "Sie". `offline.js` mixes them: `keepInput` says "Sichern Sie sie zuerst …" and `oldRemoved` says "… kannst du jetzt löschen." Both show in Confirm and Notfunk. This change reports the mix and does not change it.

## Alternatives

- One shared EN/DE text catalog first, then the text pass. Rejected: it changes the structure of every module and the override contract of Netlog (`setOfflineText`, the `strings` argument of `openStorageWithNotices`), and the item asks for neither.
- Fix only tokens that a search finds. Rejected: the passive sentences and the mixed terms stay, and a later pass touches the same specs and manuals again.

## Consequences

- Netlog shows its own copies of the offline and storage notices, so its text changes only with the Netlog member.
- Confirm and Notfunk have their own copies of some phrases ("es wurde nichts importiert", "zu groß für diesen Browser"). Until their members follow this table, a shared message and a tool message can use different words for the same result.
