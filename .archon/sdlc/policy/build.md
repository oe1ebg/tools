# Build queue policy

The additions of oe1ebg/tools to the SDLC pack's default build policy. The queue
reads the default first and this file after it.

- **Read first.** `AGENTS.md`, then the documents its table "Read before
  changing an area" names for the area of the change.
- **Validation.** Choose the checks with the "Verification" table of
  `AGENTS.md`: `just test` (or `just test-file <name>`) for JavaScript logic;
  `just stage` and `just e2e-run --project=chromium <spec>` for UI behaviour;
  `just build` and `just vnu` for HTML, CSS, inline scripts or CSP. Local
  Firefox does not start on this machine: CI runs Firefox, WebKit and the two
  phone projects. CI (`ci.yml`, required check `ci-result`) is the full
  validation.
- **Rules a change never breaks.** The invariants of `AGENTS.md`: offline and
  relative assets, stable identifiers, data preservation with versioned
  migrations, ISO dates and times, the browser floor, the HTML and interop
  rules, the CSP of `deploy/`, the single-file bundle rules. Add a regression
  test for every bug fixed.
- **Language.** A change to user-facing text (UI strings in `lang-de.js` and
  `lang-en.js`, help, manuals) changes German and English. The English follows
  ASD-STE100 Simplified Technical English: short sentences, active voice, one
  word for one meaning. Docs that exist in one language only stay so, unless
  the item asks for both.
- **Commits and branches.** Conventional Commits; the body names the issue
  (`Fixes #N`). Each item gets its own branch from `main`; factory PRs are not
  stacked. Never force-push a branch a maintainer has reviewed. Commits are
  authored and signed as ebirn-machine: the worktree's git config sets this
  (`.archon/scripts/worktree-identity.sh`). Do not change git config and do
  not pass identity or signing flags.
- **Public repository.** No local paths, host names, private repositories or
  tokens in code, commits, PRs or comments.
- **Done is a ready pull request.** The queue never merges and never tags:
  merging is the owner's step. After the round, the `tools-handoff` workflow
  waits for CI and the Pages preview and reports on the PR. The factory
  status on the issue (a sticky comment and one `factory: …` label) is
  written by the `tools-status` and `tools-handoff` workflows; a round does
  not write it.
