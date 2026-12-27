# Wavelog import

The page brings the QSOs of one [Wavelog](https://www.wavelog.org/) logbook onto this
device, into the shared callsign store ([`callsign-store`](../../openspec/specs/callsign-store/spec.md)), so that Netlog can offer name, QTH, grid and "already worked"
offline. **Online only.** Confirm, Notfunk and Netlog stay offline. Nothing is
written to Wavelog.

What the page does, with every request, its limits, the token, the stored data
and the errors, is in the spec
[`wavelog-import`](../../openspec/specs/wavelog-import/spec.md). Its
[design](../../openspec/specs/wavelog-import/design.md) gives the reasons. When this README disagrees, the spec is
right.

## Using it

1. In Wavelog create an **API v2 token** (user menu → API). The token
   starts with `wl2_`. It needs Wavelog 3.1.0 or later. Wavelog does not
   accept the older v1 API keys.
   Required scopes: **`logbook:read`** (list the logbooks and their station
   locations) and **`qso:read`** (read the QSOs). The page uses no other
   scope. A ready-made token preset works if it includes both. The Wavelog
   docs do not name presets, so nobody verified any particular preset.
   Safest is a token with just the two scopes and an expiry date.
2. Open the page. Enter the address of your instance (https, or http only for
   localhost, with no user name or password) and the token. Select "Load logbooks".
3. Choose a logbook. Select "Import". A cancelled or failed import keeps what it
   stored. Run it again to complete it (the same QSO replaces its record).
4. The import appears as a list of its own in the shared callsign-lists
   dialog (button on this page, or in Netlog under "Backup and data"). Order,
   switching off and erasing work like for any list. The lists apply to all
   tools on this device. Tools that are already open pick them up when you
   reload the page.

The token is not stored and the address is: [`wavelog-import`](../../openspec/specs/wavelog-import/spec.md).

## What is stored

In `oe1ebg-callsigns` (schema version 2 added the `qsos` store, and the tool keeps version 1
data):

- `qsos`: one record per QSO (`wavelog:<instance>:<logbook>:<Wavelog id>`):
  callsign, ISO date and time (UTC), band, mode, name, QTH, grid.
- a summary per callsign as an ordinary source (kind `wavelog`). This is what
  the merged lookup reads.

What a new import replaces, how the summary is made, and backups:
[`wavelog-import`](../../openspec/specs/wavelog-import/spec.md).

## API (Wavelog v2, `js/wavelog.js`)

| Request | Scope |
| --- | --- |
| `GET api/v2/logbook` | `logbook:read` |
| `GET api/v2/token` | — |
| `GET api/v2/qso?station_id=…&page=n&per_page=1000&format=json` | `qso:read` |

When they are sent and their limits:
[`wavelog-import`](../../openspec/specs/wavelog-import/spec.md).
`Authorization: Bearer <token>`. The API sends
`Access-Control-Allow-Origin: *`. The QSO list is newest first. Fields used:
`id`, `call`, `qso_date`, `band`, `mode`, `submode`, `name`, `qth`,
`gridsquare`. The docs do not promise `qth`, so check against your instance.

## Look

Bootstrap 5.3 (cards, fields, buttons, list group) with the shared theme,
and the shared `custom.css` for the field labels and the callsign lists
dialog (`../shared/README.md`, "Theme and CSS"). `style.css` holds the rest.

## Deployment

The page needs `connect-src https:` (the user types the address, so it cannot be
listed). It has its own location in `deploy/nginx.conf.example` and
`deploy/htaccess.example`. `tests/deploy-headers.test.mjs` tests this. The
browser blocks an `http://` instance as mixed content on an https page (except
localhost).

## Tests

`tests/wavelog-import.test.mjs` (client with a stubbed `fetch`, mapping,
summary, store migration), `tests/e2e/wavelog-import.spec.mjs` (the page
against a stubbed instance).
