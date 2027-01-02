#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; T=$S/work/trial/azathoth; rm -rf $T; mkdir -p $T; cd /tmp
$S/work/dslot.sh python3 -I $S/work/wear_quick.py azathoth --from $S/bare --out $T > $S/work/logs/az_dress.log 2>&1
TEX=$T/textures python3 -I $S/work/see.py $S/shots/az_u.png --views front,q,left,back,ql --h 420 $T/azathoth.s7m >> $S/work/logs/az_dress.log 2>&1
echo "$(date -u +%H:%M) az trial $(grep -c triangles $S/work/logs/az_dress.log)" >> $S/runtime/done.log
