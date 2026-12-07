#!/bin/sh
cd "$(dirname "$0")/studio-v05" || exit 1
PORT=4181 node tools/serve.mjs --open
