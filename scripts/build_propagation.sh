#!/bin/sh
# Builds the two propagation modules (NTIA ITM, ITU-R P.1812) to WebAssembly with emscripten
# in a container (docker if installed, else podman). Not part of `just build`: the outputs are
# committed. Details: third_party/propagation/README.md.
set -eu
cd "$(dirname "$0")/.."
IMAGE=docker.io/emscripten/emsdk:7.0.5@sha256:b65cf3fb6a6737d45401458342164e1e5a1f20b5917bc4dc6c445bae6a0f10c1
if command -v docker >/dev/null 2>&1; then CT=docker
elif command -v podman >/dev/null 2>&1; then CT=podman
else echo "build_propagation.sh: needs docker or podman" >&2; exit 1; fi
OUT=tools/sota-alerts/vendor/propagation
mkdir -p "$OUT"
# The ITM sources include "..\include\itm.h" (Windows path): build from a patched copy inside the
# container, so third_party/ stays unchanged. -fdeclspec: itm.h uses __declspec(dllexport) always.
# The glue is an ES module named .js (servers may lack a MIME type for .mjs); it finds its .wasm
# by the relative URL of the same base name.
$CT run --rm -v "$PWD":/src:Z -w /src "$IMAGE" sh -c '
  set -eu
  T=third_party/propagation
  FLAGS="-O2 -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web,worker,node -sDYNAMIC_EXECUTION=0 -sALLOW_MEMORY_GROWTH"
  rm -rf /tmp/b && mkdir -p /tmp/b && cp -r $T/itm/src $T/itm/include /tmp/b/ &&
  sed -i "s#\\\\#/#g" /tmp/b/src/*.cpp &&
  em++ /tmp/b/src/*.cpp -I/tmp/b/include -fdeclspec $FLAGS \
    -sEXPORTED_FUNCTIONS=_ITM_P2P_TLS_Ex,_malloc,_free -sEXPORTED_RUNTIME_METHODS=HEAPF64,HEAP32 \
    -o '"$OUT"'/itm.js &&
  C=$T/crc-covlib
  em++ $T/p1812-wrapper.cpp $C/ITURP_1812.cpp $C/ITURP_452_1812_common.cpp $C/ITURP_2001.cpp $C/ITURP_DigitalMaps.cpp \
    -I$C -std=c++17 $FLAGS \
    -sEXPORTED_FUNCTIONS=_p1812_basic_loss,_malloc,_free -sEXPORTED_RUNTIME_METHODS=HEAPF64 \
    -o '"$OUT"'/p1812.js'
