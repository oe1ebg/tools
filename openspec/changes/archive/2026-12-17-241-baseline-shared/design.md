## Context

Issue #241 asks for specs of the rules that more than one tool follows, and for a short "Invariants" section in `AGENTS.md`. The reasons for the behaviour itself go to the `design.md` of each capability; this file has only the decisions about the specs.

## Decisions

### Borders of the capabilities

A rule stands in one spec. Others link it.

| Fact | Owner |
| --- | --- |
| relative addresses, vendored files, single files, offline copy, chip, update, repair | `offline-bundle` |
| what "saved" means, IndexedDB and localStorage, names, versions of the data, deletion, the general rule for limits | `local-storage-recovery` |
| limits of a part and a set, chunks, completeness of a set | `backup-parts` |
| limits of one file, texts and merge rules of a restore | the tool: `confirm-persistence`, `notfunk-backup`, `adif-import`; Netlog: its README until #244 |
| which page may ask which server, security headers, frames | `network-policy` |
| trigger and limit of each request | `sota-requests`, `wavelog-import` |
| the `'` and the quotation marks in a cell | `csv-export` |
| columns, separators and encoding of a CSV | the specs of the tools |
| lists of callsigns, order, merged answer, search, dialog | `callsign-store` |
| what is in the list from Wavelog | `wavelog-import` |
| own places, their file, limits, search, dialog | `named-places` |
| addresses | `location-lookup` |
| structure, names, keyboard, contrast, touch, words, header | `accessible-ui` |
| panels, print colours, dates | `*-panels`, `print-colours`, `date-time-format`, as before |

### Rules for developers have no requirement

"Bootstrap first", the form of the modules, "no HTML from data" and the rebuild after new data are not visible to a user. They stay in `AGENTS.md` and `tools/shared/README.md`. Alternative: a spec for the build. Rejected: `openspec/config.yaml` wants behaviour that a user or a stored file can observe.

### `accessible-ui` says what is shown, not the target

"UX and accessibility" in `AGENTS.md` keeps all its rules as the target. The spec has only what the code or a test shows. Alternative: copy the targets as requirements. Rejected: the spec would then be wrong today.

### A case that is probably wrong is not a requirement

The Purpose of a spec names it as open, as in the earlier baselines. Alternative: write it as a SHALL. Rejected: a later correction would then look like a change of a rule that somebody wanted.

### Headings stay

The code, the tests and other documents name headings of `tools/shared/README.md` and `AGENTS.md`. The code does not change here, so the headings stay.

### Existing specs: deltas only for moved rules

Four requirements repeated a limit or named the README as the owner of a rule; they have a delta. A Purpose and a link at the end of a requirement are direct edits: a delta cannot change a Purpose, and the meaning of the requirement does not change.

## Each clause of the old "Invariants"

| Old clause | New place |
| --- | --- |
| **Offline and relative assets**: relative URLs inside the bundle, no host name or `/tools/`, no CDN or external fonts | `AGENTS.md` line; `offline-bundle`, "Relative addresses only", "No library from another server" |
| external links that a user opens are allowed | `AGENTS.md` line "Network"; `network-policy`, "Links to other sites" |
| only SOTA Alerts and the Wavelog import may make runtime network requests, documented as online-only | `AGENTS.md` line "Network"; `network-policy`, "Which pages may ask other servers" |
| the Wavelog import is a user-started import into the local callsign store | `wavelog-import`, "Requests only after a click" |
| Confirm, Notfunk and Netlog work offline, also from `file://` | `AGENTS.md` line; `offline-bundle`, "Three tools work offline after the first visit", "Single files" |
| **Bootstrap first**: layout, components and styling from Bootstrap 5.3; no own framework; custom code only for what it lacks, with a comment | `AGENTS.md` line; `tools/shared/README.md`, "Theme and CSS" |
| vendored, pinned, unmodified, with licence, relative URL, in the precache and the single files; never from a CDN | `AGENTS.md` line; `tools/shared/README.md`, "Theme and CSS"; `offline-bundle`, "No library from another server" |
| theme mapping in `bootstrap-theme.css`, outside the vendor directory | `tools/shared/README.md`, "Theme and CSS" |
| **Stable identifiers**: databases, settings, channels, globals, ADIF fields | `AGENTS.md` line (now also `sota-alerts-*`, locks and backup formats); `local-storage-recovery`, "Names that never change" |
| **Data preservation**: keep records, values, revisions, supported backups | `AGENTS.md` line; `local-storage-recovery`, "A new version keeps the data" |
| soft deletes | `AGENTS.md` line; `local-storage-recovery`, "A deletion can be undone" |
| versioned migrations | `AGENTS.md` line; `local-storage-recovery`, "A new version keeps the data" |
| a new limit needs a recovery path; oversized imports refused before a change | `AGENTS.md` line; `local-storage-recovery`, "A limit does not lock data out" |
| each tool's documented import transaction and recovery contracts | `AGENTS.md` line; the specs of the tools |
| **ISO dates and times**: formats, zone, no locale-dependent format, no visible native input, picker only supplies a value, stored formats stay | `AGENTS.md` line; `date-time-format` |
| **Browser floor** | `AGENTS.md` line; `accessible-ui`, "Browsers" |
| shared theme, no inline styles or handlers, no `innerHTML` with data | `AGENTS.md` line; `tools/shared/README.md`, "HTML & interop rules" |
| labelled controls, ARIA state, keyboard, focus | `AGENTS.md` line; `accessible-ui` |
| edit commits | `AGENTS.md` line; the specs of the tools |
| **Deployment headers**: policy per location, hashes, `'unsafe-inline'`, SOTA hosts, Wavelog | `AGENTS.md` line; `network-policy` |
| a change of an inline script or a SOTA host updates both examples and the test | `AGENTS.md` line; `network-policy`, "Inline scripts"; `tools/shared/README.md`, "HTML & interop rules" |
| **Generated data**: generated, in the bundle, in the single files and the precache hash | `AGENTS.md` line; `offline-bundle`, "Generated data belongs to the version" |
| new data needs a full rebuild | `AGENTS.md` line; `tools/shared/README.md`, "Data" |
| module rules of `scripts/single_file.py` | `AGENTS.md` line; `tools/shared/README.md`, "Rules" |
| four single files | `AGENTS.md` line; `offline-bundle`, "Single files" |

The paragraph "Confirm/Notfunk backup parts" keeps its label and its prohibitions. Its numbers, the rules for chunks and the German message are in `backup-parts`.

## Consequences

- A change of a shared rule needs a delta spec of its capability, and concerns each tool that uses it.
- Netlog has no own specs yet (#244). Its README stays valid for what the shared specs do not say.
