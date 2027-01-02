#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; O=$S/runtime
export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
cd /home/user/Seventy_Steps
$S/work/slot3.sh timeout 1000 node tools/menu_shots.mjs $O/menus2 --jobs 1 journal_beasts journal_horror journal_shy > $O/menus2.log 2>&1
echo "$(date -u +%H:%M) menus2 $? $(tail -n 1 $O/menus2.log | cut -c1-120)" >> $O/done.log
