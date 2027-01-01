Propagation models of the SOTA Alerts path check, compiled to WebAssembly.

itm.js, itm.wasm    NTIA Irregular Terrain Model (https://github.com/NTIA/itm, commit 62168e686e8a)
p1812.js, p1812.wasm  ITU-R P.1812 from crc-covlib (https://github.com/ic-crc/crc-covlib, commit 62e7b871e28d)
LICENSE-*.txt       licence texts of the two sources

Built by scripts/build_propagation.sh with emscripten (emsdk 7.0.5, docker.io/emscripten/emsdk image pinned in the script).
The .js files are emscripten ES-module glue and load their .wasm file by a relative URL.
Sources, flags and rebuild steps: third_party/propagation/README.md.
