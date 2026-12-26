## MODIFIED Requirements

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
- **THEN** its worker comes from the own address, under `sota-alerts/`, and can load the tiles with paths and labels, and the policy permits no worker from another address
