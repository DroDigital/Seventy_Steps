#!/bin/bash
# run.sh file.ts : bundle and run in node
K=$S/wt/kit
f=$1; shift
$K/node_modules/.bin/rolldown $f --platform node --format esm --file $S/kitwork/out.mjs --log-level warn >/dev/null && node $S/kitwork/out.mjs "$@"
