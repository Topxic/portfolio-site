#!/usr/bin/env bash
# Puts the test page and the pinned colmap-wasm package into dist/, ready to serve as static files.
set -euo pipefail
cd "$(dirname "$0")"
npm ci --ignore-scripts
rm -rf dist
cp -r page dist
mkdir dist/colmap
cp -r node_modules/colmap-wasm/{dist,wasm,LICENSE,THIRD_PARTY_NOTICES.md} dist/colmap/
cp -r dist/colmap dist/make/splat.make/colmap
cp -r dist/colmap dist/bench/splat.make/colmap
