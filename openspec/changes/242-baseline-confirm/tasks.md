## 1. Confirm: read and try

- [ ] 1.1 Read the code, the page and the tests of Confirm and the shared modules that it uses
- [ ] 1.2 Try the cases where a document and the code disagree, with the real data and in a browser

## 2. Confirm: specs

- [ ] 2.1 `confirm-logs`
- [ ] 2.2 `confirm-entry`
- [ ] 2.3 `confirm-comments`
- [ ] 2.4 `confirm-persistence`
- [ ] 2.5 `confirm-export`
- [ ] 2.6 `confirm-print`
- [ ] 2.7 `confirm-location`
- [ ] 2.8 `confirm-map`

## 3. Confirm and Notfunk: spec

- [ ] 3.1 `location-lookup`; run the examples of the scenarios with the real data

## 4. Documents

- [ ] 4.1 Replace the rules in `tools/confirm/README.md` with links; keep the headings that other files name
- [ ] 4.2 Move the reasons to `openspec/specs/<capability>/design.md`
- [ ] 4.3 Link the specs in `tools/confirm/AGENTS.md` and `tools/shared/README.md`
- [ ] 4.4 List the conflicts in the proposal

## 5. Checks

- [ ] 5.1 Each requirement has one `Tests:` line; each named test file and title exists
- [ ] 5.2 Relative links and anchors of the specs and the README
- [ ] 5.3 `just test`, `just eval-location`; no change outside Markdown
- [ ] 5.4 `just spec-validate`, then archive the change
