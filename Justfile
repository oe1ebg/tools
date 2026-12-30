# Recipes for the oe1ebg tools; run `just` to list them.
# No explicit `uv sync` step: `uv run` syncs the venv from uv.lock itself.

port := "8000"

# Prefer docker if both are installed; fall back to podman.
container_tool := `command -v docker >/dev/null 2>&1 && echo docker || command -v podman >/dev/null 2>&1 && echo podman || echo none`

# Commit shown in the offline tools' footer (scripts/offline_tool.py) and in
# site/tools/manifest.json; full SHA, shortened where shown (GitHub's
# /commit/<sha>/checks needs the full one). Locally it's HEAD, or "dev" outside a git
# checkout. An exported GIT_SHA wins.
git_sha := env("GIT_SHA", `git rev-parse HEAD 2>/dev/null || echo dev`)

# The CI run that builds the bundle, shown in the ADIF editor's compliance
# panel (scripts/build_adif.py): from GitHub Actions' own variables, empty
# (= "local build") elsewhere. An exported BUILD_RUN_URL wins.
build_run := env("BUILD_RUN_URL", if env("GITHUB_RUN_ID", "") == "" { "" } else { env("GITHUB_SERVER_URL", "https://github.com") + "/" + env("GITHUB_REPOSITORY", "") + "/actions/runs/" + env("GITHUB_RUN_ID") })

# Release version written into manifest.json and the tarball names, and
# into the tools' build-info.js when it is a version tag (the footer shows
# it); CI sets it from the tag. Defaults to `git describe`.
version := env("TOOLS_VERSION", `git describe --tags --always --dirty 2>/dev/null || echo dev`)

[private]
default:
    @just --list

# --- data (needs internet, except build-areas; results are cached in .cache/)

# Fetch/refresh the SOTA summit database for the SOTA Alerts Map's "all
# summits" overlay. The ~24MB CSV is cached in .cache/sota-summits/ (7-day
# max age) — set SOTA_SUMMITS_FORCE_REFRESH=1 to bypass.
[doc("Fetch/refresh the (cached) SOTA summit database (tools/sota-alerts/data/)")]
fetch-summits:
    uv run python scripts/fetch_summits.py

# Austrian callsign list (Fernmeldebüro PDF -> compact JSON). Cached in
# .cache/callsigns/ (7 days) — CALLSIGNS_FORCE_REFRESH=1 bypasses.
[doc("Fetch/refresh the (cached) Austrian callsign list (tools/shared/data/)")]
fetch-callsigns:
    uv run python scripts/fetch_callsigns.py

# All Austrian voice repeaters from the ÖVSV repeater database. Cached in
# .cache/repeaters/ (7 days) — REPEATERS_FORCE_REFRESH=1 bypasses.
[doc("Fetch/refresh the (cached) ÖVSV repeater list (tools/shared/data/)")]
fetch-repeaters:
    uv run python scripts/fetch_repeaters.py

# Offline Vienna location data: Stadt Wien addresses, GIP place names and
# Wiener Linien stops + the committed snapshots data-src/location-pois.json
# and data-src/location-aliases.toml. Downloads cached in
# .cache/vienna-location/ (30 days) — VIENNA_LOCATION_FORCE_REFRESH=1 bypasses.
# A failed refresh uses the saved copy up to 90 days (scripts/data_cache.py;
# the copy of 2026-10-10 until the end of 2027-02-07 UTC, issue #410).
[doc("Build the (cached) offline Vienna location data (tools/shared/data/)")]
build-location:
    uv run python scripts/build_location_data.py

# Austria-wide PLZ/Bezirk areas from the committed snapshot
# data-src/austria-areas.json. No network.
[doc("Build the offline Austria PLZ/Bezirk data (from the committed snapshot)")]
build-areas:
    uv run python scripts/build_austria_areas.py

# Offline basemap for the confirmation log's map view: Stadt Wien district
# boundaries (cached 30 days, VIENNA_MAP_FORCE_REFRESH=1; a failed refresh
# uses the saved copy up to 90 days, the copy of 2026-10-10 until the end of
# 2027-02-07 UTC, issue #410) + the committed snapshot
# data-src/map-osm.json.
[doc("Build the (cached) offline basemap (tools/shared/data/)")]
build-map:
    uv run python scripts/build_map_data.py

# Every data step.
[doc("Fetch and build all data the tools ship (tools/shared/data/, tools/sota-alerts/data/)")]
data: fetch-summits fetch-callsigns fetch-repeaters build-location build-areas build-map

# --- committed snapshots, refreshed by hand (commit the result)

# Re-query OpenStreetMap (Overpass) for Vienna landmarks and places around
# Vienna (~25 km). Manual on purpose: Overpass is often overloaded.
[doc("Refresh the committed OSM landmark snapshot (data-src/location-pois.json)")]
refresh-pois:
    uv run python scripts/build_location_data.py --refresh-pois

# Re-download the BEV address register (~100 MB ZIP, cached 30 days;
# AUSTRIA_AREAS_FORCE_REFRESH=1 bypasses) and Statistik Austria's Bezirk
# list. pyproj is only needed here, hence --with.
[doc("Refresh the committed Austria PLZ/Bezirk snapshot (data-src/austria-areas.json)")]
refresh-areas:
    uv run --with pyproj python scripts/build_austria_areas.py --refresh

# Re-query OpenStreetMap (Overpass) for Vienna's main roads and waters.
[doc("Refresh the committed OSM basemap snapshot (data-src/map-osm.json)")]
refresh-map:
    uv run python scripts/build_map_data.py --refresh-osm

# Regenerate the ADIF validator's spec data (tools/shared/js/adif-spec-data.js)
# and its official test QSOs (tests/fixtures/adif-spec/) from adif.org.uk.
# Cached in .cache/adif-spec/ (ADIF_SPEC_FORCE_REFRESH=1 bypasses).
[doc("Regenerate the committed ADIF spec data (adif-spec-data.js) and official test QSOs")]
build-adif-spec:
    uv run python scripts/build_adif_spec.py

# Regenerate the PDF writer's embedded font subset (Arimo, for letters
# outside WinAnsi such as č, Ł, ő) and its licence in tools/shared/vendor/arimo/
# from a pinned upstream commit. Rewrites committed files.
# Cached in .cache/pdf-font/ (PDF_FONT_FORCE_REFRESH=1 bypasses).
[doc("Regenerate the committed PDF font subset (tools/shared/vendor/arimo/)")]
build-pdf-font:
    uv run --group pdf-font python scripts/build_pdf_font.py

# --- bundle

# The confirmation log's offline files (precache.js, build-info.js,
# confirm-offline.html). Needs the data: they are inlined and hashed.
[doc("Build the confirmation log's offline bundle + service-worker precache list")]
build-confirm: fetch-callsigns fetch-repeaters build-location build-areas build-map
    GIT_SHA={{git_sha}} TOOLS_VERSION={{version}} uv run python scripts/build_confirm.py

# The Notfunk-Meldebuch's offline files; same data as the confirmation log.
[doc("Build the Notfunk-Meldebuch's offline bundle + service-worker precache list")]
build-notfunk: fetch-callsigns fetch-repeaters build-location build-areas
    GIT_SHA={{git_sha}} TOOLS_VERSION={{version}} uv run python scripts/build_notfunk.py

# Netlog's service-worker files (no single-file bundle); it uses the
# callsign list.
[doc("Build Netlog's service-worker precache list + build-info.js")]
build-netlog: fetch-callsigns fetch-repeaters
    GIT_SHA={{git_sha}} TOOLS_VERSION={{version}} uv run python scripts/build_netlog.py

# The ADIF editor's single-file version (tools/adif/adif-editor.html) and
# build-info.js (commit, CI run, cross-check tool versions).
[doc("Build the ADIF editor's single-file adif-editor.html + build-info.js")]
build-adif:
    GIT_SHA={{git_sha}} TOOLS_VERSION={{version}} BUILD_RUN_URL={{quote(build_run)}} uv run python scripts/build_adif.py

# Link-preview cards (tools/<tool>/og-card.png, 1200x630), drawn from the
# tools' icons and taglines in scripts/make_og_cards.py. Committed output like
# the icons; needs rsvg-convert (librsvg). Re-run after changing a tagline.
[doc("Regenerate the Open Graph link-preview cards (tools/*/og-card.png)")]
og-cards:
    uv run python scripts/make_og_cards.py

# Assemble site/tools/ (scripts/build_site.py): the tools without Markdown,
# the rendered manuals, the overview page and manifest.json. Re-run after
# editing anything in tools/ or docs/.
[doc("Assemble the deployable bundle in site/tools/")]
stage:
    GIT_SHA={{git_sha}} TOOLS_VERSION={{version}} uv run python scripts/build_site.py

# Everything: data, generated files, site/tools/, the manuals' screenshots
# (MANUAL_IMAGES=auto|require|never, see manual-images).
[doc("Build the whole bundle (data + offline files + site/tools/)")]
build: fetch-summits build-confirm build-notfunk build-adif build-netlog stage manual-images

# Release tarball of site/tools/ (top directory oe1ebg-tools-<version>/) and
# its SHA-256, in dist/. Untar it anywhere on a static webserver.
[doc("Pack site/tools/ into dist/oe1ebg-tools-<version>.tar.gz (+ .sha256)")]
dist: build
    #!/usr/bin/env sh
    set -eu
    # a release carries the manuals' screenshots (made by the build)
    python3 scripts/check_manual_images.py site/tools/img
    name="oe1ebg-tools-{{version}}"
    mkdir -p dist
    rm -rf "dist/$name" && cp -R site/tools "dist/$name"
    tar -C dist -czf "dist/$name.tar.gz" "$name"
    rm -rf "dist/$name"
    (cd dist && shasum -a 256 "$name.tar.gz" > "$name.tar.gz.sha256")
    cat "dist/$name.tar.gz.sha256"

# Serve site/ (the bundle at /tools/, as on oe1ebg.at) like the e2e tests do.
[doc("Serve site/ at http://localhost:8000/tools/ (needs `just stage` or `just build`)")]
serve:
    @echo "Serving http://localhost:{{port}}/tools/"
    python3 tests/e2e/serve.py site {{port}}

# --- checks

# Unit tests (node --test, zero dependencies). The ADIF cross-checks skip
# themselves without `crosscheck-tools`, the real-data checks without `data`
# (DATA_TESTS=require, as `test-data` and CI set it, makes that a failure).
[doc("Run the test suite (node --test)")]
test:
    node --test 'tests/*.test.mjs'

# The test suite with the real-data checks required (tests/real-data.mjs):
# after `just build`, nothing may skip for want of data.
[doc("Run the test suite with the built data required (after `just build`)")]
test-data:
    DATA_TESTS=require node --test 'tests/*.test.mjs'

# Build adifmt and adif-checker (pinned in tests/tools/go.mod) into
# tests/tools/bin/ (git-ignored): with a local Go, else in the golang image
# pinned in tests/tools/images.Dockerfile.
[doc("Build the ADIF cross-check tools (adifmt, adif-checker) into tests/tools/bin/")]
crosscheck-tools:
    tests/tools/build.sh

# The ADIF validator and exports against adifmt and adif-checker; fails
# instead of skipping without them.
[doc("Cross-check the ADIF validator and exports against adifmt and adif-checker")]
crosscheck: crosscheck-tools
    ADIF_CROSSCHECK=require node --test tests/adif-crosscheck.test.mjs

# Install locked test-only XML tooling, then require the offline schema checks.
[doc("Cross-check ADX imports/exports against the committed official XML schemas")]
xmlcheck:
    uv sync --locked --group xml-tests
    ADIF_XMLCHECK=require node --test tests/adif-adx.test.mjs

# Score the location lookup against the gold set tests/location-goldset.txt
# (needs `data`). `just eval-location -v` lists every failing case.
[doc("Score the offline location lookup against the gold set (tests/location-goldset.txt)")]
eval-location *args:
    node scripts/eval_location.mjs {{args}}

# One test file (short name or path), optionally only the tests whose name
# matches PATTERN: `just test-file storage` or `just test-file adif 'parse'`.
# Skips the rest of the suite; run `just test` before pushing.
[doc("Run one unit-test file, optionally filtered by test name")]
test-file file pattern="":
    #!/usr/bin/env sh
    set -eu
    f="{{file}}"
    for c in "$f" "tests/$f" "tests/$f.mjs" "tests/$f.test.mjs"; do
      if [ -f "$c" ]; then found="$c"; break; fi
    done
    if [ -z "${found:-}" ]; then
      echo "no test file '$f' (tried tests/$f, tests/$f.test.mjs)" >&2
      exit 1
    fi
    if [ -n "{{pattern}}" ]; then
      exec node --test --test-name-pattern="{{pattern}}" "$found"
    fi
    exec node --test "$found"

# The OpenSpec CLI, pinned in scripts/openspec/package-lock.json and installed
# into the ignored scripts/openspec/node_modules/ on first use (needs the
# network once). Telemetry is off. `just spec list --specs`, `just spec show
# <capability>`, `just spec archive <change> --yes`. See openspec/ and AGENTS.md,
# "Specifications (OpenSpec)".
[doc("Run the pinned OpenSpec CLI (specs and changes in openspec/)")]
spec *args:
    #!/usr/bin/env sh
    set -eu
    bin=scripts/openspec/node_modules/.bin/openspec
    if [ ! -x "$bin" ]; then
      npm ci --prefix scripts/openspec --no-audit --no-fund >&2
    fi
    OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1 exec "$bin" {{args}}

# Strict structure check of every spec and active change, and of the
# archive: no archived change has an unchecked task.
[doc("Validate the OpenSpec specs, changes and archive (strict)")]
spec-validate:
    just spec validate --all --strict --no-interactive
    just spec validate --archived --no-interactive

# Version of the pinned Playwright image (tests/e2e/images.Dockerfile); the
# npm package must match it.
playwright_version := `sed -nE 's#^FROM mcr\.microsoft\.com/playwright:v([0-9]+\.[0-9]+\.[0-9]+)-.*#\1#p' tests/e2e/images.Dockerfile`

# Install @playwright/test at the pinned image's version into the ignored
# tests/e2e/node_modules/ (no package.json), the three browsers and axe-core
# (pinned in tests/e2e/axe/); then check the versions. Needs the network;
# run once, `e2e-run` repeats cheaply.
[doc("Install the pinned Playwright version + browsers + axe-core for local browser tests")]
e2e-setup:
    cd tests/e2e && npm install --no-save --no-package-lock --no-audit --no-fund @playwright/test@{{playwright_version}}
    npm ci --prefix tests/e2e/axe --no-audit --no-fund
    cd tests/e2e && npx playwright install chromium firefox webkit
    cd tests/e2e && PW_VERSION={{playwright_version}} node check-playwright.mjs --local

# Browser tests (tests/e2e/, Playwright) against the existing site/ from
# `just build` (or `just stage` after source edits), served by
# tests/e2e/serve.py. No install: fails with a hint when site/ is missing or
# Playwright is not at the pinned version. Extra args go to `playwright
# test`, e.g. `just e2e-run --project=chromium confirm`. BASE_URL=… tests
# another server (the tools at <BASE_URL>tools/).
[doc("Browser tests against the existing site/ and installed Playwright (no setup)")]
e2e-run *args:
    #!/usr/bin/env sh
    set -eu
    if [ -z "${BASE_URL:-}" ] && [ ! -f site/tools/index.html ]; then
      echo "site/tools/ is missing: run 'just build' (or 'just stage' if the offline bundles exist)" >&2
      exit 1
    fi
    # Playwright reuses whatever already listens on the port; a server
    # left over from another checkout would test the wrong bundle.
    if [ -z "${BASE_URL:-}" ] && served=$(curl -sS --max-time 2 http://127.0.0.1:{{port}}/tools/manifest.json 2>/dev/null) \
       && [ "$served" != "$(cat site/tools/manifest.json)" ]; then
      echo "something else serves http://127.0.0.1:{{port}}/tools/ (not this site/): stop it, or serve this site/ elsewhere and set BASE_URL=http://127.0.0.1:<port>/" >&2
      exit 1
    fi
    cd tests/e2e
    PW_VERSION={{playwright_version}} node check-playwright.mjs --local
    exec npx playwright test {{args}}

# Browser tests: setup, then the run, against site/ from `just build`.
# Extra args go to `playwright test`, e.g. `just e2e --project=chromium
# confirm`. For repeated runs use `just e2e-run`.
[doc("Browser tests of the tools (Playwright, needs `just build` first)")]
e2e *args: e2e-setup (e2e-run args)

# Responsiveness benchmark with large logs (scripts/bench_ui.mjs, issue #15):
# seeds confirm / notfunk / ADIF data, measures typing, search, import, scroll
# and edit latency in Chromium (CPU throttled 1x/4x/6x) and WebKit, prints
# Markdown tables and writes bench-ui.json. Not part of `just e2e` or CI;
# needs `just build`. Args go to the script, e.g. `just bench-ui --quick
# --tool confirm --engine chromium`.
[doc("Browser performance benchmark with large logs (needs `just build`; not run in CI)")]
bench-ui *args:
    cd tests/e2e && npm install --no-save --no-package-lock --no-audit --no-fund @playwright/test@{{playwright_version}}
    cd tests/e2e && npx playwright install chromium webkit
    node scripts/bench_ui.mjs {{args}}

# Screenshots for the manuals (tests/e2e/manual.shots.mjs): the tools are
# driven through the UI with example data, the pictures go to
# build/manual-img/ (git-ignored, not committed) and into the staged bundle
# (site/tools/img/). Needs `just stage` or `just build` first. With docker or
# podman it runs in the pinned Playwright image, so the pictures look the
# same on every machine and in CI; otherwise with a local Chromium.
[doc("Generate the manual screenshots into build/manual-img/ and site/tools/img/ (needs `just stage` first)")]
screenshots *args:
    #!/usr/bin/env sh
    set -eu
    if [ ! -f site/tools/index.html ]; then
      echo "site/tools/ is missing: run 'just build' (or 'just stage') first" >&2
      exit 1
    fi
    rm -rf build/manual-img
    mkdir -p build/manual-img
    if [ "{{container_tool}}" != none ]; then
      image=$(awk '$1 == "FROM" && $4 == "playwright" { print $2 }' tests/e2e/images.Dockerfile)
      # serve.py needs python3; the Playwright image has none since v1.66
      status=0
      {{container_tool}} run --rm --ipc=host -v "$PWD":/work -w /work/tests/e2e -e SHOTS_OUT=/work/build/manual-img "$image" \
        bash -c "{ command -v python3 >/dev/null || { apt-get update -qq && apt-get install -y -qq --no-install-recommends python3 >/dev/null; }; } && npm install --no-save --no-package-lock --no-audit --no-fund @playwright/test@{{playwright_version}} >/dev/null 2>&1 && npx playwright test --config shots.config.mjs {{args}}; code=\$?; chmod -R a+rwX /work/build /work/tests/e2e 2>/dev/null; exit \$code" || status=$?
      [ "$status" -eq 0 ] || exit "$status"
    else
      cd tests/e2e
      npm install --no-save --no-package-lock --no-audit --no-fund @playwright/test@{{playwright_version}}
      npx playwright install chromium
      SHOTS_OUT="$PWD/../../build/manual-img" npx playwright test --config shots.config.mjs {{args}}
      cd ../..
    fi
    mkdir -p site/tools/img
    cp build/manual-img/*.png site/tools/img/
    python3 scripts/check_manual_images.py site/tools/img

# The build's screenshot step. MANUAL_IMAGES=auto (default): make them when
# docker/podman or a local Playwright is there, else say so and go on;
# =require: make them or fail (what a release needs); =never: skip (CI jobs
# that only run tests).
[private]
manual-images:
    #!/usr/bin/env sh
    set -eu
    mode="${MANUAL_IMAGES:-auto}"
    case "$mode" in
      never) echo "manual screenshots skipped (MANUAL_IMAGES=never)"; exit 0 ;;
      auto|require) ;;
      *) echo "MANUAL_IMAGES must be auto, require or never (is: $mode)" >&2; exit 1 ;;
    esac
    if [ "$mode" = auto ] && [ "{{container_tool}}" = none ] && [ ! -d tests/e2e/node_modules/@playwright/test ]; then
      echo "manual screenshots skipped: no docker/podman and no local Playwright (MANUAL_IMAGES=require installs it; a release needs them)"
      exit 0
    fi
    if ! {{just_executable()}} screenshots; then
      if [ "$mode" = require ]; then
        echo "error: the manual screenshots could not be generated" >&2
        exit 1
      fi
      echo "warning: the manual screenshots could not be generated; the manuals show their alt texts" >&2
    fi

# UX and accessibility survey (AGENTS.md, "UX and accessibility"): the main
# views of every tool with the example data, axe-core (WCAG 2.2 A/AA),
# reflow at 320 px, target sizes and a keyboard walk; results and
# screenshots in tests/e2e/a11y-survey/. Needs `just build` first. Reports,
# does not fail.
[doc("UX/a11y survey of all tools (axe-core, reflow, targets, keyboard), needs `just build` first")]
a11y-survey:
    cd tests/e2e && npm install --no-save --no-package-lock --no-audit --no-fund @playwright/test@{{playwright_version}}
    npm ci --prefix tests/e2e/axe --no-audit --no-fund
    cd tests/e2e && npx playwright install chromium
    cd tests/e2e && node a11y.survey.mjs

# Nu Html Checker on the tool pages in site/ (tests/e2e/vnu.sh; errors fail,
# warnings are printed; plus the Pages index page). Uses the pinned validator image when docker or
# podman is installed, as in CI; otherwise the vnu-jar npm package.
[doc("HTML validation (Nu Html Checker) of the tool pages, needs `just build` first")]
vnu:
    #!/usr/bin/env sh
    set -eu
    # the GitHub Pages index (scripts/build_pages_index.py) is checked too
    pages=$(mktemp -d)
    trap 'rm -rf "$pages"' EXIT
    python3 scripts/build_pages_index.py --manifest tests/fixtures/pages/entries.json --out "$pages"
    if [ "{{container_tool}}" != none ]; then
      image=$(awk '$1 == "FROM" && $4 == "vnu" { print $2 }' tests/e2e/images.Dockerfile)
      {{container_tool}} run --rm -v "$PWD/site:/site:ro" -v "$PWD/tests/e2e:/e2e:ro" -v "$pages:/pages:ro" "$image" sh /e2e/vnu.sh /site /pages/index.html /pages/404.html
    else
      npm install --prefix .e2e --no-save --no-package-lock --no-audit --no-fund vnu-jar
      VNU="java -jar .e2e/node_modules/vnu-jar/build/dist/vnu.jar" sh tests/e2e/vnu.sh site "$pages/index.html" "$pages/404.html"
    fi

# Remove generated files (keeps .cache/, so the data steps stay cheap).
[doc("Remove generated files and the bundle (keeps .cache/)")]
clean:
    rm -rf site dist build tools/sota-alerts/data tools/shared/data tools/confirm/precache.js tools/confirm/confirm-offline.html tools/confirm/build-info.js tools/notfunk/precache.js tools/notfunk/notfunk-offline.html tools/notfunk/build-info.js tools/netlog/precache.js tools/netlog/netlog-offline.html tools/netlog/build-info.js tools/adif/adif-editor.html tools/adif/build-info.js tests/e2e/report tests/e2e/test-results tests/e2e/test-results.json

# Without a build the tools have no precache.js, and their service worker
# (rightly) fails to install. For serving tools/ directly during development
# write the explicit development stub: no offline caching, the page shows
# "Entwicklungsmodus (nicht offline)". `just build` overwrites it.
[doc("Write development-mode precache.js stubs (service workers without offline caching)")]
dev-precache:
    printf 'self.CONFIRM_PRECACHE = { dev: true };\n' > tools/confirm/precache.js
    printf 'self.NOTFUNK_PRECACHE = { dev: true };\n' > tools/notfunk/precache.js
    printf 'self.NETLOG_PRECACHE = { dev: true };\n' > tools/netlog/precache.js
