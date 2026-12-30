#!/bin/bash
# vs.sh <out name> <args...>: a sheet from the bench of the transition
export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
S=/tmp/claude-0/s/063095132402/scratchpad
cd /home/user/Seventy_Steps
out=$1; shift
timeout 280 node tools/veil_shots.mjs $S/veil/$out.png --frames $S/frames "$@" 2>&1 | tail -20
