#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; O=$S/runtime
export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
cd /home/user/test_copy
$S/work/slot.sh timeout 1000 node tools/impact_shots.mjs $O/cut_old_mb --url http://127.0.0.1:5176 --frames 8,20,40 --cols 3 cut:moon_beast:axe:heavy1:90 cut:gnoph_keh:axe:heavy1:90 > $O/cut_old_mb.log 2>&1
echo "$(date -u +%H:%M) cut_old_mb $? $(tail -n 1 $O/cut_old_mb.log | cut -c1-120)" >> $O/done.log
