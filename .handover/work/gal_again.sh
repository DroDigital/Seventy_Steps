#!/bin/bash
# waits until both photographers have stopped, then starts them anew with the changed script
S=/tmp/claude-0/s/094454384426/scratchpad; touch $S/work/gal.stop
while ps -eo args | grep -q "^python3 $S/work/[g]al2.py"; do sleep 3; done
rm -f $S/work/gal.stop
for s in new old; do setsid nohup python3 $S/work/gal2.py $s > $S/work/logs/gal2_$s.out 2>&1 & done
