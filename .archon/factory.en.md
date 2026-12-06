# Factory (Archon)

[Deutsch](factory.de.md)

The factory changes GitHub issues into pull requests (PRs) that are ready for review. It uses [Archon](https://archon.diy/) and the SDLC pack that Archon contains. Archon runs on the owner's computer. The owner reviews and merges each PR. The factory never merges, never tags and never pushes to `main`.

## Sequence

1. The owner adds the label `archon-triage` to an issue.
2. Archon reads the issue (triage). It then plans the work, does an investigation or asks a question. It writes its questions on the issue.
3. The build round writes the change in its own worktree, from `main`. It runs the checks that `AGENTS.md` gives for the change. Then it opens a PR, does a review of the PR and corrects it.
4. When the round ends "ready", the workflow `tools-handoff` starts. It does these steps:
   - it waits for CI (the required check `ci-result`, all five browser projects) and for the GitHub Pages preview at `https://oe1ebg.github.io/tools/pr/<N>/`;
   - it opens the preview of each affected tool in Chromium and records errors;
   - it makes sure that ebirn-machine is the author of each commit and that GitHub shows the signature as "Verified";
   - it marks the PR "ready for review" only when all of these passed;
   - it writes a report on the PR: the preview link, the checks, the smoke test result and a list of manual tests.
5. The owner tests the preview, does a review of the PR and merges it (rebase merge).

## Progress on the issue

The issue shows the progress in two places:

- the labels of the SDLC pack show the triage result (for example `archon-ready`, `archon-plan`, `archon-blocked`, `archon-type-bug`, `archon-size-s`);
- one status comment of ebirn-machine and one `factory: …` label show the state of the work. The comment has a history with UTC times.

| Label | Meaning | Set by |
| --- | --- | --- |
| `factory: queued` | Triage passed. The issue waits for the build lane, because another build runs. | `tools-status`, after intake |
| `factory: building` | A build round works on the issue (plan, change, local checks, PR, CI). | `tools-status`, after intake, after a build pick, and after a round that continues |
| `factory: question` | The build stopped with a question for the owner. Answer it with `archon workflow attention`. | `tools-status`, after a build round |
| `factory: parked` | The build is parked until its reason is settled. | `tools-status`, after a build round |
| `factory: checking` | The PR is open. The factory waits for CI and the preview. | `tools-handoff` |
| `factory: ready for review` | All checks passed. The owner reviews and merges. | `tools-handoff` |
| `factory: not ready` | A check failed. The reasons are in the comment and in the report on the PR. | `tools-handoff` |

Archon has no event when a build round starts. Thus `tools-status` looks at the build lane itself (`archon workflow runs/items --json`):

- after intake (state `auto`), it waits up to 2 minutes for the issue's build. When the build starts, the label is `building`. Otherwise it is `queued`.
- after a build round ends `ready` (state `building`, no number), it waits up to 1 minute for the next build that the pick starts and sets `building` on that issue.
- after a build round ends `asked`, `parked` or `continue` (input `lane: "true"`), it sets the issue's state, then does the same check for the next build.

`tools-status` and `tools-handoff` only observe the issue (`observes: true`). Thus they never leave a "stopped" entry in `archon workflow attention`.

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
| Run the handoff again | `archon workflow run tools-handoff --input number=<N>` |
| Set the status by hand | `archon workflow run tools-status --input number=<N> --input state=<state>` |
| Check the workflow | `just workflow-test` (dry run, no AI, no network) |

## Setup on the computer (one time)

The repository contains only the project files. These steps change files outside the repository:

1. **Account.** ebirn-machine accepts the invitation to `oe1ebg/tools` (role "write"). The SSH signing key of the factory is a "signing key" of ebirn-machine on GitHub.
2. **Signing.** `FACTORY_SIGNING_CONFIG` in `~/.archon/.env` points to the identity file of the factory (`name`, `email`, `private_key`, `allowed_signers`). The hook `.archon/scripts/worktree-identity.sh` uses it in each run worktree. It does not change the owner's checkouts.
3. **Token.** All factories on the computer act on GitHub as ebirn-machine. Make a classic personal access token of ebirn-machine with the scopes `repo` (one of the repositories is private) and `workflow`. Without `workflow`, GitHub refuses the push of a build branch when `main` changed a file in `.github/workflows/` while the build ran, because the push then counts as a workflow change. Write it as `FACTORY_GH_TOKEN=<token>` into `~/.archon/.env` (mode 600). Then tell Archon's GitHub plugin to use it, in `~/.archon/config.yaml`:

   ```yaml
   forge:
     hosts:
       github.com:
         plugin: github
         token_env: FACTORY_GH_TOKEN
   ```

   The bash steps of this repository's workflows use the same token. The AI agents of a run push with Git: the hook `.archon/scripts/worktree-identity.sh` sets the credential helper `.archon/scripts/git-credential-factory.sh` in each run worktree, which gives the token for `github.com`. ebirn-machine needs the role "write" on each repository that has a factory. (Without `FACTORY_GH_TOKEN`, a `GH_TOKEN` in `.archon/.env` of the checkout is the fallback for this repository.)
4. **Project.** `archon project add <checkout>`. Install the browser tool that the review of the SDLC pack looks for: `npm install -g @playwright/cli@0.1.25` (command `playwright-cli`). Without it, the review cannot test the UI and asks the owner.
5. **Concurrency.** Add the resources to `~/.archon/config.yaml`:

   ```yaml
   concurrency:
     resources:
       "sdlc:github.com/oe1ebg/tools:build": 1
       "sdlc:github.com/oe1ebg/tools:intake": 2
   ```

6. **Bindings.** `archon pack bindings sdlc --repo github.com/oe1ebg/tools --labellers ebirn --only intake-labels,intake,build-after-intake,build-after-answer,build-queue,build-pick,build-pick-after-build`. Add the run-ended bindings with `archon trigger add <file>`. Add the label binding to the source `github-observe` in `~/.archon/sources/github.json`. Install the timer of `build-pick` with `archon trigger schedule install --config <file>`. Do not install a merge binding.
7. **Factory bindings.** Run-ended bindings start the workflows of this repository. Copy one of the run-ended files from step 6 for each line below, set the fields, and add the file with `archon trigger add`:

   | Run that ended | Outcome | Workflow | `launch.inputs` |
   | --- | --- | --- | --- |
   | `archon-build-queue` | `ready` | `tools-handoff` (isolation `worktree`) | none |
   | `archon-intake` | `deliver`, `plan`, `investigate`, `continue` (one file each) | `tools-status` | `{"state": "auto"}` |
   | `archon-build-queue` | `ready` | `tools-status` (a second file) | `{"state": "building"}`, no `number` mapping |
   | `archon-build-queue` | `continue` | `tools-status` | `{"state": "building", "lane": "true"}` |
   | `archon-build-queue` | `asked` | `tools-status` | `{"state": "question", "lane": "true"}` |
   | `archon-build-queue` | `parked` | `tools-status` | `{"state": "parked", "lane": "true"}` |

   `on.runEnded.inputs` passes `number`, `repo_host` and `repo_path` from the run that ended.
8. **Check.** `archon trigger check` shows no problems. `just workflow-test` passes.

The project files must be on `main` before step 6, because Archon reads the workflows and the pack settings from the default branch.
