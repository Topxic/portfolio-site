#!/usr/bin/env bash
# Builds the site and serves the production build locally.
#   ./run-site.sh          build + preview on http://localhost:4321
#   ./run-site.sh --dev    hot-reloading dev server instead
# Demos are copied from ../showcases/build/web-release when that build exists.
# If public/cv.pdf is missing, run ./build-cv.sh first so "Download CV" works.
set -euo pipefail
cd "$(dirname "$0")"

[ -d node_modules ] || npm ci

if [ -d ../showcases/build/web-release ]; then
  npm run sync-demos
else
  echo "note: ../showcases/build/web-release not found, using the demos already in public/demos"
fi
[ -f public/cv.pdf ] || echo "note: public/cv.pdf missing, run ./build-cv.sh to create it"

if [ "${1:-}" = "--dev" ]; then
  exec npx astro dev
fi
npm run build
exec npx astro preview
