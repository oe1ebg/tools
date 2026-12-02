# Factory (Archon)

[Deutsch](factory.de.md)

The factory changes GitHub issues into pull requests (PRs) that are ready for review. It uses [Archon](https://archon.diy/) and the SDLC pack that Archon contains. Archon runs on the owner's computer. The owner reviews and merges each PR. The factory never merges, never tags and never pushes to `main`.

## Sequence

1. The owner adds the label `archon-triage` to an issue.
2. Archon reads the issue (triage). It then plans the work, does an investigation or asks a question. It writes its questions on the issue.
3. The build round writes the change in its own worktree, from `main`. It runs the checks that `AGENTS.md` gives for the change. Then it opens a PR, does a review of the PR and corrects it.
4. When the round ends "ready", the workflow `tools-preview` starts:
   - it waits for CI (the required check `ci-result`, all five browser projects) and for the GitHub Pages preview at `https://oe1ebg.github.io/tools/pr/<N>/`;
   - it opens the preview of each affected tool in Chromium and records errors;
   - it makes sure that ebirn-machine is the author of each commit and that GitHub shows the signature as "Verified";
   - it writes a report on the PR and on the issue: the preview link, the checks, the smoke test result and a list of manual tests.
   It marks the PR "ready for review" only when all of these passed.
5. The owner tests the preview, does a review of the PR and merges it (rebase merge).

## Rules

- The account **ebirn-machine** writes and signs the commits, pushes the branches and opens the PRs. It has the "write" role. The ruleset of `main` does not let it push to `main`.
- The owner (admin) can bypass the ruleset. Factory PRs go into `main` only through a PR, with the check `ci-result` green.
- One build round runs at a time. Do not keep more than three factory PRs open at the same time. The Pages site has space for approximately 13 previews.
- The pack settings are in `.archon/packs/sdlc.yaml`. The merge lane is `manual`. A change to `.archon/`, `.github/`, `deploy/` or to the generated data needs the owner's approval on the PR.
- The rules for each round are in `AGENTS.md` and in `.archon/sdlc/policy/`. A change to user text changes the German and the English text. English text follows ASD-STE100 Simplified Technical English.

## Operation

| Task | Command |
| --- | --- |
| Start a run for an issue | Add the label `archon-triage` (as the owner) |
| See the runs | `archon workflow status`, `archon workflow items` |
| Answer a question | `archon workflow attention`, then `archon workflow answer <run-id> --occurrence <id>` |
| Stop the run of an issue | `archon workflow cancel --item issue-<N>` |
| Stop all work on an issue | `archon workflow end --item issue-<N> -- <reason>` |
| Stop all new runs | `archon hold set` (start again: `archon hold lift`) |
| Run the report again | `archon workflow run tools-preview --input number=<N>` |
| Check the workflow | `just workflow-test` (dry run, no AI, no network) |

## Setup on the computer (one time)

The repository contains only the project files. These steps change files outside the repository:

1. **Account.** ebirn-machine accepts the invitation to `oe1ebg/tools` (role "write"). The SSH signing key of the factory is a "signing key" of ebirn-machine on GitHub.
2. **Signing.** `FACTORY_SIGNING_CONFIG` in `~/.archon/.env` points to the identity file of the factory (`name`, `email`, `private_key`, `allowed_signers`). The hook `.archon/scripts/worktree-identity.sh` uses it in each run worktree. It does not change the owner's checkouts.
3. **Token.** A classic personal access token of ebirn-machine with only the scope `public_repo`. Write it as `GH_TOKEN=<token>` into `.archon/.env` of the checkout (Git ignores this file). Set the file mode to 600. `gh` and the Git credential helper of `gh` then act as ebirn-machine in the runs.
4. **Project.** `archon project add <checkout>`.
5. **Concurrency.** Add the resources to `~/.archon/config.yaml`:

   ```yaml
   concurrency:
     resources:
       "sdlc:github.com/oe1ebg/tools:build": 1
       "sdlc:github.com/oe1ebg/tools:intake": 2
   ```

6. **Bindings.** `archon pack bindings sdlc --repo github.com/oe1ebg/tools --labellers ebirn --only intake-labels,intake,build-after-intake,build-after-answer,build-queue,build-pick,build-pick-after-build`. Add the run-ended bindings with `archon trigger add <file>`. Add the label binding to the source `github-observe` in `~/.archon/sources/github.json`. Install the timer of `build-pick` with `archon trigger schedule install --config <file>`. Do not install a merge binding.
7. **Preview binding.** A run-ended binding starts `tools-preview` when `archon-build-queue` ends with `ready`. Copy one of the run-ended files from step 6, set `launch.workflowName` to `tools-preview`, `launch.isolation.kind` to `worktree`, `on.runEnded.workflowName` to `archon-build-queue` and `on.runEnded.outcome` to `ready`. Then add it with `archon trigger add`.
8. **Check.** `archon trigger check` shows no problems. `just workflow-test` passes.

The project files must be on `main` before step 6, because Archon reads the workflows and the pack settings from the default branch.
