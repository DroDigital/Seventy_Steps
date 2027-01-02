#!/bin/bash
# inv_shots.sh <light>: investigator, companion and Tall Man, new (5177) then old (5176)
S=/tmp/claude-0/s/094454384426/scratchpad; cd $S/work; l=$1
for p in "new 5177" "old 5176"; do set -- $p; mkdir -p $S/shots/inv3_$1
timeout 700 node folk2.mjs $S/shots/inv3_$1 $2 $l whole,q34,back,bust,play player companion tallman > logs/inv3_$1_$l.log 2>&1; done
echo "$(date -u +%H:%M) inv $l" >> $S/runtime/done.log
