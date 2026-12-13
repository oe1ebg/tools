# Factory (Archon Software Factory)

[Deutsch](factory.de.md)

The factory changes GitHub issues into pull requests (PRs). It is the Archon Software Factory with the `site` profile of radio-cps-factory. It runs on the owner's computer. The descriptor [`.archon/factory.json`](../.archon/factory.json) is the only factory file in the repository, next to `AGENTS.md`.

## Sequence

1. The owner puts an issue in the factory's order (label binding of the host).
2. The factory plans the work, builds it in its own worktree from `main`, runs the checks of `AGENTS.md` and opens a PR from its GitHub App. It records the PR on the issue. A change of behaviour goes through the OpenSpec cycle of `AGENTS.md`, "Specifications (OpenSpec)": the PR contains the archived change in `openspec/changes/archive/` and the updated specs in `openspec/specs/`. Review the spec diff together with the code.
3. The factory waits for the required check `ci-result` (all five browser projects). The browser tests are also the smoke test of the Pages preview (`https://oe1ebg.github.io/tools/pr/<N>/`); `pages.yml` posts the preview link.
4. The factory reports on the PR, with a list of manual tests.
5. The owner tests the preview and reviews the PR. `land_gate` is `shadow`: the factory judges and asks, and the owner merges through the merge queue (rebase). The factory never tags and never pushes to `main`.

**Target (later, not in force):** factory PRs land as merge commits through the merge queue. The queue method changes from rebase to merge commits. The factory enqueues the PR itself once radio-cps-factory #368 works. Then `land_gate` moves to `policy`: the owner's approving review is the decision, and the factory merges. The ruleset stays as it is until then.

## Progress

The label `factory: in work` is on the issue while the factory works on it. Questions show in `archon workflow attention`.

## Rules

- The `main` ruleset requires a PR and the check `ci-result`. Do not keep more than three factory PRs open at the same time; the Pages site has space for approximately 13 previews.
- A change to `.archon/`, `.github/`, `AGENTS.md`, `deploy/` or Docker files needs the owner's approval (profile). The generated data (`tools/shared/data/`, `tools/sota-alerts/data/`, `data-src/`) has no such protection; the owner's review is the check.
- The rules of each run are in `AGENTS.md`. A change to user text changes the German and the English text. English text follows ASD-STE100 Simplified Technical English.

## Operation

| Task | Command |
| --- | --- |
| See the runs | `archon workflow status`, `archon workflow items` |
| Answer a question | `archon workflow attention`, then `archon workflow answer <run-id> --occurrence <id>` |
| Stop the run of an issue | `archon workflow cancel --item issue-<N>` |
| Stop all new runs | `archon hold set` (start again: `archon hold lift`) |
| Show the bindings | `tools/factory_bindings.py --owner oe1ebg` in radio-cps-factory (plan; `--apply` writes) |

## Setup on the computer (one time, after the descriptor is on `main`)

1. Remove the old SDLC bindings of tools: `~/.archon/triggers/sdlc-oe1ebg-tools-*`, `tools-handoff-*`, `tools-status-*`; the `archon-triage` label binding in `~/.archon/sources/github.json`; the build-pick timer; the symlink `~/.archon/workflows/oe1ebg-tools`; the concurrency entries `sdlc:…tools…` and `tools:*` in `~/.archon/config.yaml`.
2. Identity: add to the checkout's `.git/config` an `includeIf "onbranch:archon/**"` that points to the machine gitconfig (name, email, signing key of the automation identity), as in radio-cps-factory.
3. Create the labels `factory` and `factory: in work` in the repository.
4. Optional branch rule: required signed commits (the ruleset has none today). Check that the merge queue still works before you add it.
5. Run the bindings plan; it must show `oe1ebg/tools` with profile `site` and no refusal. Then `--apply`, and order a first issue.
