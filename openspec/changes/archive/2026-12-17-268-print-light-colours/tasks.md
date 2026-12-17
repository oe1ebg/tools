## 1. Shared

- [x] 1.1 `tokens.css`: the dark set in `@media screen`
- [x] 1.2 `tools/shared/README.md`, "Theme and CSS": the rule for dark colour sets and print

## 2. Tools

- [x] 2.1 SOTA Alerts: its dark colours in `@media screen`
- [x] 2.2 Netlog: the dark colours of the roster report in `@media screen`
- [x] 2.3 Notfunk: remove `color-scheme` from the print styles

## 3. Tests

- [x] 3.1 "Net report from the dark theme", "Report with notes", "Report without notes", "After a print from the dark theme" (`tests/e2e/netlog.spec.mjs`, "report: prints the same readable colours …")
- [x] 3.2 "Page of a tool from the dark theme" (`tests/e2e/header-layout.spec.mjs`, "…; prints in the light colours"); by hand as a PDF from Chromium: Wavelog import, SOTA Alerts and a manual
- [x] 3.3 By hand as a PDF from Chromium, dark theme: the report, served and from `netlog-offline.html`

## 4. Checks

- [x] 4.1 `just test`, `just build`, `just vnu`
- [x] 4.2 Playwright for all tools
- [x] 4.3 `just spec-validate`, then archive the change
