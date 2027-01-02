#!/bin/bash
# gugblow.sh <out dir> <port> <resolution>: the blows the author saw, and his stone and run
S=/tmp/claude-0/s/094454384426/scratchpad; export PLAYWRIGHT_MODULE="$(cd /home/user/Seventy_Steps && node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"; cd /home/user/Seventy_Steps
node tools/impact_shots.mjs $1 --url http://127.0.0.1:$2 --frames 2,8,14,20,30,45,70 --cols 4 --bright 0 --resolution $3 --crop 0,0,1,1 him:gug:gug_talons:0 him:gug:gug_fists:0 him:gug:gug_stone:0
