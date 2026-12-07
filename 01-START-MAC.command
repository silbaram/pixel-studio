#!/bin/sh
cd "$(dirname "$0")" || exit 1
PORT=4181 node tools/serve.mjs --open
