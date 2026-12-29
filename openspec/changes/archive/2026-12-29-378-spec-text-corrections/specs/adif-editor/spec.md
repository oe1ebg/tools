## MODIFIED Requirements

### Requirement: The editor works without a network

After the page is loaded, all functions SHALL work without a network. The single file `adif-editor.html` SHALL have all functions when it is opened from a disk (`file://`) and when another page shows it in a frame.

Tests: `tests/e2e/adif.spec.mjs` ("the loaded page …"); `tests/e2e/offline.spec.mjs` ("adif-editor.html runs …", "saved ADIF editor …"); `tests/e2e/deploy.spec.mjs` ("adif-editor.html can be embedded …").

#### Scenario: Single file on a computer without internet

- **WHEN** the operator opens the saved `adif-editor.html` from a disk and adds a log
- **THEN** the log loads, is checked, can be changed and is saved as ADI and ADX

#### Scenario: Load the page again without a network

- **WHEN** the operator loads the page on the web server again without a network
- **THEN** the page does not open, because the editor has no service worker
- **AND** the saved `adif-editor.html` still opens from a disk
