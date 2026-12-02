# Triage policy

The additions of oe1ebg/tools to the SDLC pack's default triage policy. Triage
reads the default first and this file after it.

- **Scope.** The repository holds browser tools for radio amateurs (Confirm,
  Notfunk, Netlog, ADIF editor, SOTA Alerts). The rules are in
  [`AGENTS.md`](../../../AGENTS.md) and the nested `AGENTS.md` of each tool.
  Netlog's specification is issue #68.
- **Not for a run.** Releases and tags, data refreshes (`just refresh-*`,
  `just build-adif-spec`), changes to `deploy/` headers or CI workflows, and
  anything that needs real personal data wait for a maintainer.
- **Provisional formats.** The Notfunk form format is provisional: an item
  that changes it waits for a maintainer.
- **Language.** User-facing text exists in German (de-AT) and English. An item
  that adds or changes it needs both; the English follows ASD-STE100 Simplified
  Technical English.
