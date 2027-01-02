#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; export PLAYWRIGHT_MODULE="$(cd /home/user/Seventy_Steps; node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
J="$(cat $S/work/gk_jobs.txt)"
MODELS=$S/worn timeout 1500 $S/work/slot.sh node $S/work/rows.mjs $S/shots/gk/new gnoph_keh rows "$J" --alone --scale 1.6 --zoom 1 --dist 5.4 --url http://127.0.0.1:5175 > $S/work/logs/gk_rows_new.log 2>&1
timeout 1500 $S/work/slot.sh node $S/work/rows.mjs $S/shots/gk/old gnoph_keh rows "$J" --alone --scale 1.6 --zoom 1 --dist 5.4 --url http://127.0.0.1:5174 > $S/work/logs/gk_rows_old.log 2>&1
