#!/bin/bash
# usage: fall_pair.sh <name>: photographs the fall at four moments and lays them out
S=/tmp/claude-0/s/063095132402/scratchpad
cd /home/user/Seventy_Steps
export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
rm -rf $S/after/$1; curl -s -o /dev/null http://localhost:5173/src/render/deep/water.ts; sleep 1
for i in 1 2 3; do timeout 100 node tools/title_shots.mjs $S/after/$1 --saved --takes 2 --world 3 sink:1.1 sink:1.5 down:0.1 down:0.5 > $S/after/$1.log 2>&1 && break; done
tail -1 $S/after/$1.log | cut -c1-200
cd $S/after/$1 && montage *.png -tile 2x -geometry 1280x+4+4 -background '#222' ../$1.png
