# Data sources and licences

Every dataset and third-party library the tools use, grouped by
tool: who publishes it, what is taken from it, under which licence, where it
comes from, how often it is refreshed, and the attribution it requires.

**How refreshes work.** The tools are released as a bundle with the data
built in. Each release, and the weekly data rebuild of the current release,
re-fetches the "weekly" datasets. The build caches the "monthly" ones for up to
30 days. Datasets marked *snapshot* are committed to the repository, and the maintainers
update them by hand. Regular builds never contact their source. Datasets marked
*live* are fetched by your browser while you use the tool. A copy of the
bundle on another server has the data of the day it was built
(`manifest.json` in the bundle).

## Bestätigungsverkehr (confirmation log)

The [confirmation log](confirm/index.html) works fully offline: all of the
following data is built into the tool at build time, and the tool itself
never contacts any of these sources. The tool's footer lists the same
sources with the date of the data it contains.

When online, a resolved location can also be opened in Google Maps or
OpenStreetMap. These are plain links that you click. The tool fetches nothing
from either service.

### Austrian callsign list (Rufzeichenliste)

- **Publisher:** Fernmeldebüro (Austrian radio and telecommunications
  authority)
- **Used:** callsign, name and licence location (Standort) of every
  Austrian amateur radio station, about 7,200 OE calls. No street addresses,
  no licence class. Holders who opted out of publication appear as a bare
  callsign.
- **Licence:** official publication under § 150 TKG 2021. The list carries
  no licence statement.
- **Source:** "Rufzeichenliste österreichischer Amateurfunkstellen" (PDF),
  linked from
  [fb.gv.at – Amateurfunkdienst](https://www.fb.gv.at/Funk/amateurfunkdienst.html)
- **Refresh:** weekly build (7-day cache). The authority republishes the
  list roughly monthly.
- **Attribution:** "Rufzeichenliste (Fernmeldebüro), Stand ‹date›"

### ÖVSV repeater database

- **Publisher:** ÖVSV (Österreichischer Versuchssenderverband)
- **Used:** all Austrian voice repeaters (active, planned and inactive, about
  230): callsign, output/input frequency, modes, CTCSS, site name,
  coordinates, locator and altitude.
- **Licence:** no data licence is stated. The database software is
  [Apache-2.0](https://github.com/oevsv/repeater-db/blob/main/LICENSE).
- **Source:** [repeater.oevsv.at](https://repeater.oevsv.at/) (PostgREST API
  `/api/trx` and `/api/site`, code at
  [github.com/oevsv/repeater-db](https://github.com/oevsv/repeater-db))
- **Refresh:** weekly build (7-day cache).
- **Local corrections:** `scripts/data/repeater-overrides.json` patches known wrong values, each with reason and date.
  The list is empty while upstream has no known errors.
- **Attribution:** "ÖVSV Repeater-Datenbank, Stand ‹date›, ‹n› Sprach-Relais,
  ‹k› lokal korrigiert"

### Stadt Wien – Adressen Standorte Wien

- **Publisher:** Stadt Wien – data.wien.gv.at
- **Used:** about 181,000 Vienna addresses (street, house number, PLZ,
  district, coordinates) for the location lookup.
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de)
- **Source:** WFS layer `ogdwien:ADRESSENOGD`, catalogue entry on
  [data.gv.at](https://www.data.gv.at/katalog/dataset/1d5c2411-9719-4c8f-b99d-57a5f4a4ae41)
- **Refresh:** monthly build (30-day cache).
- **Attribution:** "Adressdaten: Stadt Wien – data.wien.gv.at, CC BY 4.0"

### Stadt Wien – Bezirksgrenzen

- **Publisher:** Stadt Wien – data.wien.gv.at
- **Used:** the 23 district boundaries, simplified, for the offline map.
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de)
- **Source:** WFS layer `ogdwien:BEZIRKSGRENZEOGD`, catalogue entry on
  [data.gv.at](https://www.data.gv.at/katalog/dataset/2ee6b8bf-6292-413c-bb8b-bd22dbb2ad4b)
- **Refresh:** monthly build (30-day cache).
- **Attribution:** "Stadt Wien – data.wien.gv.at, Bezirksgrenzen Wien, CC BY 4.0"

### OpenStreetMap: Vienna landmarks and map outlines

- **Publisher:** OpenStreetMap contributors
- **Used:** about 6,500 named landmarks inside Vienna (places, peaks,
  stations, hospitals, parks and so on, one point each) for the location lookup,
  and main roads and larger waters (Donau, Neue Donau, Donaukanal,
  Alte Donau and others) for the offline map.
- **Licence:** [ODbL](https://opendatacommons.org/licenses/odbl/)
- **Source:** [OpenStreetMap](https://www.openstreetmap.org/copyright), queried
  through the Overpass API
- **Refresh:** *snapshot* (committed `location-pois.json` and
  `map-osm.json`, current snapshots from October 2026). The maintainers update it by hand.
- **Attribution:** "© OpenStreetMap-Mitwirkende" (© OpenStreetMap
  contributors), ODbL

### BEV – Österreichisches Adressregister

- **Publisher:** BEV – Bundesamt für Eich- und Vermessungswesen
- **Used:** all ~2.5 million Austrian addresses, aggregated per PLZ and
  political Bezirk into a centre point and the Maidenhead locators the area
  covers (2,232 PLZ, 117 Bezirke). No individual addresses are shipped.
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de)
- **Source:** "Adresse Relationale Tabellen – Stichtagsdaten",
  [BEV Adressregister](https://www.bev.gv.at/Services/Produkte/Adressregister/Oesterreichisches-Adressregister.html)
- **Refresh:** *snapshot* (committed `austria-areas.json`, Stichtag
  01.04.2026). The maintainers update it by hand. The BEV republishes the register twice a
  year.
- **Attribution:** "© Österreichisches Adressregister, Stichtagsdatum ‹date›"

### Statistik Austria – Politische Bezirke

- **Publisher:** Statistik Austria
- **Used:** names and codes of the political Bezirke (`polbezirke.csv`).
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de)
- **Source:** [Statistik Austria – Regionale Gliederungen](https://www.statistik.at/services/tools/regionale-internationale-daten/regionale-daten-und-gliederungen/regionale-gliederungen)
- **Refresh:** *snapshot*, together with the BEV data above.
- **Attribution:** "Bezirke: Statistik Austria, CC BY 4.0"

### Own data

District names, landmarks missing from OpenStreetMap and common shorthand
(for example "Steffl", "Hbf", "DI") are in this repository
(`location-aliases.toml`), and the maintainers keep them up to date.

## Notfunk-Meldebuch

The [Notfunk-Meldebuch](notfunk/index.html) (draft) works fully offline and
uses the same build-time data as the confirmation log above, without the
map: the [Austrian callsign list](#austrian-callsign-list-rufzeichenliste),
the [ÖVSV repeater database](#ovsv-repeater-database), the Vienna
[addresses](#stadt-wien-adressen-standorte-wien) and
[landmarks](#openstreetmap-vienna-landmarks-and-map-outlines) (not the map
outlines), the Austria-wide PLZ and Bezirke from the
[BEV](#bev-osterreichisches-adressregister) and
[Statistik Austria](#statistik-austria-politische-bezirke), and the
[own data](#own-data). It has no datasets of its own and never contacts any
of these sources. Its footer lists the sources with the date of the data it
contains.

## SOTA Alerts Map

The [SOTA Alerts Map](sota-alerts/index.html) is an online tool: alerts, map
tiles and summit searches are loaded live.

### SOTA summit database

- **Publisher:** Summits On The Air (SOTA)
- **Used:** code, name, coordinates, altitude and points of every summit,
  for the "all summits" overlay and to place alerted summits without an API
  call.
- **Licence:** no licence is stated. The data belongs to the SOTA programme.
- **Source:** [storage.sota.org.uk/summitslist.csv](https://storage.sota.org.uk/summitslist.csv)
- **Refresh:** weekly build (7-day cache), matching SOTA's own weekly
  update.
- **Attribution:** "alert & summit data from SOTA (unofficial)"

### SOTA API (alerts, summit lookup and search)

- **Publisher:** Summits On The Air (SOTA)
- **Used:** upcoming activation alerts, details of single summits, and
  summit search by name or code.
- **Licence:** subject to SOTA's API terms of use (no commercial use, and
  SOTA asks developers to coordinate with the SOTA Management Team).
- **Source:** `api2.sota.org.uk` (`/api/alerts`, `/api/summits/…`)
- **Refresh:** *live*.
- **Attribution:** "alert & summit data from SOTA (unofficial)"

### Map tiles

You choose one of three base layers. The browser loads the tiles *live*.

| Layer | Publisher | Licence | Attribution |
|---|---|---|---|
| Outdoor | [OpenTopoMap](https://opentopomap.org/copyright) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) (map), data © OpenStreetMap contributors, SRTM | "Map: © OpenTopoMap (CC-BY-SA)" |
| Streets | [OpenStreetMap](https://www.openstreetmap.org/copyright) | data [ODbL](https://opendatacommons.org/licenses/odbl/), tiles under the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/) | "© OpenStreetMap contributors" |
| Austria | [basemap.at](https://basemap.at/) (Austrian provinces and partners) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | "Grundkarte: basemap.at" |

### Path check: terrain and propagation models

The path check opens from the popup of a summit when a reference is set. It
loads terrain *live* and calculates in the browser.

- **Terrain:** [Mapterhorn](https://mapterhorn.com/) tiles
  (`tiles.mapterhorn.com`, Terrarium coding), 15 to 22 tiles for a path, at
  most 80. The data comes from open sources. For Austria these are BEV
  (Bundesamt für Eich- und Vermessungswesen, "Digitales Geländehöhenmodell",
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) and the
  provinces, and elsewhere Copernicus GLO-30 (Copernicus full, free and open
  licence). The list of all sources:
  [mapterhorn.com/attribution](https://mapterhorn.com/attribution).
- **Licence of the service:** Mapterhorn permits use of the tile endpoint. It
  states no rate limit today. The tool loads each tile once in a visit.
- **Attribution:** "Terrain: Mapterhorn, BEV (CC BY 4.0), Copernicus GLO-30"
  with a link to the list.
- **Models:** ITU-R P.1812 through crc-covlib (MIT, Communications Research
  Centre Canada) and the Irregular Terrain Model of NTIA (public domain in the
  USA, with acknowledgement of NTIA), compiled unchanged to WebAssembly.
  ITU-R P.525, P.526 and P.453 are references only. The tool copies no text of
  the recommendations.
- **ITU digital maps:** not bundled. The maps for ΔN and N0 are ITU copyright,
  and no licence for redistribution was found. The tool uses the fixed values
  ΔN 45 and N0 325.
- **Refresh:** *live* for the terrain, on request. The models are in the
  bundle.

### OpenStreetMap SOTA tags (area search)

- **Publisher:** OpenStreetMap contributors
- **Used:** peaks tagged with `communication:amateur_radio:sota` inside the
  visible map area, as a complement to the summit search.
- **Licence:** [ODbL](https://opendatacommons.org/licenses/odbl/)
- **Source:** [Overpass API](https://overpass-api.de/) (`overpass-api.de`)
- **Refresh:** *live*, on request.
- **Attribution:** "© OpenStreetMap contributors"

Summit popups also link to [sotl.as](https://sotl.as/) and
[sotadata.org.uk](https://www.sotadata.org.uk/). These are links only.

## ADIF Editor

The [ADIF Editor](adif/index.html) contains no external datasets. Its field
picker and help texts are derived from the field list of the
[ADIF 3.1.7 specification](https://www.adif.org/317/ADIF_317.htm)
(published by the ADIF Developers Group, freely available).

## Software libraries

- **crc-covlib (ITU-R P.1812) and NTIA ITM** – the two propagation models of
  the path check of the SOTA Alerts Map, compiled to WebAssembly and vendored
  with their licence files (`tools/sota-alerts/vendor/propagation/`).
  crc-covlib: MIT, © 2025 His Majesty the King in Right of Canada,
  [ic-crc/crc-covlib](https://github.com/ic-crc/crc-covlib). ITM: public
  domain in the USA, [NTIA/itm](https://github.com/NTIA/itm).
- **Leaflet 1.9.4** – map library, vendored (one copy, used by the confirmation
  log and the SOTA Alerts Map, with its licence file).
  © 2010–2023 Volodymyr Agafonkin, © 2010–2011 CloudMade.
  [BSD 2-Clause](https://github.com/Leaflet/Leaflet/blob/main/LICENSE),
  [leafletjs.com](https://leafletjs.com/).
- **Bootstrap 5.3.9** – CSS and JavaScript bundle, vendored, used by all
  tools, with its licence file. © 2011–2026 The Bootstrap Authors.
  [MIT](https://github.com/twbs/bootstrap/blob/v5.3.9/LICENSE),
  [getbootstrap.com](https://getbootstrap.com/).
- **Arimo** – font, a subset (Latin Extended letters such as č, Ł, ő) embedded
  in the PDFs of the confirmation log, the Notfunk-Meldebuch and Netlog,
  vendored with its licence file. © 2026 The Arimo Project Authors.
  [SIL Open Font License 1.1](https://openfontlicense.org),
  [github.com/googlefonts/Arimo](https://github.com/googlefonts/Arimo).
