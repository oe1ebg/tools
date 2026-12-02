# UI check policy

The additions of oe1ebg/tools to the SDLC pack's default UI check policy. The
reviewer reads the default first and this file after it.

- **Browser tool.** `playwright-cli` is installed on the factory host. Use it as
  the default policy says. Keep its session files in `$ARTIFACTS_DIR` (run it
  from there, or pass paths there), never in the checkout.
- **Start the tools.** In the scratch worktree: `just build` (the first time;
  it needs the network for data downloads) or `just stage` (after source
  changes, when the offline bundles exist). Then serve the bundle on an unused
  port: `python3 tests/e2e/serve.py site <port>`. The tools are at
  `http://127.0.0.1:<port>/tools/<tool>/` (confirm, notfunk, netlog, adif,
  sota-alerts, wavelog-import). Never use port 8000: the owner's `just serve`
  and `just e2e-run` use it.
- **Test data.** Restore the realistic backups from `examples/backups/`
  (`<tool>-full.json`, `<tool>-example.json`) through the tool's own restore
  (Wiederherstellen) in a fresh browser profile. Never use the owner's data.
- **What to check**, as `AGENTS.md`, "UX and accessibility", says, for the
  views the change touches: the changed workflow with the keyboard only;
  320 px width and 200 % zoom; light and dark theme; German and English UI
  text; dates in ISO `YYYY-MM-DD` and times in 24 h with the zone.
- **Online-only tools.** SOTA Alerts and the Wavelog import talk to other
  hosts. Do not exercise those requests; check the offline parts only.
- **Evidence.** Put screenshots and notes in `$ARTIFACTS_DIR`. The Pages
  preview of the PR (`https://oe1ebg.github.io/tools/pr/<N>/`) shows the head
  commit after CI; the tools-handoff workflow smoke-tests it.
