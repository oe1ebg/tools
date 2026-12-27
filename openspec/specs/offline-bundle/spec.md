# offline-bundle Specification

## Purpose

The tools come as a bundle of static files that works on each web server, also without internet. Confirm, Notfunk and Netlog must work in the field without a network, and the page must say truly if they are ready for that. An update must never replace a working tool by a broken one, and must never lose input.

Scope: all tools. The offline copy is only for Confirm, Notfunk and Netlog. What is stored is in [local-storage-recovery](../local-storage-recovery/spec.md), the requests to other servers in [network-policy](../network-policy/spec.md). How to build and install the bundle is in the root `README.md`. The code and the rules for modules are in `tools/shared/README.md`, "Rules". The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Relative addresses only

A page SHALL load each script, style, picture and data file of the bundle from a relative URL inside the bundle. Links between the pages SHALL be relative too. No page SHALL need a host name or the path `/tools/`.

Tests: `tests/e2e/deploy.spec.mjs` ("runs from the server"); `tests/confirm-offline.test.mjs`, `tests/notfunk-offline.test.mjs`, `tests/netlog-offline.test.mjs` ("no external URLs …"). Another path than `/tools/`: no test.

#### Scenario: Another server

- **WHEN** somebody puts the bundle into the directory `/funk/werkzeuge/` of another server
- **THEN** each page loads all its files from there, and "← Alle Tools" opens the overview of this copy

### Requirement: No library from another server

Bootstrap, Leaflet, fonts and icons SHALL come from the bundle or the device. No page SHALL load a library, an icon set or a web font from another server, except the HTML slides (see [network-policy](../network-policy/spec.md)). The copy of Bootstrap SHALL be the pinned version with its licence file.

Tests: `tests/bootstrap.test.mjs` ("pages load Bootstrap only from …", "the vendored CSS fetches nothing", "no tool source names …", "the vendored Bootstrap is the pinned 5.3.9 build").

#### Scenario: Server without internet

- **WHEN** the bundle is on a server in a network without internet
- **THEN** all tools look and work the same, except the functions that need an online service (SOTA Alerts and the Wavelog import)

### Requirement: Three tools work offline after the first visit

After the chip says "offline bereit ✓" (Netlog in English: "offline ready ✓"), Confirm, Notfunk and Netlog SHALL open, reload and store entries without a network. The ADIF editor works offline only as a single file. SOTA Alerts and the Wavelog import need a network.

Tests: `tests/e2e/offline-update.spec.mjs` ("a reload and an entry saves"); `tests/e2e/netlog.spec.mjs` ("offline after the install: reload, notes, search, My Turn, net control, backup"). In Chromium only.

#### Scenario: Reload without a network

- **WHEN** the chip says "offline bereit ✓", the network goes away, and the operator reloads the page and saves an entry
- **THEN** the page opens and the entry is stored

#### Scenario: A file that is not in the copy

- **WHEN** a file of the installed version is missing in the offline copy, the page asks for it, and there is no network
- **THEN** the answer is "Offline und nicht im Cache." ("offline and not in the cache") with the status 503

### Requirement: The chip says "ready" only for a complete copy

The chip in the header SHALL say "offline bereit ✓" only if each file of the installed version is in the offline copy. The state SHALL be a text, not only a colour (WCAG 2.2 SC 1.4.1).

Tests: `tests/sw-core.test.mjs` ("a valid manifest installs the cache and reports …", "status chip texts distinguish ready / not ready …", "a tool in another language passes its own texts"); `tests/e2e/offline-update.spec.mjs` ("the explicit development stub is reported as …").

#### Scenario: Texts of the chip

- **WHEN** the tool is in one of these states
- **THEN** the chip has this text (Confirm and Notfunk: German. Netlog: German and English):

| State | German | English |
| --- | --- | --- |
| the copy is in progress | offline: lädt… | offline: loading… |
| the copy is complete | offline bereit ✓ | offline ready ✓ |
| a file is missing, or there is no answer | offline nicht bereit | offline not ready |
| the copy could not be set up | Offline-Einrichtung fehlgeschlagen | offline setup failed |
| the browser or the address permits no offline copy | nicht offline-fähig | not offline-capable |
| single file | Offline-Datei | offline file |
| development without a build | Entwicklungsmodus (nicht offline) | development mode (not offline) |

### Requirement: A damaged release does not replace a working one

If the list of files on the server is missing, damaged or empty, or if a file does not arrive, the version SHALL NOT be installed. The installed version and its offline copy SHALL stay. The page SHALL say "Update fehlgeschlagen" ("update failed"), or "Offline-Einrichtung fehlgeschlagen" ("offline setup failed") on the first visit.

Tests: `tests/sw-core.test.mjs` ("broken manifest …", "a broken worker …"); `tests/e2e/offline-update.spec.mjs` ("a broken manifest …", "a broken new version …").

#### Scenario: Damaged update

- **WHEN** the tool is ready offline and the server has a new version with a damaged list of files
- **THEN** the page says "Update fehlgeschlagen" and the old version works offline as before

### Requirement: When the page looks for an update

With a network, the page SHALL look for a new version at these times:

- when it opens
- when the network comes back
- when the operator returns to it
- each hour

The page SHALL NOT look more than one time in 60 s. If the check fails, the page SHALL say "Update-Prüfung fehlgeschlagen" ("update check failed").

Tests: `tests/e2e/offline-update.spec.mjs` ("a resumed tab offers the update it missed", "a failed update check is shown, not silent"). The hour and the 60 s: no test.

#### Scenario: Tab in the background

- **WHEN** a new version comes out while the tab is in the background, and the operator returns to the tab
- **THEN** the page offers the new version

### Requirement: The operator starts the update

A new version SHALL wait until the operator takes it. The page SHALL offer it in a bar, "Neue Version bereit" ("A new version is ready") with "Jetzt verwenden" ("Use it now") and "Später" ("Later"). "Später" SHALL move the offer into the header. The first install SHALL NOT show an offer.

Tests: `tests/e2e/offline-update.spec.mjs` ("a waiting update is offered in a bar", "the first install offers no update, even with the controller reported early").

#### Scenario: Update during a net

- **WHEN** a new version arrives while the operator writes, and the operator presses "Später"
- **THEN** the page stays as it is and the header has the button "Neue Version verwenden" ("Use the new version")

### Requirement: No update or repair loses input

Before an update reloads the page, the tool SHALL store the input. If it cannot, the page SHALL NOT reload. It SHALL say why, next to "Erneut versuchen" ("Try again") and "Trotzdem aktualisieren" ("Update anyway"). "Trotzdem aktualisieren" SHALL first ask and name what is lost (WCAG 2.2 SC 3.3.4).

Tests: `tests/sw-core.test.mjs` ("save hook …"); `tests/e2e/offline-update.spec.mjs` ("a failed draft …", "an update from …", "is the explicit …", "names what is lost in …").

#### Scenario: The storage is full

- **WHEN** the operator presses "Jetzt verwenden" and the tool cannot store the draft
- **THEN** the page keeps the input and the old version, and says "Die laufende Eingabe konnte nicht gesichert werden." ("the current input could not be saved") with the two buttons

#### Scenario: Update from another tab

- **WHEN** another tab starts the update, and this tab has input that it cannot store
- **THEN** this tab does not reload and shows the same choice

### Requirement: An update that gets no answer

If the new version does not take over in 5 s after the operator starts the update, the page SHALL reload anyway, after it stored the input. (Issue #97.)

Tests: `tests/e2e/offline-update.spec.mjs` ("an update the new worker never takes over reloads anyway and keeps the input").

#### Scenario: The browser keeps the old version active

- **WHEN** the operator presses "Jetzt verwenden" and the browser does not change the version
- **THEN** the page reloads after 5 s and the input is still there

### Requirement: An incomplete copy is repaired

If files of the offline copy are missing and there is a network, the page SHALL get only the missing files. The page SHALL get them only if the server still has the same version. If not, it SHALL write nothing. An offline copy SHALL NOT have files of two versions.

Tests: `tests/sw-core.test.mjs` ("repair fetches only the …", "repair is refused …", "a deployment that …"); `tests/e2e/offline-update.spec.mjs` ("an emptied cache …", "a release change during …").

#### Scenario: The browser deleted the copy

- **WHEN** the browser deleted files of the offline copy and the operator opens the page with a network
- **THEN** the chip goes from "offline nicht bereit" over "Offline-Kopie wird repariert…" ("repairing offline copy…") to "offline bereit ✓"

#### Scenario: The server has another version

- **WHEN** files are missing and the server has a new version, or gets one during the repair
- **THEN** the page writes nothing and says "Neue Version auf dem Server – bitte aktualisieren" ("new version on the server – please update")

### Requirement: Each tool has its own offline copy

An update or a removal of one tool SHALL NOT delete the offline copy or the data of another tool. Two copies of the bundle at the same origin share the offline copies, see the root `README.md`, "GitHub Pages previews".

Tests: `tests/sw-core.test.mjs` ("activation removes only this tool's other caches", "a development worker never deletes caches"); `tests/notfunk-offline.test.mjs` ("the service worker uses its own cache prefix").

#### Scenario: Update of one tool

- **WHEN** Confirm and Notfunk are ready offline and the operator updates Confirm
- **THEN** Notfunk stays ready offline

### Requirement: Each tool is its own app

Confirm, Notfunk and Netlog SHALL be installable as separate apps. The identity of an app SHALL be its start address, so a copy at another address is another app. (Issue #28.)

Tests: `tests/pwa-manifest.test.mjs`; `tests/e2e/pwa-identity.spec.mjs` ("the apps resolve to distinct identities equal to their start URLs").

#### Scenario: Two apps

- **WHEN** the operator installs Confirm and Notfunk from the same server
- **THEN** the device has two apps, and each one opens its own tool

### Requirement: Single files

The bundle SHALL have four single files: `confirm-offline.html`, `notfunk-offline.html`, `netlog-offline.html` and `adif-editor.html`. Each one SHALL have all scripts, styles and data in it, and SHALL work from `file://` without another file and without a network.

Tests: `tests/confirm-offline.test.mjs`, `tests/notfunk-offline.test.mjs` ("offline bundle …"); `tests/netlog-offline.test.mjs` ("netlog-offline.html …"); `tests/e2e/offline.spec.mjs` ("… runs from file://").

#### Scenario: File from a USB stick

- **WHEN** the operator opens `notfunk-offline.html` from a USB stick on a computer without a network
- **THEN** the tool works with its callsigns, repeaters, places and map

### Requirement: The single file comes from the server

The single file SHALL NOT be a part of the offline copy, because it is large. Confirm, Notfunk and Netlog SHALL offer it as a download, and the download SHALL give the complete file, not a page of the offline copy. In the single file itself the page SHALL hide this offer and the link "← Alle Tools" ("← All tools").

Tests: `tests/netlog-offline.test.mjs` ("precache lists every module and file …"); `tests/e2e/offline.spec.mjs` ("downloads whole from the …", "notfunk-offline.html runs …").

#### Scenario: Download from the installed tool

- **WHEN** the tool is ready offline, and the operator presses "Offline-Datei herunterladen" ("Download the offline file") with a network
- **THEN** the complete file arrives

### Requirement: Generated data belongs to the version

The lists and maps of the bundle SHALL be a part of the version that the page names. A change of a list SHALL give a new version, also when no code changed. The commit in the footer SHALL NOT change the version. A release SHALL NOT contain the development mode.

Tests: `tests/netlog-offline.test.mjs` ("precache lists every …", "the hash ignores the commit …"); `tests/confirm-offline.test.mjs` ("commit: shown via …"); `tests/build-site.test.mjs` ("stage refuses a development …").

#### Scenario: New callsign list

- **WHEN** a release has a new callsign list and the same code
- **THEN** the page offers the update, and after it the new list is available offline

### Requirement: The page says when it did not load

If a script of Confirm, Notfunk or Netlog does not load, or if the page did not start after 8 s, a banner SHALL say "Das Werkzeug konnte nicht vollständig geladen werden (Verbindung?). Bitte die Seite neu laden – danach ist es offline verfügbar." Netlog SHALL say the same in the language of the browser ("Netlog could not be loaded completely (connection?). Please reload the page; afterwards it works offline.").

Tests: no test.

#### Scenario: One file is missing

- **WHEN** a script of the page does not arrive
- **THEN** the operator sees the banner, not a page that does not react
