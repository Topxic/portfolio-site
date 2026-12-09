#!/usr/bin/env bash
# Builds the site, serves it briefly and prints /cv/ to public/cv.pdf (also copied to dist/cv.pdf).
# Uses a headless Chromium-based browser over its debugging port; set CHROME_BIN to choose one.
set -euo pipefail
cd "$(dirname "$0")"

[ -d node_modules ] || npm ci

SITE_PORT="${CV_PORT:-4329}"
CDP_PORT="${CDP_PORT:-9333}"

BROWSER="${CHROME_BIN:-}"
if [ -z "$BROWSER" ]; then
  for b in chromium chromium-browser google-chrome google-chrome-stable brave brave-browser microsoft-edge; do
    if command -v "$b" >/dev/null; then BROWSER="$b"; break; fi
  done
fi
[ -n "$BROWSER" ] || { echo "No Chromium-based browser found; set CHROME_BIN." >&2; exit 1; }

CV_PDF=1 npm run build

PROFILE_DIR="$(mktemp -d)"
setsid python3 -m http.server "$SITE_PORT" --bind 127.0.0.1 --directory dist >/dev/null 2>&1 &
SERVER=$!
setsid "$BROWSER" --headless=new --user-data-dir="$PROFILE_DIR" --remote-debugging-port="$CDP_PORT" \
  --no-sandbox --disable-gpu about:blank >/dev/null 2>&1 &
CHROME=$!
# setsid gives each job its own process group, so wrappers and their children all stop together.
trap 'kill -- -"$SERVER" -"$CHROME" 2>/dev/null || true; rm -rf "$PROFILE_DIR"' EXIT

wait_for() { for _ in $(seq 60); do curl -sf "$1" >/dev/null && return 0; sleep 0.25; done; echo "Timed out waiting for $1" >&2; return 1; }
wait_for "http://127.0.0.1:$SITE_PORT/cv/"
wait_for "http://127.0.0.1:$CDP_PORT/json/version"

CDP_PORT="$CDP_PORT" CV_URL="http://127.0.0.1:$SITE_PORT/cv/" npm run cv
cp public/cv.pdf dist/cv.pdf
echo "CV written to $(pwd)/public/cv.pdf"
