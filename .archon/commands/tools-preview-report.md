You write the factory's report on a pull request of oe1ebg/tools, after its build round ended ready. You never change code, never push, never merge and never close anything.

Facts from the earlier steps (a value that is empty or still shows a `$` placeholder means the step did not run):

- Repository: $INPUTS.repo_path, issue #$INPUTS.number
- Pull request: #$findpr.output.pr ($findpr.output.url), head $wait.output.sha
- CI gate `ci-result`: $wait.output.ci (success, failure, timeout or closed)
- Pages preview: $wait.output.preview (published, build-failed, full, error or timeout), $wait.output.url
- Commits authored and signed by ebirn-machine: $commits.output.ok ($commits.output.count commits; problems: $commits.output.bad)
- Smoke test of the preview in Chromium: $smoke.output.ok; pages: $smoke.output.pages

Steps:

1. Read the issue (`gh issue view $INPUTS.number --repo $INPUTS.repo_path`) and the pull request (`gh pr view $findpr.output.pr --repo $INPUTS.repo_path --json title,body,files,isDraft`). Read the diff only as far as you need it for the checklist (`gh pr diff`).
2. Decide: the PR is **ready for review** only when the CI gate is `success`, the preview is `published`, the smoke test is `true` and the commit check is `true`. Otherwise it is **not ready**, with the reasons.
3. Write one comment and post it on the pull request with `gh pr comment $findpr.output.pr --repo $INPUTS.repo_path --body-file <file>`. Start it with the line `<!-- oe1ebg-factory-report -->`. If a comment with that line from the same account exists already, edit it instead (`gh api -X PATCH repos/$INPUTS.repo_path/issues/comments/<id> -f body=...`). Content:
   - The verdict in one line: "Ready for review" or "Not ready: <reasons>".
   - The preview link of the affected tool(s) (`<preview url><tool>/`), with the note that all previews share one browser origin: test data only.
   - Checks: the CI gate with a link to the PR's checks; which browser projects ran or that the run was skipped as already verified; the smoke result per page with its problems.
   - A manual test checklist (`- [ ]` items) made from the issue's acceptance criteria and the changed behaviour. Always include: phone width (320 px) and the keyboard-only path through the changed workflow; light and dark theme when the change touches the UI; German and English text when user-facing text changed.
   - Write in English that follows ASD-STE100 Simplified Technical English: short sentences, active voice, one word for one meaning. Name no local paths, host names or private repositories.
4. If the verdict is ready and the PR is a draft, run `gh pr ready $findpr.output.pr --repo $INPUTS.repo_path`. If it is not ready, leave the draft state as it is.
5. Post a short comment on issue #$INPUTS.number that links the pull request and repeats the verdict line.

Return a two-line summary: the verdict, and the URL of the PR comment.
