#!/usr/bin/env bash
set -euo pipefail

# This project is a dependency-free static app; Three.js is loaded from its CDN.
# Build a self-contained static directory without placing artifacts in worker temp.
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be an integer from 1 to 65535 (got: $PORT)." >&2
  exit 1
fi
export PORT
BUILD_DIR="$PROJECT_DIR/dist"
RUNNER_TEMP="${RUNNER_TEMP:-/home/runner/work/_temp}"

/usr/bin/time -p mkdir -p "$BUILD_DIR"
/usr/bin/time -p cp "$PROJECT_DIR/index.html" "$PROJECT_DIR/styles.css" "$PROJECT_DIR/game.js" "$BUILD_DIR/"
/usr/bin/time -p mkdir -p "$RUNNER_TEMP/omgithub-web"
/usr/bin/time -p node - "$PROJECT_DIR" "$BUILD_DIR" "$RUNNER_TEMP/omgithub-web/deployment-output.json" <<'NODE'
const fs = require('node:fs')
const path = require('node:path')
const [project, directory, output] = process.argv.slice(2).map(value => path.resolve(value))
fs.writeFileSync(output, JSON.stringify({ project, directory }, null, 2) + '\n')
NODE

# python3's standard-library HTTP server is the only serving dependency.
cd "$BUILD_DIR"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
