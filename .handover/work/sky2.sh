#!/bin/bash
# the mi-go over Vermont, twice, in the new game and in the old
S=/tmp/claude-0/s/094454384426/scratchpad; O=$S/runtime
export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
cd /home/user/Seventy_Steps
for p in "new 5177" "old 5176"; do set -- $p; mkdir -p $O/sky2_$1
$S/work/slot3.sh timeout 1000 node tools/life_shots.mjs $O/sky2_$1 --url http://127.0.0.1:$2 --frames 4 sky:vermont:250:250:mi_go sky:yuggoth:250:250:mi_go sky:vermont:270:240:mi_go > $O/sky2_$1.log 2>&1
echo "$(date -u +%H:%M) sky2_$1 $? $(tail -n 1 $O/sky2_$1.log | cut -c1-120)" >> $O/done.log; done
