## 1. Shared specs

- [x] 1.1 `offline-bundle`: compare with `offline.js`, `sw-core.js`, the manifests, `scripts/offline_tool.py` and their tests
- [x] 1.2 `local-storage-recovery`: compare with `storage.js`, `storageui.js`, the schemas and the settings of each tool
- [x] 1.3 `backup-parts`: compare with `backup-parts.js` and the export and restore of Confirm and Notfunk
- [x] 1.4 `network-policy`: compare with each request in the code and with both examples in `deploy/`
- [x] 1.5 `callsign-store`, `named-places`, `csv-export`: compare with the modules and the dialogs; try the examples in Node
- [x] 1.6 `accessible-ui`: only what the code or a test shows
- [x] 1.7 Try conflict 1 in Node, with the same steps for the place lists

## 2. Confirm, Notfunk, Wavelog import

- [x] 2.1 Four changed requirements: link `csv-export` and `backup-parts`
- [x] 2.2 Links in the Purpose, in other requirements and in `design.md` of the existing specs

## 3. Documents

- [x] 3.1 Move the reasons to `openspec/specs/<capability>/design.md`
- [x] 3.2 `AGENTS.md`: one line for each invariant; compare each clause with the table in `design.md`
- [x] 3.3 `tools/shared/README.md`, the README and `AGENTS.md` of the tools, the root `README.md`: links in place of rules; keep the headings that code and documents name
- [x] 3.4 List the conflicts in the proposal

## 4. Checks

- [x] 4.1 Each requirement has one `Tests:` line; each named test file and title exists
- [x] 4.2 Relative links of the changed documents; headings that the code names
- [x] 4.3 `just test`; no change outside Markdown
- [x] 4.4 `just spec-validate`, then archive the change and write the Purpose of each new spec
