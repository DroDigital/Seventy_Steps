#!/bin/bash
# shoot.sh <out name> <creature> [more args]: the turn, alone
S=/tmp/claude-0/s/094454384426/scratchpad
export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.js
mkdir -p $S/shots/$1
cd /home/user/Seventy_Steps && timeout 300 node tools/creature_shots.mjs $S/shots/$1 $2 turn --alone "${@:3}" > $S/shots/$1.log 2>&1 || tail -5 $S/shots/$1.log
