#!/bin/sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Install Node.js 20 or later from https://nodejs.org/"; exit 1; }
exec node tools/start.cjs --open
