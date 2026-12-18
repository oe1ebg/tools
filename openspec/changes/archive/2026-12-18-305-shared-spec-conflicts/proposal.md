## Why

The baseline of the shared specs (change `241-baseline-shared`, PR #300, issue #241) listed conflicts between the documents and the code. Four of them are small and settled by `AGENTS.md` or the table of words (issue #305):

- Conflict 10: the Notfunk manual does not warn that an older version of the tool can read one backup part as a complete backup. `AGENTS.md` wants the warning in both manuals; the Confirm manual has it.
- Conflict 21: in the lists of Confirm, Notfunk and Netlog, the suggestion with the focus has only a light tint and no ring (`outline:none`), and with forced colours nothing (SC 2.4.7, 1.4.11).
- Conflict 24: the HTML slides `notfunk-einfuehrung.html` load IBM Plex Sans from `fonts.googleapis.com` when they are opened without the headers of `deploy/` or as a saved file. `AGENTS.md` says "no CDN and no external fonts" (issue #161).
- Conflict 26: "Alle Netlog-Daten löschen…" removes data for good, but "Löschen" is the word for what can be undone. The table of words has "Endgültig löschen" (SC 3.2.4).

Fixes #305. Fixes #161.

## What Changes

- **Visible change:** the Notfunk manual, "Sicherung und Wiederherstellung", has the warning about older versions in the words of the Confirm manual.
- **Visible change:** the suggestion with the focus shows the theme's ring of 2 px in the accent colour, and in forced colours a ring in the selection colour of the system.
- **Visible change:** the HTML slides show a font of the device everywhere and ask no other host. The four Google Fonts links and the two font hosts of the slides' own policy are removed. The link on the manual's start page says so.
- **Visible change:** Netlog in German says "Alle Netlog-Daten endgültig löschen…". English stays "Erase all Netlog data…".
- The Purpose lines of `accessible-ui`, `backup-parts` and `network-policy` no longer name these conflicts as open.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `backup-parts`: new requirement "The manuals warn about older versions".
- `accessible-ui`: "The focus is visible" and "Forced colours" include the suggestions; "The same words for the same actions" gets a test and a scenario for Netlog.
- `network-policy`: "Which pages may ask other servers" has no exception for the slides, and its scenario "The HTML slides" sends no request.
- `netlog-stations`: "Erasing all Netlog data" with the new German label.
- `local-storage-recovery`: "A deletion can be undone" with the new German label.

## Impact

- Tools: Confirm, Notfunk and Netlog through `tools/shared/css/custom.css` (also `confirm-offline.html`, `notfunk-offline.html` and `netlog-offline.html`, which inline it); Netlog (`lang-de.js`); the Notfunk manual; the slides in `docs/static/notfunk-einfuehrung/`.
- No change to stored formats or names.
- The comment in `deploy/nginx.conf.example` about the slides' font is now out of date. `deploy/**` is a protected path, so the owner changes it. The headers themselves need no change.

Out of scope: conflict 1 and the other conflicts of #300 (15 to 20, 25 and others); the confirm questions of the Netlog erase, which already say that it cannot be undone; the words of erasing in Confirm, Notfunk, the list dialog and the Wavelog import; bundling IBM Plex Sans; the PDF and PowerPoint exports.
