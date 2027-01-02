#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; cd $S/work
for p in "5177 new" "5176 old"; do set -- $p; mkdir -p $S/shots/tall_$2
$S/work/slot.sh timeout 700 node folk2g.mjs $S/shots/tall_$2 $1 lantern q34,back,bust tallman > $S/work/logs/tall_$2.log 2>&1; done
echo "$(date -u +%H:%M) tall" >> $S/runtime/done.log
