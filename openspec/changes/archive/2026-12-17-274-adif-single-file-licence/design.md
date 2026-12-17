## Context

The editor has no footer, where the other tools show the licence texts of their single files. Its build had its own step for the third-party code, without the licence texts.

## Decisions

### The licence text of the single file is at the end of the help

`adif-editor.html` is a copy of Bootstrap, so it must have the licence text (#274). The help is a dialog, so the text takes no space from the table, and it scrolls also in a low frame. Alternatives: the panel "Über ADIF-Konformität und Prüfung" / "About ADIF compliance & validation". Rejected: it hides while the operator scrolls the table, and an open text takes height from the table. A new footer. Rejected: it always takes height from the table.

### The code and its licence text are one build step

One function in `scripts/single_file.py` puts the third-party code and its licence text into a page. It stops the build when the place for the text is missing. Alternative: the build of the editor also calls the function for the licence texts. Rejected: the two steps stay separate, and the next build can forget one again.

## Consequences

- A new single file needs a place for the licence texts, or its build stops.
- The shared style sheet changes, so installed tools offer one update.
