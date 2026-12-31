# Propagation models (third party)

Sources of the two models that the SOTA Alerts path check runs as WebAssembly in the browser. The files here are unchanged copies.

| Folder | Model | Upstream | Commit | Licence |
| --- | --- | --- | --- | --- |
| `itm/` (`src/`, `include/`) | NTIA Irregular Terrain Model 1.3 | https://github.com/NTIA/itm | `62168e686e8af4a234cf3f8067d80b543a5d52ef` | NTIA release text plus MIT (`itm/LICENSE.md`) |
| `crc-covlib/` (8 files) | ITU-R P.1812 as in crc-covlib | https://github.com/ic-crc/crc-covlib | `62e7b871e28db6aaa93ab2e3864d9f89dd147a68` | MIT, CRC Canada (`crc-covlib/LICENSE.txt`) |
| `p1812-wrapper.cpp` | Our C entry point for P.1812 | this repository | | same as the repository |

The wrapper always passes ΔN and N0. The ITU digital maps (ITU copyright) are not bundled and never read.

## Rebuild

Run `scripts/build_propagation.sh`. It needs docker or podman and builds in the pinned `emscripten/emsdk` image. The script writes `itm.js`, `itm.wasm`, `p1812.js` and `p1812.wasm` to `tools/sota-alerts/vendor/propagation/`, and the outputs stay committed. `just build` does not run it.

Rebuild only to change a source here, the wrapper, the flags or the emsdk image. Then run `node --test tests/sota-propagation.test.mjs`. It checks the committed binaries against the reference data of NTIA (`p2p.csv`, `pfls.csv`) and of the P.1812 validation profiles in `tests/fixtures/propagation/`.

Two workarounds keep the sources unchanged:

1. The ITM sources include `"..\include\itm.h"` with a backslash. The script copies them inside the container and replaces the backslashes there.
2. `itm.h` uses `__declspec(dllexport)` always. The build passes `-fdeclspec`.

The licence texts that ship with the binaries are in `tools/sota-alerts/vendor/propagation/`.
