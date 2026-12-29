# network-policy Specification

## Purpose

What an operator types stays on the device. Of the tools, only two ask other servers, and the operator knows it, because they are online tools. The security headers of the examples make sure that a mistake in a page cannot send data to another server.

Scope: all pages of the bundle, and the examples in `deploy/`. What another server sends is not in this spec. Each request with its trigger and limit is in [sota-requests](../sota-requests/spec.md) and [wavelog-import](../wavelog-import/spec.md). Files from the own address are in [offline-bundle](../offline-bundle/spec.md). How to use the examples is in the root `README.md`, "Using a release". The reasons for the design are in `design.md` of this capability.

## Requirements

### Requirement: Which pages may ask other servers

Only SOTA Alerts and the Wavelog import SHALL ask another server. See [sota-requests](../sota-requests/spec.md) and [wavelog-import](../wavelog-import/spec.md). The other tools, the overview, the manuals and the HTML slides SHALL NOT send one.

Tests: `tests/deploy-headers.test.mjs` ("the SOTA Alerts …", "the Wavelog …"); `tests/netlog-offline.test.mjs` ("the lookup links …"); `tests/confirm-offline.test.mjs` ("no external URLs …"); `tests/e2e/fixtures.mjs`; `tests/slides-downloads.test.mjs`.

#### Scenario: Work with a log

- **WHEN** the operator uses each function of Confirm, Notfunk, Netlog or the ADIF editor
- **THEN** the browser sends no request to another server

#### Scenario: The HTML slides

- **WHEN** somebody opens the slides `downloads/notfunk-einfuehrung/notfunk-einfuehrung.html` from the site, or a saved copy from `file://` with internet
- **THEN** the browser sends no request to another server, and the slides show a font of the device

#### Scenario: A change needs a new request

- **WHEN** somebody wants to add a request or a host to a tool
- **THEN** the change also changes the spec of the requests of this tool

### Requirement: Requests to the own address

A tool can get its own files from the address where it is, and Confirm, Notfunk and Netlog look there for updates (see [offline-bundle](../offline-bundle/spec.md)). These requests SHALL NOT have data that the operator entered. A single file from `file://` SHALL send no request.

Tests: `tests/e2e/offline.spec.mjs` ("confirm-offline.html runs from file://", "adif-editor.html runs from file://"). That the requests have no entered data: no test.

#### Scenario: The callsign list

- **WHEN** Confirm opens and needs the callsign list
- **THEN** it gets the file from the bundle, and the request has no callsign

### Requirement: No data leaves the device without an action

The entries of the operator SHALL stay in the browser. They SHALL leave it only with an action of the operator:

- a download
- a copy
- a print
- a link that the operator opens
- a function of SOTA Alerts or the Wavelog import that sends a request

Tests: `tests/netlog-offline.test.mjs` ("the lookup links are only link targets, no fetch/XHR anywhere in netlog"); `tests/deploy-headers.test.mjs` ("the SOTA Alerts Map may reach exactly the hosts in its code").

#### Scenario: Lookup of a station

- **WHEN** Netlog shows the link to look up a callsign on another site
- **THEN** Netlog sends nothing until the operator opens the link

### Requirement: Links to other sites

A page can have links to other sites, for example to sources, licences, maps and manuals. Another site SHALL open in a new tab, and SHALL NOT get access to the page of the tool (`rel="noopener"`).

Tests: `tests/tools-html.test.mjs` ("external links say they open a new tab safely"); `tests/confirm-offline.test.mjs` ("the link-only module really only provides links").

#### Scenario: Licence of the map

- **WHEN** the operator presses the link to the licence of the map data
- **THEN** it opens in a new tab, and the log stays open

### Requirement: The examples for servers limit each page

`deploy/nginx.conf.example` and `deploy/htaccess.example` SHALL send the same Content Security Policy for each page. It SHALL permit only what the page needs, and for each page no plugins and no `<base>`.

Tests: `tests/deploy-headers.test.mjs` ("htaccess.example sends the same headers as …", "every policy forbids plugins and <base> …", "the SOTA Alerts Map may reach exactly …", "the Wavelog import page may reach any …"); `tests/e2e/fixtures.mjs` stops a test when the policy blocks something.

#### Scenario: Permitted hosts

- **WHEN** a server uses one of the examples
- **THEN** the policy permits these hosts, each time with the own address:

| Page | Requests | Pictures |
| --- | --- | --- |
| tools, overview, manuals | none | `data:` |
| `sota-alerts/` | `api2.sota.org.uk`, `overpass-api.de`, `styles.maptoolkit.org`, `tiles.maptoolkit.org`, `fonts.maptoolkit.org`, `icons.maptoolkit.org`, `tiles.mapterhorn.com` | `data:`, `*.tile.opentopomap.org`, `tile.openstreetmap.org`, `mapsneu.wien.gv.at` |
| `wavelog-import/` | each `https:` host, `http://localhost`, `http://127.0.0.1` | `data:` |
| the single files, `downloads/notfunk-einfuehrung/` | none | `data:`, `blob:` |

#### Scenario: Worker of the hiking map

- **WHEN** SOTA Alerts shows the hiking map on a server that uses one of the examples
- **THEN** its worker comes from the own address, under `sota-alerts/`, and can load the tiles with paths and labels
- **AND** the policy permits no worker from another address

### Requirement: Inline scripts

The policy SHALL permit an inline script only by its SHA-256 hash, in the pages that have one: Confirm, Notfunk and Netlog. It SHALL permit all inline scripts and styles only for the four single files and for the slides in `downloads/notfunk-einfuehrung/`. A change of an inline script SHALL change the hash in both examples.

Tests: `tests/deploy-headers.test.mjs` ("single-file …", "the inline …", "the built pages …", "the slides …"); `tests/e2e/deploy.spec.mjs` ("inline boot …").

#### Scenario: A foreign script

- **WHEN** a page of Confirm on such a server has an inline script that is not in the bundle
- **THEN** the browser does not run it

#### Scenario: Style attributes

- **WHEN** a page sets a style for one element
- **THEN** the policy permits it, because Safari reports its own lists as blocked without this
- **AND** style sheets only come from the bundle

### Requirement: Pages in a frame

With the examples, no page SHALL be shown in a frame of another page. Only `adif-editor.html` SHALL be permitted in a frame, and only for a page of the same origin.

Tests: `tests/deploy-headers.test.mjs` ("every policy forbids plugins and <base>; framing only same-origin for adif-editor.html"); `tests/e2e/deploy.spec.mjs` ("adif-editor.html can be embedded by a page of the same origin").

#### Scenario: Frame on another site

- **WHEN** another site shows Notfunk in a frame
- **THEN** the browser does not show it

### Requirement: Other headers

The examples SHALL send for each answer, also for an error, `X-Content-Type-Options: nosniff`, `X-Frame-Options` and `Referrer-Policy: strict-origin-when-cross-origin`. Pages, scripts, styles and data SHALL have `Cache-Control: no-cache`, so a new release is never mixed with files of an old one.

Tests: `tests/deploy-headers.test.mjs` ("nginx sets every …", "htaccess.example …"); `tests/e2e/deploy.spec.mjs` ("security headers …", "pages, scripts, styles …").

#### Scenario: New release on the server

- **WHEN** the files on the server change and the operator opens the ADIF editor again
- **THEN** the browser asks the server for each page, script, style and data file and does not use an old one without a question

#### Scenario: Map tiles

- **WHEN** SOTA Alerts asks another server for a map tile
- **THEN** this server gets the origin of the page (`https://tools.example.org`), not its path

### Requirement: WebAssembly only for SOTA Alerts

The policy of `sota-alerts/` in `deploy/nginx.conf.example` and `deploy/htaccess.example` SHALL permit WebAssembly from the own address with `'wasm-unsafe-eval'`, for the path check. No other page SHALL permit it, and no page SHALL permit `'unsafe-eval'`. The server SHALL send `application/wasm` for `.wasm` files.

Tests: `tests/deploy-headers.test.mjs` ("only the SOTA Alerts policy has …"); `tests/e2e/deploy.spec.mjs` ("security headers on pages, assets and errors").

#### Scenario: WebAssembly of the path check

- **WHEN** SOTA Alerts runs the path check on a server that uses one of the examples
- **THEN** the browser compiles the `.wasm` files from the own address, under `sota-alerts/`
- **AND** only the policy of `sota-alerts/` has `'wasm-unsafe-eval'`

#### Scenario: Other pages

- **WHEN** a page of Confirm, Notfunk, Netlog, the ADIF editor or the Wavelog import loads
- **THEN** its policy has neither `'wasm-unsafe-eval'` nor `'unsafe-eval'`
