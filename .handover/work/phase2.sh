#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; O=$S/runtime
export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
cd /home/user/Seventy_Steps
$S/work/slot3.sh timeout 1000 node tools/phase_shots.mjs $O/phase_new2 --url http://127.0.0.1:5177 --jobs 1 bokrug hypnos umr_at_tawil > $O/phase_new2.log 2>&1
echo "$(date -u +%H:%M) phase_new2 $? $(tail -n 1 $O/phase_new2.log | cut -c1-120)" >> $O/done.log
$S/work/slot3.sh timeout 1000 node tools/phase_shots.mjs $O/phase_old --url http://127.0.0.1:5176 --jobs 1 bokrug hypnos umr_at_tawil > $O/phase_old.log 2>&1
echo "$(date -u +%H:%M) phase_old $? $(tail -n 1 $O/phase_old.log | cut -c1-120)" >> $O/done.log
