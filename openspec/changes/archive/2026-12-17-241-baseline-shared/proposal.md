## Why

Some rules apply to more than one tool: offline use, storage, backups in parts, accessibility, network access, the callsign lists, the place lists and the CSV files. They were in `AGENTS.md`, in `tools/shared/README.md` and in the README of each tool, between instructions and code layout. No spec had them, so the specs of the tools had to link a README. Issue #241.

## What Changes

- Eight new capabilities say what the tools have in common today. Each requirement was compared with the code and the tests, not only with the documents. **No behaviour changes**, and no file with code or tests changes.
- Root `AGENTS.md`, "Invariants": one line for each rule, with a link to its spec. No rule is lost: `design.md` has a table with each clause of the old text and its new place.
- `tools/shared/README.md`, the README and `AGENTS.md` of the tools, and the root `README.md`: where a rule is now in a spec, there is a link. Instructions, APIs, formats and code layout stay, and so do all headings that code or documents name.
- The decisions with their reasons move to a `design.md` of the capability.
- Four requirements in the specs of Confirm and Notfunk link the new specs in place of a README. Their meaning does not change.
- The Purpose of some specs links the new specs. These are direct edits, because a delta cannot change a Purpose.

Fixes #241. Refs #240.

## Capabilities

### New Capabilities

- `offline-bundle`: relative addresses, no library from another server, the offline copy, its state, update and repair, separate apps, the single files.
- `local-storage-recovery`: what "saved" means, the fallback to localStorage, two tabs, versions of the data, names that never change, deletion, limits.
- `backup-parts`: large backups of Confirm and Notfunk in parts.
- `accessible-ui`: structure, names, keyboard, focus, contrast, narrow screens, touch, header, words, languages, browsers.
- `network-policy`: which page may ask which server, links, the security headers of the examples.
- `callsign-store`: the shared callsign lists (#81).
- `named-places`: the own place lists (#181).
- `csv-export`: cells that a spreadsheet could run as a formula (#12).

### Modified Capabilities

- `confirm-export`, `notfunk-book`: the rule for CSV cells links `csv-export`.
- `confirm-persistence`, `notfunk-backup`: the limits of a set link `backup-parts`.

## Impact

- Tools: Confirm, Notfunk, Netlog, the ADIF editor, SOTA Alerts, Wavelog import. Only documents change.
- Files: `openspec/`, `AGENTS.md`, `README.md`, the README and `AGENTS.md` files under `tools/`.

Out of scope: corrections of the conflicts below; specs for Netlog (#244); new tests, and axe in CI (#271); `deploy/`, `.github/`, `scripts/` and `openspec/config.yaml`. The rules "Bootstrap first", the form of the modules for the bundler, "no HTML from data" and the rebuild after new data are rules for developers. Nobody who uses a tool can observe them, so they stay in `AGENTS.md` and `tools/shared/README.md` and have no requirement.

## Conflicts (not fixed here)

The specs say what the code does. Where the code is probably wrong, the Purpose of the spec names the case as open, and there is no requirement for it; these conflicts have the mark **open**. Each conflict needs its own issue or a decision of the owner. "Passage replaced" means: this change puts the correct text or a link in place of the wrong text, so nothing is left to do there. After each one: "run" (tried with the modules in Node) or "read" (only read in the code).

### callsign-store

1. **Open: a replaced callsign list can have entries of an old file.** Import a list, replace it, press "Rückgängig", and replace it again with a shorter file. The list then also has the last entries of the file that was undone: after files with 2, 5 and 2 entries the dialog says 2, but 5 entries are active. `importCallsignSource()` uses the number of the generation again and deletes only older ones. The place lists do not have this fault. (run)
2. `tools/shared/README.md` said that Confirm and Notfunk "can open the same dialog; they do not yet". Both open it. (read; passage replaced)

### offline-bundle

3. `tools/shared/README.md` said that `build_netlog.py` makes no single file. It makes `netlog-offline.html`. A comment in `scripts/offline_tool.py` says the same, and the README spoke of "both single-file bundles"; there are four. (read; passages in the README replaced)
4. The root `README.md`, "Using a release", says that the headers permit inline scripts "only for the three single-file versions". There are four, and the slides have this rule too. (read)

### local-storage-recovery

5. `AGENTS.md` and the root `README.md` named only names with `oe1ebg-*` as stable. SOTA Alerts uses `sota-alerts-*`, and the tools still read three old keys of the theme. A change of these names would lose settings too. (read; the spec and `AGENTS.md` now name them)
6. The root `README.md`, "Trust, storage and backups", says that without IndexedDB "the tools fall back to localStorage". Only Confirm and Notfunk do. (read)
7. `tools/shared/README.md` says that only `prefs.js` and `storage.js` use `localStorage`. `theme.js` does too, and the test permits it. (read; passage replaced)

### backup-parts

8. The manual of Confirm says that a backup is divided above 50 MB or 200000 lines. The code divides above 40 MiB or 80,000 records. The larger numbers are the limits of a restore of one file. (read)
9. The message for a backup that is too large names 1000000 records. An export stops earlier, above 960,000, because 12 parts with 80,000 records are the maximum. (read)
10. **Open:** the manual of Notfunk has no warning that older versions cannot restore parts safely. `AGENTS.md` wants it in both manuals. This is conflict 36 of `243-baseline-notfunk`. (read)

### csv-export

11. `tools/shared/README.md` named three tools that write CSV and said that each one gives the number of changed cells. Netlog and the place lists write CSV too, and they do not give the number. (read; passage replaced)

### network-policy

12. `AGENTS.md` said that only SOTA Alerts and the Wavelog import make requests while they run. The offline tools also get their own files and look for updates at their own address. The rule is about other servers. (read; the spec says so, `AGENTS.md` keeps its words)
13. `AGENTS.md` said that `'unsafe-inline'` is only for the single files. The slides in `downloads/notfunk-einfuehrung/` have it too, and style attributes are permitted on all pages (`style-src-attr`), because of Safari. (read; the spec and `AGENTS.md` name it)
14. `tools/shared/README.md` named inline scripts in two tools. There are three, also in Netlog. (read; passage replaced)

### accessible-ui

15. **Language.** `AGENTS.md` wants all texts in German and English. Confirm, Notfunk, the dialog of the place lists and the notices about the fallback storage are only in German. Compare conflict 3 of `243-baseline-notfunk`. (read)
16. **"Erase" and "Erase permanently".** The table of words says "Erase" for "Endgültig löschen". The dialog of the callsign lists and the Wavelog import say "Erase permanently" (SC 3.2.4). (read)
17. The Wavelog import has no help in its header. `tools/shared/README.md` says that help is the last control in every tool (SC 3.2.6). (read)
18. `tools/shared/README.md` says that no text is below 12 px. The credits of the map and the names of its grid lines have 10 px. (read)
19. The test "external links say they open a new tab safely" looks only for `rel="noopener"`. No link says in text that it opens a new tab. (read)
20. **Not checked or not reached.** `AGENTS.md`, "UX and accessibility", has more targets than the tools are known to reach. Checks that nobody did are in #124, and the axe tests do not run in CI (#271). Known cases are in the earlier baselines, for example conflicts 4, 5 and 35 of `243-baseline-notfunk` and conflict 11 of `245-baseline-adif`. The spec therefore does not say that the tools conform to WCAG 2.2 AA. (read)
21. **Open: the suggestion with the focus is hard to see.** In the lists of Confirm, Notfunk and Netlog, the focus moves into the list, but `custom.css` gives this suggestion only a light tint and switches off the ring (`.ac-item:focus`, `outline:none`). There is no rule for forced colours, where the tint goes away. `tools/shared/README.md` speaks of "one focus ring", and the suggestions of the ADIF editor have an outline there (SC 2.4.7, 1.4.11). (read)

### Documents

22. The issue names ADIF 3.1.7 and so does `AGENTS.md`; the code uses 3.1.8. This is conflict 7 of `245-baseline-adif`. (read)
23. `tools/shared/README.md` has old paths (`oe1ebg/scripts/`, `oe1ebg/tests/`), and the column "Used by" of its table is not complete: `csv.js` is also used by Netlog and the place lists. (read)

### Found in the review of the pull request

24. **Open: the HTML slides ask Google Fonts.** `notfunk-einfuehrung.html`, staged to `downloads/notfunk-einfuehrung/` and linked from the manual of Notfunk, loads IBM Plex Sans from `fonts.googleapis.com`. `AGENTS.md` says "no CDN and no external fonts" and permits requests only for SOTA Alerts and the Wavelog import. The policy of the examples in `deploy/` blocks the request; without these headers, or as a saved file, the browser sends it. The root `README.md`, "Embedding in a site", says it correctly. This is issue #161. (run in Chromium)
25. **Open: small buttons on a touch screen.** `tools/shared/README.md`, "Readable in a hurry", says that every button is at least 44 px high, except links in a text and the switches and links of the header. Other buttons are smaller too. All have at least the 24 px of SC 2.5.8. (run in Chromium with a touch screen)
    - Status chips that are buttons, 24 px (`button.badge.chip`): the chip for the backup in Notfunk ("Noch keine Sicherung · …") and in Netlog, and the chip for the state in Netlog. An operator presses the chip for the backup to back up the log.
    - "Jetzt verwenden" and "Später" in the update bar, 35 px (`.update-bar button`).
    - "Schließen (Esc)" in the help of SOTA Alerts, 35 px: its `style.css` gives 44 px only to the named panels.
    - In the ADIF editor ".adx exportieren" and ".csv exportieren", 30 px, and "SOTA-CSV exportieren", 34 px: its `style.css` gives 44 px only to "Datei(en) hinzufügen…", ".adi exportieren" and the buttons in dialogs.
    - An @-mention in Netlog, 25 px (`button.mention`).
    - Map controls, with the sizes of Leaflet: "+" and "−" in Confirm, Notfunk and SOTA Alerts, 30 px; in SOTA Alerts also the "×" of a summit card, 24 px, and the pins of the summits, 34 px.
26. **Open: "löschen" for an action that cannot be undone.** The table of words has "Löschen" for what can be undone and "Endgültig löschen" for what cannot. "Alle Netlog-Daten löschen…" removes all data of Netlog for good. It asks two times, and the first question says that it cannot be undone. The English text says "Erase all Netlog data…" (SC 3.2.4). (read)
27. `tools/wavelog-import/README.md` ("Using it", step 4) and the hint on the page of the Wavelog import say that tools that are already open load the lists only after a reload. Confirm, Notfunk and Netlog read them again when the operator returns to the tab (`watchFocus()` in `callsign-service.js`), as `callsign-store` says. (read)

### Requirements without a test

The line `Tests:` of each requirement says what has no test. The largest gaps: the texts of Confirm and Notfunk without IndexedDB; the banner for a page that did not load; the limits of 60 s and one hour for the search for updates; the stable names as one rule; the visible focus, forced colours and touch sizes in all tools; the oldest browsers; parts of a backup of the other tool; that the lists are in no backup.
