## ADDED Requirements

### Requirement: WebAssembly only for SOTA Alerts

The policy of `sota-alerts/` in `deploy/nginx.conf.example` and `deploy/htaccess.example` SHALL permit WebAssembly from the own address with `'wasm-unsafe-eval'`, for the path check. No other page SHALL permit it, and no page SHALL permit `'unsafe-eval'`. The server SHALL send `application/wasm` for `.wasm` files.

Tests: `tests/deploy-headers.test.mjs` ("only the SOTA Alerts policy has …"); `tests/e2e/deploy.spec.mjs` ("security headers on pages, assets and errors").

#### Scenario: WebAssembly of the path check

- **WHEN** SOTA Alerts runs the path check on a server that uses one of the examples
- **THEN** the browser compiles the `.wasm` files from the own address, under `sota-alerts/`
- **AND** only the policy of `sota-alerts/` has `'wasm-unsafe-eval'`

#### Scenario: Other pages

- **WHEN** a page of Confirm, Notfunk, Netlog, the ADIF editor or the Wavelog import loads
- **THEN** its policy has neither `'wasm-unsafe-eval'` nor `'unsafe-eval'`
