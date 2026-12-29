# AGENTS.md

## Repository

Standalone browser tools for radio amateurs: Confirm (Bestätigungsverkehr), Notfunk-Meldebuch, Netlog, the ADIF editor, and the SOTA Alerts Map. Plain HTML, CSS and ES modules, with the vendored Bootstrap 5.3 for the user interface; no server code. Releases are self-contained static bundles, consumed by oe1ebg.at and deployable elsewhere, including on webservers without internet. `README.md` covers usage, deployment, trust, stable identifiers, and releases.

## Invariants

One line for each rule; the linked document has the full rule and what it means for a change. Each rule applies to every change.

- **Offline and relative assets.** Use only relative URLs inside the bundle, no assumed host name or `/tools/` prefix, no CDN and no external fonts; Confirm, Notfunk and Netlog must work offline, also from `file://`. [`offline-bundle`](openspec/specs/offline-bundle/spec.md)
- **Network.** Only SOTA Alerts and the Wavelog import page may make runtime network requests, and both are documented as online-only; external links that a user opens are allowed. [`network-policy`](openspec/specs/network-policy/spec.md)
- **Bootstrap first, fully vendored.** Layout, components and their styling come from the vendored, pinned and unmodified Bootstrap 5.3, never from a CDN; do not write our own UI framework, and write custom CSS/JS only for what Bootstrap lacks, with a comment that says why. `tools/shared/README.md`, "Theme and CSS"
- **Stable identifiers.** Never rename the `oe1ebg-*` and `sota-alerts-*` IndexedDB/localStorage/BroadcastChannel/Web Locks names, the backup format names, the `OE1EBG_DATA`/`OE1EBG_SW` globals, or the `APP_OE1EBG_*` ADIF fields. [`local-storage-recovery`](openspec/specs/local-storage-recovery/spec.md), "Names that never change"
- **Data preservation and recovery.** Preserve existing records, values, revisions and supported backups: soft deletes, versioned migrations without a loss, a recovery path for data that a new limit would refuse, oversized imports refused before any change, and each tool's documented import transaction. [`local-storage-recovery`](openspec/specs/local-storage-recovery/spec.md)
- **ISO dates and times.** Show and accept `YYYY-MM-DD` and 24-hour `HH:MM` or `HH:MM:SS` with the zone where it matters (UTC for radio data); no locale-dependent formatting and no visible native date or time input (a native picker may only supply a value, `tools/shared/js/isodate.js`); stored and exported formats stay. [`date-time-format`](openspec/specs/date-time-format/spec.md)
- **Browser and HTML compatibility.** Floor: Safari 15.4 / Firefox 115 ESR / Chrome 109; shared theme, no inline styles or handlers in source HTML, no `innerHTML` with data, labelled controls with their ARIA state; preserve keyboard navigation, focus and edit commits. [`accessible-ui`](openspec/specs/accessible-ui/spec.md); `tools/shared/README.md`, "HTML & interop rules"
- **Deployment headers.** A changed inline script or SOTA host needs both `deploy/nginx.conf.example` and `deploy/htaccess.example` updated and `tests/deploy-headers.test.mjs` checked; `'unsafe-inline'` scripts only for the single-file bundles and the slides, the SOTA hosts only under `sota-alerts/`, the wide `connect-src` only under `wavelog-import/`. [`network-policy`](openspec/specs/network-policy/spec.md)
- **Generated data and bundles.** `tools/shared/data/` and `tools/sota-alerts/data/` are generated, and new data needs a full rebuild; follow the module rules of `scripts/single_file.py` (`tools/shared/README.md`, "Rules") and keep all four single-file outputs: `confirm-offline.html`, `notfunk-offline.html`, `netlog-offline.html`, `adif-editor.html`. [`offline-bundle`](openspec/specs/offline-bundle/spec.md)

## UX and accessibility

Baseline: [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA (the basis of EN 301 549 and Austria's Web-Zugänglichkeits-Gesetz), the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) for widget patterns, and [Nielsen's ten usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/). Cite the success criterion (SC) or heuristic in findings.

What the tools do today is in [`accessible-ui`](openspec/specs/accessible-ui/spec.md); the rules below are the target for each change.

Context: the tools are used while operating: during a live net or exercise, often with headphones and one hand on the microphone, under time pressure and divided attention; in the field (sunlight, darkness, cold, small screens, no network); by operators of all ages, mostly in German (de-AT); in emergency exercises (Notfunk), where a wrong entry has consequences.

- **Perceivable.**
  - Text contrast at least 4.5:1, 3:1 for large text, UI components and focus indicators, in light and dark themes (SC 1.4.3, 1.4.11).
  - State never by colour alone: add text, a symbol or a shape (SC 1.4.1).
  - Reflow at 320 CSS px and text at 200 % without loss or two-way scrolling, except data tables and maps with their own scrolling (SC 1.4.4, 1.4.10).
  - Data stays readable at arm's length: body text about 14 px or larger.
- **Operable.**
  - Everything works with the keyboard, in a logical order, without traps (SC 2.1.1, 2.1.2, 2.4.3).
  - The focus is always visible and not hidden by sticky elements (SC 2.4.7, 2.4.11).
  - Single-key shortcuts only outside text fields, documented in the help (SC 2.1.4).
  - Targets at least 24×24 CSS px (SC 2.5.8); about 44 px on touch for frequent actions.
  - No drag-only actions (SC 2.5.7); no time limits that lose input.
- **Understandable.**
  - Every control has a name, a visible label where there is room; a placeholder is not a label (SC 2.5.3, 3.3.2).
  - User-facing text exists in German (de-AT) and English with the same content; English follows [ASD-STE100 Simplified Technical English](https://www.asd-ste100.org/).
  - The same words, symbols and places for the same actions in every tool, e.g. Sichern / Wiederherstellen / Exportieren / Löschen (SC 3.2.3, 3.2.4); help in the same place (SC 3.2.6).
  - Errors say what is wrong and how to fix it, in text next to the cause (SC 3.3.1, 3.3.3).
  - Irreversible actions are confirmed or undoable (SC 3.3.4); prefer undo. Never make users re-enter what they gave already (SC 3.3.7).
- **Robust.**
  - Native elements first; ARIA for names and states (`aria-expanded`, `aria-pressed`, `aria-current`), following the APG pattern of the widget (SC 4.1.2).
  - Status messages through live regions, without moving focus (SC 4.1.3).
- **For operating.**
  - Live state (who is on air, saving, offline readiness) at a fixed place, glanceable; no layout shift while working.
  - One obvious primary action per view; secondary actions quieter; destructive ones last and separated.
  - Frequent tasks in few steps: Enter commits, Esc leaves a field, unfinished input survives switching, reloads and updates.
  - Times with their zone, dates in ISO (invariant above).
  - Dense but scannable lists; nothing essential only on hover; the phone layout keeps every workflow.
- **Checks** for UI changes, in addition to "Verification":
  - axe-core with the WCAG 2.2 A/AA rules on each affected view, with realistic data (`examples/backups/`);
  - a keyboard-only walk-through;
  - 320 px width and 200 % zoom;
  - both themes and forced colours;
  - for new widgets, a screen-reader spot check (VoiceOver or NVDA).
  - Record unresolved findings in an issue with SC references.

## Writing

All English text that someone reads follows plain technical English, based on [ASD-STE100 Simplified Technical English](https://www.asd-ste100.org/) without its controlled dictionary: READMEs, `docs/`, specs, release notes, PR and issue bodies, commit bodies, code comments that explain, and user-facing strings. The `plain-technical-english` skill has the full rules, when it is installed.

- Cut first: each fact once, no preamble and no recap. Link, do not copy.
- A sentence has at most 25 words, or 20 in a procedure step. A code span, a path, a quote or a parenthesis counts as one word.
- Write complete sentences in the active voice, and name the real actor (the tool, the operator, the browser, CI).
- Use one term for each thing. Use verbs for actions, not nouns.
- Do not use semicolons, contractions or Latin abbreviations (e.g., i.e., etc., via).
- Write a procedure as a numbered list with one instruction for each step, and put the condition first.
- Headings, table cells, labels and short list items can be fragments. Files for agents (`AGENTS.md`, skills) can use short notes, but keep one term for each thing and one instruction for each step.
- Do not rewrite text that a change does not touch. Do not change code, commands, quoted text, identifiers, or strings that tests depend on.

German text that someone reads (user-facing strings, help, the manuals in `docs/`) follows the same cut and structure rules, and the rules below. German has no free standard like ASD-STE100. The rules follow [Bürgernahe Verwaltungssprache](https://epflicht.ulb.uni-bonn.de/download/pdf/684850) (Bundesverwaltungsamt) for wording and the [Microsoft German style guide](https://aka.ms/german-styleguide) for text in the user interface. The target is technical text for adult readers, not Leichte Sprache. The `plain-technical-german` skill has the full rules, when it is installed.

- A sentence has at most 20 words, or 15 in a procedure step. A compound counts as one word.
- Put the verb early, and use at most one subordinate clause. Start a condition with "Wenn".
- Write complete sentences in the active voice with the real actor. Do not use "man", "muss ... werden" or "ist zu prüfen".
- Use verbs for actions: "sichern", not "die Durchführung der Sicherung".
- A compound has at most three parts. Use a hyphen with an abbreviation, a digit or a name: "ADIF-Datei".
- Use one term for each thing, the same as in the user interface. Name a control as the screen shows it, in „…“.
- Address the reader with "Sie" in the manuals. A button or a menu item is an infinitive or a noun: "Sichern", "Datei öffnen".
- Use the present tense. Do not use the Konjunktiv ("sollte", "könnte") in an instruction, and do not use filler words or officialese ("grundsätzlich", "gegebenenfalls", "bezüglich", "erfolgen").
- Write "zum Beispiel" and "das heißt", not "z. B." and "d. h.". Do not use "bzw." or semicolons.
- Words and spelling are Austrian German (de-AT) by the Österreichisches Wörterbuch.

## Specifications (OpenSpec)

`openspec/specs/<capability>/spec.md` says what the tools do: requirements (SHALL) with WHEN/THEN scenarios, and the tests that cover them. A spec holds what and why; the tool's README holds how (implementation, code layout). When a README or an issue disagrees with a spec, the spec wins. When the code disagrees with a spec, report it and do not change either to match. The invariants above apply to every spec. There is no separate ADR folder: a change's `design.md` records its decisions, and a decision that outlives the change goes into `openspec/specs/<capability>/design.md`. `openspec/config.yaml` holds the writing rules for each artifact. Specs are in English (ASD-STE100). The baseline is being written now: a capability without a spec falls back to the nested `AGENTS.md` and README.

Every change of behaviour, including factory runs, follows this cycle in one PR:

1. Read the specs of the area (`just spec list --specs`, `just spec show <capability>`).
2. Create `openspec/changes/<N>-<slug>/` (`N` is the issue number): `proposal.md` (why, what, issue, affected tools), delta specs in `specs/<capability>/spec.md` (`## ADDED|MODIFIED|REMOVED|RENAMED Requirements`), `tasks.md`, and `design.md` when the change makes a decision. A MODIFIED requirement repeats the whole requirement with all its scenarios.
3. Implement, add the tests the scenarios need, and tick the tasks.
4. `just spec-validate`, then `just spec archive <N>-<slug> --yes`: this merges the deltas into `openspec/specs/` and moves the change to `openspec/changes/archive/`. Commit both; the PR leaves no active change behind.

A change that does not alter behaviour (refactor, tooling, CI, docs) needs no OpenSpec change. An issue with no acceptance criteria whose requirement the specs do not settle is not ready: ask the owner. Planning without code is allowed: a PR with only an active change in `openspec/changes/` is a proposal for the owner to review; building it later continues that change.

## Read before changing an area

Read the specs of the area (`openspec/specs/`, see above), the applicable nested `AGENTS.md` files and the documents below before editing. Shared changes affect every consuming tool.

| Area | Required context |
| --- | --- |
| Confirm | `tools/confirm/AGENTS.md`, `tools/confirm/README.md` |
| Notfunk | `tools/notfunk/AGENTS.md`, `tools/notfunk/README.md`; its form format remains provisional |
| Netlog | specs `netlog-*`, `tools/netlog/AGENTS.md`, `tools/netlog/README.md` |
| ADIF editor, parser, validator, exports | `tools/adif/README.md`, relevant sections of `tools/shared/README.md`; ADIF cross-check rule below |
| Wavelog import page, callsign store | `tools/wavelog-import/AGENTS.md`, `tools/wavelog-import/README.md`, specs `wavelog-import` and `callsign-store`, `tools/shared/README.md` ("Callsign store") |
| SOTA API, map, summit lookup | `tools/sota-alerts/AGENTS.md`, `tools/sota-alerts/README.md`; read the API inventory and static-first lookup rules before extending network usage |
| Shared code, storage, offline/update logic | specs `offline-bundle`, `local-storage-recovery`, `backup-parts`, `named-places`, `csv-export` and `accessible-ui`, `tools/shared/README.md`, affected tools' instructions |
| Manuals and screenshots | `docs/confirm-anleitung.md`, `docs/notfunk-anleitung/` (start page and sub pages), affected tool's UI/help, `tests/e2e/manual.shots.mjs`; keep German wording consistent; the screenshots are generated by the build, never committed (`docs/static/` holds the one render of a PDF) |
| Build, deployment, CI | specs `offline-bundle` and `network-policy`, `README.md`, `Justfile`, relevant scripts, deployment examples, and workflow files |

## Commands and generated files

Run `just` to list recipes; `Justfile` is authoritative for arguments and prerequisites.

| Command | Purpose |
| --- | --- |
| `just test` | Node tests in `tests/*.test.mjs` |
| `just build` | Data, offline bundles, and staged `site/tools/` |
| `just stage` | Restage tools/manuals after source changes; does not rebuild offline bundles |
| `just serve` | Serve staged `site/` locally |
| `just e2e` | Playwright browser tests against the staged bundle |
| `just vnu` | Nu Html Checker against the staged bundle |
| `just test-data` | Node suite with real-data checks required, after building |
| `just crosscheck` | Build pinned Go tools and require ADIF cross-checks |
| `just screenshots` | Generate the manual screenshots (`build/manual-img/`, not committed) into the staged bundle; `just build` does it too (`MANUAL_IMAGES=auto\|require\|never`) |
| `just dist` | Build and package a release tarball |
| `just spec <args>` | The pinned OpenSpec CLI (`list --specs`, `show <capability>`, `archive <change> --yes`) |
| `just spec-validate` | Strict check of all specs, changes and the archive (CI job `spec`) |

Data recipes cache downloads in `.cache/`. `refresh-*` and `build-adif-spec` rewrite committed snapshots and are intentional data-maintenance operations. Edit sources rather than generated output. `scripts/build_site.py` stages tools without Markdown/dotfiles and renders manuals; generated `site/` is the browser-test target.

## Verification

Choose checks by the changed behaviour and consumers. Add regression tests for concrete failures, using public entry points where practical. For limits, test below/at/above boundaries, existing data, alternate encodings, tolerated malformed input, and export/restore compatibility as applicable.

| Change | Checks |
| --- | --- |
| Pure JS logic | Relevant Node tests; `just test` for changes affecting multiple modules/tools |
| UI behaviour | Affected Playwright specs in supported desktop/mobile browser projects |
| Shared code or bundling | Tests for all affected consumers; rebuild and check served and `file://` variants |
| HTML, CSS, inline boot scripts, CSP | Rebuild, `just vnu`, header tests, affected browser specs |
| Generated data | Full rebuild, `just test-data`, relevant gold-set/plausibility checks |
| ADIF parsing, validation, export | Conformance, official fixtures, snapshots, cross-checks, affected browser specs |
| Deployment/release workflows | Relevant workflow/header tests and validation of the exact artifact where applicable |
| Documentation only | Verify paths, commands, and consistency; rendered-manual changes also need staging/layout checks |
| Specs (`openspec/`) | `just spec-validate`; each changed scenario has a test or a manual check |

Browser fixtures fail on page/console errors, CSP violations, same-origin HTTP errors, and unstubbed foreign requests. SOTA tests stub APIs and tiles. Preserve these checks. Report checks run, unavailable dependencies, skipped tests, and remaining uncertainty explicitly. Real-data, axe-core and Go cross-check tests can skip locally unless required; a passing suite with skips does not establish those checks passed. Update snapshots only for intended output changes.

**Confirm/Notfunk backup parts:** preserve the shared `tools/shared/js/backup-parts.js` contract and `tests/backup-parts.test.mjs`. Refuse an unrestorable export before any download, never omit data or produce a partial set, never import an incomplete or damaged set, and never record a backup time for parts; keep the warning about older app versions in the manuals. Limits and rules: [`backup-parts`](openspec/specs/backup-parts/spec.md); format details belong in the tools' READMEs.

**ADIF cross-checks:** a failing cross-check is **not automatically our bug**. Before changing validation or exports, consult ADIF 3.1.7 (https://adif.org.uk/317/ADIF_317.htm and its resources page). Either fix our behaviour or record the other tool's deviation in the test case's `differs`, citing the spec section, and in `tools/adif/README.md`, “Cross-checks with other tools”. Never flip an expectation merely to pass.

## Git and pull requests

- The Archon Software Factory (descriptor `.archon/factory.json`, profile `site`; guide `.github/factory.en.md`) follows these rules. Its PRs come from the factory's GitHub App, each based on `main` and not stacked. `land_gate` is `shadow`: the factory judges each PR and asks, and the owner merges it through the merge queue as a merge commit. radio-cps-factory #368 (the factory enqueues its own PRs) is closed; `land_gate` stays `shadow` until the owner sets it to `policy` in `.archon/factory.json`. Then the owner's approving review is the decision and the factory enqueues the PR.
- Not for a factory run, they wait for a maintainer: releases and tags, data refreshes (`just refresh-*`, `just build-adif-spec`), changes to the Notfunk form format, anything that needs real personal data. The `site` profile protects `.archon/**`, `.github/**`, `AGENTS.md`, `Dockerfile*`, `docker-compose*` and `deploy/**`; a descriptor cannot add paths, so `tools/shared/data/**`, `tools/sota-alerts/data/**` and `data-src/**` have no extra protection beyond the owner's review.
- Browser check of a UI change in a run: `just stage`, then `python3 tests/e2e/serve.py site <port>` on a free port, never 8000 (`just serve` and `just e2e-run` use it). Restore data from `examples/backups/` through the tool's own restore, never the owner's data. CI browser tests are the smoke test of the Pages preview.
- On macOS, an agent uses a browser only through the Playwright server in a container that `PW_TEST_CONNECT_WS_ENDPOINT` names. Do not start a browser that is installed on the host, also not headless, and do not install one. If the server is not reachable, report the browser check as not run.
- Use an isolated Git worktree and a dedicated branch for each PR. Preserve unrelated work and check the working tree and remote branch before updating history.
- PRs land as merge commits through the merge queue. The owner merges. Exception (owner decision 2026-12-17): when the owner approves the merge of a named PR directly in the dialog of the coordinating session, that session may put the PR in the merge queue, with green required checks and never with admin rights. Bring a PR branch up to date by merging its current base into it, and resolve conflicts in that merge commit. When reporting merge readiness, check CI and that the PR merges cleanly.
- When related work spans multiple active PRs, prefer **stacked PRs** where practical: the first targets `main`, each dependent PR targets the preceding branch, and each diff contains only its own change. Keep independent work based on `main` when stacking would create an artificial dependency.
- State dependencies and merge order in each stacked PR description, and link the other PRs. Review and merge from the bottom of the stack upward.
- After a parent is merged, merge the updated parent (or `main`) into each descendant and update the PR bases. Recheck affected tests and CI scope after restacking.
- Push a PR branch whose history is still rewritten (for example, a branch that is not yet shared) with `--force-with-lease`, checking the expected remote head so newer collaborator changes are not overwritten. Merge only when the user has authorized merging.
- Before a version release, follow `releases/README.md` and prepare `releases/vX.Y.Z.md` in a reviewed PR before tagging. Summarize user-visible changes, update steps, and limitations; link technical details and included PRs below. Check the actual changes since the previous stable tag. The release workflow reads notes from the tagged commit and appends generated PR details; preserve its validation gates and never create or push a release tag without user authorization.

## Reviews and CI

Review the current PR head against its stated scope, the requirements and scenarios its OpenSpec change adds or modifies, and the issue acceptance criteria. Code that breaks a scenario of `openspec/specs/` is a defect; a behaviour change without a spec change is a finding. Support findings with a reproduction or specific code path and explain the impact. Separate defects from suggestions and unverified concerns. Green CI establishes coverage of the checks that ran; verify their scope and skips. Distinguish completion of a PR from completion of its parent issue.

Workflow files define CI scope. `ci.yml` checks changes, builds, and validates applicable browser projects. Its `spec` job validates `openspec/` in every run. Its `ci-result` job always runs and passes only when every check the run had to make passed, except `validate-apple` (mobile-webkit on macOS, PRs only), which reports and does not block: no job may need it. `ci-result` is the required check of the `main` ruleset (PRs only, merge commits only, merge queue; admins may bypass). `ci.yml` also runs on `merge_group`; keep that trigger. Dependabot's minor/patch (except axe-core) and Docker digest updates enter the queue after `ci-result` passes (`dependabot-automerge.yml`); that is the owner's standing authorization for them, not for other PRs. Keep it in sync when adding or renaming check jobs. A run whose git tree already passed with the same or wider scope in all five browser projects skips the checks (`scripts/ci_verified.py`, marker artifacts). Keep the marker strict: same-repository `ci.yml`, a successful run, and a scope that covers the current one. Release/data workflows require real-data and ADIF cross-checks and validate the exact tarball through `validate-dist.yml` before publication. Preserve these gates. Pin actions to full SHAs with version comments, images to tag/digest pairs, and dependencies through the existing version files/locks. See `README.md`, “Releases and data refresh”, for operational details.

`pages.yml` publishes previews (`main/`, `pr/<N>/`, `release/<tag>/`, `release/data-latest/`, generated index) to the `gh-pages` branch; see `README.md`, “GitHub Pages previews”. `build` and `releases` are read-only; `deploy` (`contents: write`) treats their artifacts as data and runs only the default branch's `scripts/pages_*.py` and `build_pages_index.py` (tests: `tests/pages.test.mjs`; the index page goes through the Nu Html Checker from `tests/fixtures/pages/`). Pages sends none of the nginx headers, so previews do not replace `validate`. Concurrency is per entry (GitHub keeps one pending run per group); writes serialize through the lease push. All entries share one origin: the tools' storage and the `tools-<tool>-*` service-worker caches are shared (a worker deletes the other entries' caches on activation). Keep the identifiers and the documented warning. `pages.yml` changes need no `ci.yml` filter entry; `scripts/`, `tests/*.mjs` and `tests/fixtures/pages/` are in the `site` filter.
