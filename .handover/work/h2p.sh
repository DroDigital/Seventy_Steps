#!/bin/bash
# h2p.sh <id>...: wear.py over my bodies one after another, into worn/; a line each to h2p.log
S=/tmp/claude-0/s/094454384426/scratchpad; cd /home/user/Seventy_Steps/tools/creatures
for i in "$@"; do (python3 -I wear.py $i --from $S/bare --out $S/worn 2>&1 | grep -v Warning | tail -${TAIL:-3} | cut -c1-600) >> $S/work/h2p.log; echo "-- $i done $(date +%T)" >> $S/work/h2p.log; done
