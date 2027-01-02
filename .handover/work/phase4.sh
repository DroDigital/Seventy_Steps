#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; O=$S/runtime
export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
cd /home/user/Seventy_Steps
$S/work/slot3.sh timeout 1000 node tools/phase_shots.mjs $O/phase_new3 --url http://127.0.0.1:5177 --jobs 1 bokrug hypnos > $O/phase_new3.log 2>&1
echo "$(date -u +%H:%M) phase_new3 $? $(tail -n 1 $O/phase_new3.log | cut -c1-120)" >> $O/done.log
