## Context

Four conflicts of `241-baseline-shared` (10, 21, 24, 26) each have one owner in the project: the Confirm manual for the warning, `custom.css` for the suggestions, the committed slides for their requests, and the table of words in `accessible-ui` for the words.

## Decisions

### The slides use a font of the device

The four Google Fonts links and the font hosts in the slides' own policy are removed. Every font stack of the slides already ends in `Arial, ui-sans-serif, system-ui, sans-serif`, and every served copy shows that font today, because the headers of `deploy/` block the request. Alternative: bundle IBM Plex Sans (four cuts, OFL) into the file as data. Rejected: about 250 to 400 KB more in a committed export, and a licence notice to ship and keep, for a look that only a saved copy with internet had. The PDF stays the format with a fixed look. The slides are an export that is committed as it is; a new export could bring the links back, so `tests/slides-downloads.test.mjs` fails on any remote request in the file.

### The ring of the theme, inside the suggestion

The focused suggestion gets the rule of the theme for `.dropdown-item` (`outline:2px solid var(--accent); outline-offset:-2px`) on `:focus-visible`, and the forced-colours rule of the ADIF editor's `#cell-suggest` (`Highlight`). The negative offset keeps the ring inside the item, so the gap of 1 px between items does not cut it. The tint stays for hover and focus. `--accent` against the tint has at least 3:1 in both themes (light 4.4, dark 3.4).

### The word table is read by the test

The German label takes the term of the table: "Alle Netlog-Daten endgültig löschen…". The English label already starts with "Erase". The Netlog test reads the row "remove for good" from `openspec/specs/accessible-ui/spec.md`, so the words have one place. Likewise, the manual test takes the warning from the Confirm manual and requires it in the Notfunk manual.

## Consequences

- A saved copy of the slides opened with internet no longer shows IBM Plex Sans.
- A change to the table of words or to the warning in the Confirm manual makes the tests ask for the same change in Netlog or in the Notfunk manual.
