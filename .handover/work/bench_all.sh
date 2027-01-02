#!/bin/bash
# the same fights in the old game (5176) and the new (5177), one after the other, on a quiet machine: first the everyday foes, then the finest bodies, then the great ones' places counted
S=/tmp/claude-0/s/094454384426/scratchpad; cd /home/user/Seventy_Steps; export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"; L=$S/work/logs/bench.log
run() { echo "== $(date -u +%T) $1 $2 : ${@:3}" >> $L; timeout 700 node tools/fight_bench.mjs --url http://127.0.0.1:$2 --software "${@:3}" >> $L 2>&1; }
for round in 1 2; do
  for side in "old 5176" "new 5177"; do run $side --foes 12 --seconds 12 --rounds 1; done
done
for side in "old 5176" "new 5177"; do run $side --foes 8 --seconds 12 --rounds 1 --creatures elder_thing,gnoph_keh,yithian,serpent_man; done
echo "== done $(date -u +%T)" >> $L
