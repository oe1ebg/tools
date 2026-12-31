# oe1ebg tools

Standalone browser tools for radio amateurs, developed for
[oe1ebg.at](https://oe1ebg.at/tools/) but usable on any static webserver,
including servers without internet access. Source code, issues and releases:
[github.com/oe1ebg/tools](https://github.com/oe1ebg/tools).

| Tool | Directory | Needs internet? |
| --- | --- | --- |
| Bestätigungsverkehr: offline logbook for check-in nets (PWA) | `tools/confirm/` | no (after the first load) |
| Notfunk-Meldebuch: offline emergency message log (PWA, draft) | `tools/notfunk/` | no (after the first load) |
| Netlog: notes for radio nets, keyboard-first, German/English (PWA) | `tools/netlog/` | no (after the first load) |
| ADIF editor: view, validate, edit and convert `.adi` / `.adx` logs | `tools/adif/` | no |
| SOTA Alerts Map, with a path check (terrain profile and radio estimate) | `tools/sota-alerts/` | **yes** (SOTA API, map tiles, terrain tiles) |
| Wavelog import: your logbook's QSOs into the local callsign store | `tools/wavelog-import/` | **yes** (your Wavelog instance, only when you start an import) |

Everything runs in the browser: plain HTML, CSS and ES modules, with
Bootstrap 5.3 for the user interface (vendored in the bundle, never loaded
from the internet) and no server-side code. All data stays on the device. Each tool's
`README.md` (and `AGENTS.md`) next to its code has the details.
`tools/shared/` holds the code several tools use.

For fictional data to try backup imports, see
[`examples/backups/`](examples/backups/README.md): small examples and fuller
datasets for Netlog, Bestätigungsverkehr and Notfunk-Meldebuch.

## Using a release

Each release `vX.Y.Z` provides `oe1ebg-tools-vX.Y.Z.tar.gz`, its `.sha256`,
and `SHA256SUMS`. The tarball contains the complete bundle: the tools, their
data as of the build date, the manuals, an overview page (`index.html`) and
`manifest.json` (version, commit, build time).

```sh
sha256sum -c oe1ebg-tools-vX.Y.Z.tar.gz.sha256
tar -xzf oe1ebg-tools-vX.Y.Z.tar.gz          # -> oe1ebg-tools-vX.Y.Z/
mv oe1ebg-tools-vX.Y.Z /srv/www/tools        # any directory / URL prefix
```

**What the checksums and the attestation establish.** `.sha256` and
`SHA256SUMS` let you check that the tarball you downloaded is the one that
was attached to the release (an interrupted or altered download fails). The
release workflow also creates a build provenance attestation for the
tarball (`actions/attest-build-provenance`). `gh attestation verify
oe1ebg-tools-vX.Y.Z.tar.gz --repo oe1ebg/tools` checks that the tarball has
a signed attestation linked to that repository. That protects against a
substituted artifact, as long as the signer and the trust chain (the
repository, its workflows, GitHub) stay trusted. It does not protect against
a compromised repository or workflow. By itself it does not enforce
that the build came from the intended release tag or workflow. For a tighter
policy add `--signer-workflow oe1ebg/tools/.github/workflows/release.yml`
and `--source-ref refs/tags/vX.Y.Z` (see the
[`gh attestation verify`](https://cli.github.com/manual/gh_attestation_verify)
manual). A checksum fetched from the same place as the tarball does not
protect against a compromise of that place. A checksum that you pinned independently
(for example in your own build, as oe1ebg.at does) only protects against
changes from those pinned bytes, not against a bad release you pinned. Neither
says anything about the code itself. Nothing in the bundle checks files
again after you install them (see *Why it matters* below).

- **Links are all relative.** The bundle works under any URL prefix, and
  `shared/` must stay next to the tool directories. The PWAs (confirm,
  notfunk, netlog) need a secure context, which means HTTPS or `localhost`.
- **Serve pages, scripts, styles and data with revalidation.** `*.html`,
  `*.js`, `*.mjs`, `*.css`, `*.json` and `*.webmanifest` need
  `Cache-Control: no-cache`, and `.webmanifest` must be served as
  `application/manifest+json`. Otherwise a browser can mix files from an
  old and a new release after a deploy, and the PWAs only notice an update
  late. File names are not hashed. The PWAs keep each release in their own
  versioned cache. See `deploy/nginx.conf.example` and
  `deploy/htaccess.example`.
- **Security headers.** The examples send these headers, also on error
  responses:
  - a Content-Security-Policy per location. It allows bundle files only,
    the three inline load-failure scripts by sha256, the SOTA Alerts Map's
    API and tile hosts, `'wasm-unsafe-eval'` for `sota-alerts/` only (the
    models of the path check), and `'unsafe-inline'` only for the three
    single-file versions.
  - `application/wasm` as the type of `.wasm` files. The path check of the
    SOTA Alerts Map needs it. Without it, or without `'wasm-unsafe-eval'`
    in a site's own policy, the sheet says that the models do not run.
  - `frame-ancestors 'none'` and `X-Frame-Options: DENY` (only a header can
    refuse framing)
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`

  In nginx, a `location` with an `add_header` of its own drops
  all inherited ones, so the example sets them once at server level. When
  you adapt the policy, keep the hashes in step with the release
  (`tests/deploy-headers.test.mjs` checks the examples).
- **The data is frozen at build time.** Callsigns, repeaters, locations and
  summits are as of the build date. A weekly CI job rebuilds the current
  release with fresh data (see *Data refresh* below). To refresh an offline
  server, deploy a newer tarball.
- **Single-file versions for `file://` use** (USB stick, no webserver) are
  in the bundle: `confirm/confirm-offline.html`,
  `notfunk/notfunk-offline.html`, `netlog/netlog-offline.html` and
  `adif/adif-editor.html`.

### Updating a deployment (atomically)

Install each release into its own directory and switch a symlink, instead
of copying a new release over the old one:

```sh
cd /srv/www                                   # the docroot, any prefix below it
sha256sum -c oe1ebg-tools-vX.Y.Z.tar.gz.sha256
mkdir -p releases && tar -C releases -xzf oe1ebg-tools-vX.Y.Z.tar.gz
# Apache with .htaccess only: your copy of deploy/htaccess.example, kept
# outside releases/ (the tarball has none)
cp /etc/oe1ebg-tools.htaccess releases/oe1ebg-tools-vX.Y.Z/.htaccess
ln -sfn releases/oe1ebg-tools-vX.Y.Z tools.new
mv -T tools.new tools                         # rename(2): the switch is atomic
```

`mv -T` is GNU coreutils (Linux). The first time, move a `tools` that is
still a real directory out of the way. To roll back, make the same switch to
the previous directory. Delete old release directories once nobody needs
them. The webserver must follow symlinks (nginx and Apache's
`FollowSymLinks` do by default). Without symlinks, unpack next to the live
directory and swap the two with `mv`. The release CI installs every tarball
this way under `/a/b/tools/` before it is published (`validate-dist.yml`).

**Headers live outside the release.** The nginx example is server
configuration and keeps working across switches. An `.htaccess` inside the
release directory does not: each new release directory starts without one,
and after the switch the Content-Security-Policy, the framing protection
and `Cache-Control` would silently be gone. With Apache, use one of:

- the vhost: the `<IfModule mod_headers.c>` block of the example inside
  `<Directory "/srv/www/tools">`, the symlink's path (Apache matches the
  path as requested, not the release directory it points to)
- an `.htaccess` in the directory that holds the `tools` symlink. It applies
  below that directory, through the symlink too, but also to everything else there
- a copy in every new release before the switch, as above

All three were checked with Apache 2.4 against a symlinked release. Check
the headers after the first switch (`curl -I https://…/tools/confirm/`).

Why it matters: an upload over the live directory is not atomic, and for a
while the server has files of both releases. The service worker's precache
version is a hash over the files at build time. It names the cache, but the
browser does not check the bytes it downloads against it. A PWA that
installs during a partial upload can therefore keep a mix of two releases
in a cache with the new version's name until the next release. The same
can happen to the pages without a service worker in a browser that loads
them in that moment. This is a deployment hazard, not something observed
on oe1ebg.at.

**Scope of the atomic switch.** It protects against incomplete uploads and
partially populated directories: at every moment the server answers from one
complete release. It does not make a browser's multi-file load atomic. The
URLs are the same in every release, so a page or service worker can fetch
`precache.js` or HTML just before the switch and modules or data just after
it (and the other way round). The service worker caches what it gets without
digest checks or a pinned release URL. That residual race is short, but it
exists, so do not read the switch as "one coherent release in every client".
Avoid switching during a net or exercise. Check the footer version
after an update. A release build shows its tag there (`v0.7.0 · commit
abc1234 · data …`, in ADIF's compliance panel and at the foot of SOTA's
help).

**Assessment: asset verification (limitation).** The bundle does not verify
its own files at runtime. Files are not content-hashed in their names, the
precache list names the files and the cache version, and the browser stores
whatever the server answers. There are no Subresource Integrity attributes
on the scripts and styles. What protects the integrity of an installation is
therefore the deployment. Install the verified tarball as a whole, switch
atomically as above, serve it over HTTPS, and keep the headers in place.
Immutable, content-addressed release assets (hashed file names plus
integrity attributes or a precache that checks digests) would close the
partial-upload case on the client side. They would also change every URL and the
single-file bundler's assumptions. Nobody has done this. The atomic install
covers the same case on the server side. This is a documented limitation and
a possible later hardening. No exploit is demonstrated here, and nothing was
observed on oe1ebg.at.

### Embedding in a site

oe1ebg.at pins a release, downloads the tarball in its Docker build, checks
the SHA-256 and unpacks it to `/tools/`. A site that embeds the bundle can
replace `index.html` (the overview) and render the manuals in its own theme
from `docs/`. The Markdown links are relative to each source file as in MkDocs,
so a manual with sub pages sits in a directory. For example, `docs/notfunk-anleitung/`
has sub pages in `tutorial/`, `manual/` and `reference/`, and they link `../../img/…`.
Every page is named `name.de.md`. The tools only rely on the relative URLs
`../`, `../confirm-anleitung/`, `../notfunk-anleitung/`,
`../netlog-anleitung/` and `../data-sources/`. The build stages the empty Notfunk form as
`downloads/notfunk-vordruck.pdf` for the manuals to link. The slides of the
Notfunk introduction (the directory `docs/static/notfunk-einfuehrung/`: PDF, HTML and two
PowerPoint files) are exported from the deck and committed as they are. The build stages
them to `downloads/notfunk-einfuehrung/` the same way. The HTML file has inline
script and style, so that directory (and only it) gets the inline CSP of the
single-file bundles in both deploy examples. The export has no font links (issue #161).
The deck shows a system font everywhere and asks no
other host. `tests/slides-downloads.test.mjs` fails on a new export that
brings the font links back.

### Stable identifiers

The names of databases, settings, channels, backup formats and ADIF fields
never change, so that saved logbooks and settings survive updates. The list:
[`local-storage-recovery`](openspec/specs/local-storage-recovery/spec.md),
"Names that never change".

Data is stored per origin (scheme + host + port), so moving a deployment to
another host starts with empty logbooks. Use the tools' JSON backup to move
data.

## Trust, storage and backups

What the tools can and cannot promise about the data on a device. The
manuals say the same in German, from the user's side.

- **Browser storage is isolated by origin, not by directory.** IndexedDB,
  localStorage and the Cache Storage belong to scheme + host + port. Every
  page and script served from the same origin can read and change what the
  tools stored (the logbooks, drafts, the callsign settings), whichever
  directory it lives in: another application under `https://host/`, a
  script of the surrounding site, or a compromised file. The tools cannot
  prevent that. The Content-Security-Policy of the examples only limits what
  the bundle's own pages load. It does not shield them from other pages of
  the same origin.
- **Deploy on a dedicated origin where it matters.** If the logs hold
  anything you would not want other software on the same host to touch (the
  Notfunk-Meldebuch with real operations, for example), serve the bundle
  from its own host name (`tools.example.org`, not `example.org/tools/`) and
  keep unrelated applications and user-generated content off that origin.
  A shared origin is acceptable when everything on it is under the same
  control. The relative links make either layout work. For
  oe1ebg.at, the site publishes the tools under `/tools/`, so they
  share its origin. Nobody audited the headers that the site actually sends for this
  documentation, and the examples in `deploy/` are examples.
- **Moving the origin starts empty.** A different host or port means empty
  logbooks. The `file://` single-file version also starts empty, because it has its own
  storage. Use the JSON backup to move data.
- **Backups are plaintext.** The JSON backups, CSV, ADIF and the automatic
  snapshots contain the logs unencrypted, and so does the browser's own
  storage on disk. Protect the device with full-disk encryption, a locked user
  account, and no shared login on a shared computer (or a separate browser
  profile per person). Treat downloaded backups like the log itself.
- **Revision history is not tamper-evident.** Edits keep the previous
  version, deletes are soft, and the tools never reuse message numbers. That helps
  against mistakes, not against someone who can write to the storage or edit
  a backup file. There are no signatures or hash chains, and the tools check an imported
  backup for structure, not for authenticity.
- **A download is not a retained backup.** The browser reports that a file
  download started. The tools cannot see whether it finished, where it
  went, or whether it is still there later. "Backup" therefore means "a file
  was handed to the browser". A copy is only a copy once it sits
  somewhere you control (another disk, a stick, another machine). Do a test
  import now and then.
- **Saved versus draft.** "Saved" means the record was committed in the
  tool's storage. A draft (half-typed form) is stored too, but in a separate
  and weaker way. It can be lost (another tab's draft, cleared site data,
  full storage), so the tools never count it as saved.
- **Without IndexedDB** (some private modes, odd `file://` setups) the tools
  fall back to localStorage and say so. It is smaller (about 5 MB per origin)
  and, without the Web Locks API (not available on plain `http://`, which is
  not a secure context), two tabs of the same tool cannot be serialised.
  They could take the same message number. This is a documented limitation.
  Use one tab, and HTTPS or `localhost`. The tools offer records written in such a session
  for copying into IndexedDB later. See the tools' READMEs.

## Development

Requirements: [just](https://just.systems/), [uv](https://docs.astral.sh/uv/)
(Python per `.python-version`), Node per `.nvmrc`. Docker or podman is
optional, used for the HTML check, the ADIF cross-check tools and the manuals'
screenshots.

```sh
just build     # data (cached in .cache/) + offline bundles + site/tools/ + the manuals' screenshots
just serve     # http://localhost:8000/tools/
just test      # Node tests; optional XML checks need the xml-tests group
just e2e       # browser tests (Playwright): setup, then the run against site/
just vnu       # HTML validation
just dist      # dist/oe1ebg-tools-<version>.tar.gz + .sha256
```

**Manual screenshots.** They are generated, not committed: `just build` drives
the tools with example data (`tests/e2e/manual.shots.mjs`) in the pinned
Playwright image (docker/podman; without one, in a local Chromium) and puts
the PNGs into `build/manual-img/` and `site/tools/img/`. `MANUAL_IMAGES=auto`
(default) skips them with a warning when neither is available,
`MANUAL_IMAGES=require` makes them or fails, `MANUAL_IMAGES=never` skips (the
CI test jobs). `just dist`, and so a release, fails when a manual image is
missing (`scripts/check_manual_images.py`). `just screenshots` makes them
alone after `just stage`. The one picture that is a render of a PDF, not a
screenshot, is committed in `docs/static/`.

Which check when (the full commands stay the reference; CI runs them all):

| While you work on | Run | Needs |
| --- | --- | --- |
| a pure JS module | `just test-file <name> ['<test name>']`, for example `just test-file storage` | nothing |
| several modules or tools, before pushing | `just test` | nothing, but checks that need data or Go tools skip |
| UI code in `tools/` | `just stage`, then `just e2e-run --project=chromium <spec>` | `just e2e-setup` once, a built `site/` |
| offline files, data, build scripts, `Justfile` | `just build`, then `just test-data` and `just e2e-run` | network on first build |
| a release or data check | `just test-data`, `just crosscheck`, `just e2e` | as above |

`just e2e-setup` installs the pinned Playwright, browsers and axe-core (network). `just
e2e-run` repeats the tests without installing. It fails with a hint when
`site/` is missing, when Playwright is not at the pinned version, or when
the port already serves another site. `just stage` copies edited sources
into `site/` but does not rebuild the offline bundles (`just build` does).
`scripts/bench_tests.mjs` times the test workflows (not part of CI).
`tests/test-timing.md` holds the measurements.

`uv sync --locked --group xml-tests` installs the offline ADX schema checker
(test-only lxml). `just xmlcheck` requires those checks. Missing dependencies
fail with `ADIF_XMLCHECK=require`. CI requires them for ADIF changes, releases
and data rebuilds of versions containing the XML test group.

`just` lists every recipe. Repository layout:

| Path | What |
| --- | --- |
| `tools/` | the tools (source). The data and bundle steps write their git-ignored output in here. |
| `docs/` | the user manuals (German) and the data sources page. `just build` generates their screenshots (`just screenshots`), and nobody commits them |
| `scripts/` | data fetch/build steps, the offline bundlers, `build_site.py` (assembles `site/tools/`), the Pages scripts (`pages_*.py`, `build_pages_index.py`) |
| `data-src/` | committed snapshots and curated inputs for the data steps (`just refresh-*` updates them) |
| `tests/` | unit tests, `e2e/` browser tests, `tools/` the Go ADIF cross-check tools |
| `deploy/` | webserver configuration examples |

## Releases and data refresh

Release notes are reviewed with the source in [`releases/`](releases/README.md).
Before tagging, commit a matching `releases/vX.Y.Z.md` with an end-user summary,
update advice, and links to technical details. The release workflow requires
that file and publishes it above GitHub's generated PR/contributor list.
See the linked guide for the release checklist.

- **`ci.yml`** runs on every push and PR: unit tests, the ADIF cross-checks,
  the bundle build with the real-data checks (`DATA_TESTS=require`), the HTML
  check and the browser tests against the bundle served by
  `deploy/nginx.conf.example`. The browser tests include the axe-core
  accessibility checks. A violation fails the job, and so does a missing
  axe-core (pinned in `tests/e2e/axe/`). Without axe-core, local runs skip these
  checks. Their forced-colours variant runs only in the two Chromium
  projects, because Firefox and WebKit on Linux give the system highlight
  colours too little contrast. On PRs, the job
  `validate-apple` also runs the `mobile-webkit` project on a macOS runner.
  The runner serves the bundle with `tests/e2e/serve.py`. Only there does WebKit render Apple's
  system font, so a line that wraps on an iPhone wraps in the test too
  (issue #332). This job only reports. A failure is a red check on the PR,
  but `ci-result` does not need the job or wait for it, because GitHub does
  not always have a free macOS runner. Read it before you merge. The
  `mobile-webkit` tests on Linux still block. A run that passes with all five browser
  projects leaves a marker artifact. The marker has the name of the git tree
  that the run checked and its scope (`scripts/ci_verified.py`). A later run of the same content
  skips the unit tests, bundle and browser tests and links the run that
  verified it. Two examples: the push of a merge commit to `main` whose tree
  is the tree the merge-queue run tested (the PR was up to date with
  `main`), and a restacked PR whose content did not change. The marker counts only when
  it comes from this repository's `ci.yml`, that run succeeded, and its scope
  covers the scope that the new run needs. It does not state that the macOS job passed. A
  PR run whose macOS job failed, was cancelled or still runs does not count,
  so the merge queue then checks everything. Markers expire after 30 days, and any lookup
  failure runs everything. Scheduled and manual runs and tags always check
  everything. A manual run (`workflow_dispatch`) forces a full
  check of a commit.
- **Merge queue:** the ruleset "protect main" merges PRs through GitHub's
  merge queue (merge commits). `ci.yml` runs on each queue entry (`merge_group`)
  with all five browser projects, on top of the current `main`. The push of
  the merged commit then skips through the marker. Press "Merge when ready"
  on a PR to queue it.
- **`dependabot-automerge.yml`** puts Dependabot's minor and patch updates
  and Docker digest updates into the merge queue. Major updates and
  axe-core updates (new rules) wait for the owner. The job waits until `ci-result` passes on the PR and then
  adds the PR to the queue directly. It does not enable auto-merge early,
  because GitHub never turned such a request from the Actions token or the
  ebirn-machine token into a queue entry. To stop it, add the label
  `no-automerge` before `ci-result` passes, cancel the run, or remove the
  PR from the queue. A queue entry added by the Actions token would not
  start the `merge_group` run, so the enqueue uses the Dependabot secret
  `DEPENDABOT_ENQUEUE_TOKEN`: a fine-grained ebirn-machine token (Contents,
  Pull requests and Merge queues: write). It is an org secret of `oe1ebg`,
  visible only to the repositories that use it. Renew it there. A
  repository secret with the same name would override it. If the job
  fails, press "Merge when ready" on the PR.
- **`release.yml`** runs on a `vX.Y.Z` tag. It builds the bundle with fresh
  data, runs the tests with the ADIF cross-checks and the real-data checks
  required, validates the exact tarball (`validate-dist.yml`: unpacked into
  a release directory behind a symlink, served by nginx with the example
  config, HTML check and browser tests in all five Playwright projects) and
  only then attaches that tarball and its checksums to the GitHub release.
  Any failure stops the release. The ADIF editor's compliance panel links
  the run that built it.
- **`pages.yml`** publishes `main`, open pull requests, releases and
  `data-latest` to GitHub Pages (see *GitHub Pages previews*). It does not
  test anything and does not gate merges.
- **`data.yml`** runs weekly. It rebuilds the latest release tag with fresh
  data, validates the tarball the same way and uploads it to the rolling
  release `data-latest`, under the same asset name and with its own
  `SHA256SUMS` (new files first, stale ones of an older version removed
  afterwards). The build puts the data into the
  offline bundles and the service-worker precache hash, so nobody can
  swap it in separately. A data refresh always means a rebuild of the whole
  bundle at a fixed code version.
- **Saved Vienna downloads.** After a weekly rebuild that passed, `data.yml`
  saves the raw downloads of the Vienna data as `vienna-downloads.tar.gz`,
  with its `.sha256`, on `data-latest`. These are the addresses, the GIP
  place names, the stops and the district borders. `release.yml` and
  `data.yml` load this asset into `.cache/` first and then download each
  source again. Only a source that fails uses its saved copy, up to 90 days
  after its download. An older copy stops the build. Exception (issue #410):
  the copy downloaded on 2026-10-10 stays usable until the end of 2027-02-07
  UTC (`LIMIT_EXCEPTION` in `scripts/data_cache.py`). The message names the
  file, the source, the age and the limit. The build log and the release
  notes ("Data from saved copies") name each saved copy with its age. A
  missing asset or a wrong checksum gives a warning, and the build continues
  with fresh downloads only. The download time of each file is in the
  `manifest.json` of its cache directory (`scripts/data_cache.py`). It stays
  the same through save, restore and repeated fallbacks. `data.yml` restores
  and saves only for a release tag that contains `scripts/data_cache.py`.
  The SOTA summits, the callsign list and the ÖVSV repeaters are not in the
  asset and keep their own cache rules.

  The four datasets are CC BY 4.0 in the data.gv.at catalogue, which allows
  the unchanged data to be published again with attribution:

  | Dataset | Layer | Catalogue id |
  | --- | --- | --- |
  | Adressen Standorte Wien | `ogdwien:ADRESSENOGD` | `1d5c2411-9719-4c8f-b99d-57a5f4a4ae41` |
  | GIP.at Namen (Punkt) Wien | `ogdwien:GEONAMENOGD` | `ee97fa6e-e96c-4f37-ae3f-26b2ed3ada0d` |
  | Haltestellen Standorte Wien | `ogdwien:HALTESTELLEWLOGD` | `21fca925-12ac-4215-ba1a-a9c73cb3b082` |
  | Bezirksgrenzen Wien | `ogdwien:BEZIRKSGRENZEOGD` | `2ee6b8bf-6292-413c-bb8b-bd22dbb2ad4b` |

  The record of a dataset is at
  `https://www.data.gv.at/api/hub/search/datasets/<id>`. `ATTRIBUTION.md` in
  the asset and the notes of `data-latest` give "Datenquelle: Stadt Wien –
  data.wien.gv.at", the datasets and the licence.

  **First saved copy (maintainers).** The change adds no data. To make the
  first copy without a complete rebuild:

  1. Use a local `.cache/` from a build that downloaded the Vienna data.
  2. Run `uv run python scripts/data_cache.py pack --out /tmp/seed`.
  3. Check the ages that the command prints.
  4. Run `gh release upload data-latest /tmp/seed/vienna-downloads.tar.gz /tmp/seed/vienna-downloads.tar.gz.sha256 --clobber`.

  The copy keeps the original download times, and the age limit applies to it.

## GitHub Pages previews

`pages.yml` publishes builds of this repository to GitHub Pages, from the
`gh-pages` branch, so a change can be tried in a browser before it is merged.
The site root is a generated index (`scripts/build_pages_index.py`) that
lists every entry, with direct links to its tools. A tool that older entries
lack (Netlog) is linked only where the published tree has it. The publish
step records it in the entry's `tools` in `entries.json`. The base URL is `https://<owner>.github.io/<repo>/`
(`https://oe1ebg.github.io/tools/`). With a custom domain, set the repository
variable `PAGES_BASE_URL`, which only affects the link in the PR comment.

| URL below the base | What | Created / replaced | Removed |
| --- | --- | --- | --- |
| `main/` | latest build of `main` | every push to `main` (or a manual run) | never |
| `pr/<N>/` | pull request N (the PR merged into its base branch, `main` or the branch of the PR below it in a stack, as `ci.yml` builds it) | opened, reopened, every push to the PR | PR closed or merged. The daily run also removes any that were missed |
| `release/<tag>/` | the published release tarball `vX.Y.Z`, unpacked as it is (checksum verified, not rebuilt) | the release is published (`release.yml`), or the daily run | not among the newest 3 releases (repository variable `PAGES_MAX_RELEASES`), or the release was deleted |
| `release/data-latest/` | the tarball of the rolling prerelease `data-latest` (weekly data rebuild) | after each `data.yml` run | never |

Every entry is the `site/tools/` tree of the normal build, that is, what the
tarball contains, and works under its prefix like under any other
(`tests/e2e/pwa-identity.spec.mjs`, `validate-dist.yml`). Open
`<base>/pr/12/confirm/` for a tool, `<base>/pr/12/` for the overview. A pull
request gets a comment with its link. The index also shows each PR's title,
head branch, commit and update time, and links the PR.

**One-time setting (maintainers; the workflow does not and cannot do it):**
Settings, Pages, "Deploy from a branch", branch `gh-pages`, folder `/ (root)`.
The first run creates the branch. Do not protect `gh-pages` against
force pushes: the workflow replaces it with one orphan commit each time, so
the history stays at a single commit (the commit message names the run that
made it). A `CNAME` that Pages adds for a custom domain is kept. If the
organisation's own Pages site uses a custom domain, project sites are served
below it (`<domain>/tools/`). Check that this does not collide with a
production site there.

**First run.** After enabling Pages, start `pages.yml` once with "Run
workflow" (`workflow_dispatch`) on `main`. This builds `main/` and fetches the
releases. Release entries appear only after a daily run, a `Release` or
`Weekly data rebuild` run, a release event or such a manual run, not after a
push to `main`. The pull request that adds the workflow gets no preview: its
run takes the scripts from `main`, where they do not exist yet. If a pull
request's build fails, the workflow deploys nothing for that push. The PR comment then
says so. It also says that the link, if it works at all, shows an earlier commit (the
index names the commit of every entry).

**Capacity.** The site is one branch served by GitHub Pages. GitHub documents
soft limits (a published site of about 1 GB, a limited rate of builds). Nobody
has verified them. The workflow only enforces its own budget,
`PAGES_MAX_TOTAL_MB`, default 900 MB. One entry is about 49 MB (the bundle
carries its data), so `main`, 3 releases and `data-latest` take roughly 250 MB
and about 13 open pull request previews fit. When the budget would be
exceeded, the deploy fails with a message that lists the entries and their
sizes. The pull request then gets a comment that the site is full (the job
stays red on purpose, so the PR check shows it). Close pull
requests, or lower `PAGES_MAX_RELEASES` (default 3). Raise it if there is
room. A release that cannot be fetched (no or two `.sha256` assets, which is
how `data-latest` looks for a moment during its weekly asset swap, a checksum
mismatch, a failed download) is skipped with a `::warning::`, keeps its old
entry and never blocks the other entries. It is never published unverified.

**Branches without a pull request have no preview.** Previews exist for
`main` and for the head branches of open pull requests of this repository.
Pull requests from forks and from Dependabot get none (no write token). The
run skips cleanly.

**All entries share one browser origin.** The tools keep their logbooks,
drafts and settings per origin (IndexedDB `oe1ebg-*`, localStorage, the
channel names), so every preview, `main` and the releases read and write the
*same* logbook, and the code of a pull request nobody has reviewed yet can
read it. Use a separate browser profile and test data only, never real logs.
The service workers of different entries have their own scopes
(`<base>/pr/12/confirm/`), but the Cache Storage is per origin. When a worker
activates, it deletes every cache named `tools-confirm-*` (`tools-notfunk-*`, `tools-netlog-*`) other than its
own. Two entries with different builds therefore evict each
other's offline copy: only the entry whose worker activated last stays
offline-ready, the others fall back to the network. Try one entry at a time
in a profile. (The identifiers cannot be renamed, see *Stable identifiers*.)

It goes further than a shared logbook. The origin `<owner>.github.io` is
shared by *every* Pages site of the organisation (today there is no other),
not only by this repository's entries. A pull request preview is arbitrary
code on that origin. It can open and write into the other entries' caches
(`caches.open`). It can also open the shared `oe1ebg-*` IndexedDB databases with
a higher schema version (`tools/shared/js/storage.js`). After that, `main` and
the releases fail to open them with a `VersionError`. Test pull requests in a
throwaway browser profile and delete it (or its site data) afterwards. Do not
open someone else's preview in the profile you keep logs in.

**Previews are not a substitute for CI.** GitHub Pages cannot send the
headers of `deploy/nginx.conf.example` (Content-Security-Policy, framing
protection, `nosniff`, `Cache-Control: no-cache`). Pages sends its own
caching. The `validate` job of `ci.yml` and `validate-dist.yml` check the
bundle under those headers. A preview only shows how the tools look and
behave.

A possible later hardening, which nobody has done, is to verify the release tarballs' build
provenance attestation before publishing them, in addition to the checksum.

How it works (`.github/workflows/pages.yml`): the `build` job (read-only
token, runs the PR's code) builds like `ci.yml`'s `bundle`. The `releases` job
(read-only) downloads the release tarballs the site lacks and checks their
`.sha256`. The `deploy` job (`contents: write`, plus `pull-requests: write`
for the comment) treats both as data (no symlinks or special files, size
limits, names validated, PR titles only as escaped text). It runs only the
scripts of the default branch: `pages_ops.py` (event to operations),
`pages_publish.py` (the `gh-pages` tree and the push), `pages_comment.py`, `build_pages_index.py`.
Git serializes writes: the push is a compare-and-swap
(`--force-with-lease` against the commit the change was based on), and a lost
race applies the change again on the new state. A single `concurrency` group
would not do. GitHub keeps only one pending run per group and cancels the
rest, which would drop deployments. The workflow's groups are per PR and for
`main`. A change that leaves the tree identical pushes nothing. A pull
request's own run uses the workflow file of its branch, as every
`pull_request` run does. That is no more power than pushing a workflow to a
branch, which write access already allows. `tests/pages.test.mjs` exercises
the scripts against a throwaway bare repository.

## Specifications (OpenSpec)

What each tool does is specified in [`openspec/specs/`](openspec/specs/), as requirements with scenarios ([OpenSpec](https://github.com/Fission-AI/OpenSpec)). Each change of behaviour adds an OpenSpec change and archives it in the same PR. `just spec list --specs` lists the capabilities. `just spec-validate` checks them. The rules are in `AGENTS.md`, "Specifications (OpenSpec)". In Claude Code, the skills in `.claude/skills/openspec-*` (`/openspec-propose`, `/openspec-explore`, …) help to plan a change.

## Factory (Archon)

The [Archon](https://archon.diy/) Software Factory on the owner's computer changes issues into pull requests. The owner reviews and merges them. Setup and operation: [.github/factory.en.md](.github/factory.en.md) ([Deutsch](.github/factory.de.md)).

## License

The code and the manuals are under the [MIT license](LICENSE). Some
content in the bundle keeps its own licence:

- **Bundled data:** `tools/shared/data/` and `tools/sota-alerts/data/` (CC BY
  4.0, ODbL, …). `docs/data-sources.md` lists each dataset with its licence
  and required attribution.
- **Leaflet:** the vendored copy (`tools/shared/vendor/leaflet/`) is under
  BSD-2-Clause, with its `LICENSE` file next to it.
- **MapLibre GL** (BSD-3-Clause) and **`@maplibre/maplibre-gl-leaflet`**
  (ISC), for the hiking map of the SOTA Alerts Map
  (`tools/sota-alerts/vendor/maplibre-gl/`), with their licence files next to
  them. The Maptoolkit logo there is Maptoolkit's, shown as its terms require.
  A site that uses the bundle must check those terms itself
  (`tools/sota-alerts/README.md`).
- **crc-covlib** (ITU-R P.1812; MIT, © His Majesty the King in Right of
  Canada, Communications Research Centre Canada) and **NTIA ITM** (public
  domain in the USA, with an acknowledgement of NTIA and its disclaimer),
  compiled to
  WebAssembly for the path check of the SOTA Alerts Map
  (`tools/sota-alerts/vendor/propagation/`), with their licence files next to
  them. The digital maps of ITU are not bundled.
- **Arimo:** the font subset of the PDF writer (`tools/shared/vendor/arimo/`)
  is under the SIL Open Font License 1.1, with its `LICENSE` file next to it.

## History

This repository was split out of `ebirn/web_outdated_at` with its history.
The tools used to live there under `oe1ebg/tools/`, earlier under
`oe1ebg/content/<tool>/`, `oe1ebg/docs/<tool>/` and `docs/docs/<tool>/`.
Issue and PR numbers (`#57`, …) in older commit messages refer to that
repository.
