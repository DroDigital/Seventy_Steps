#!/bin/bash
# redress.sh <id ...>: dresses these anew into trial/, one after another; takes them if the dressing went well (pictures first, then the model; the saver does the rest)
S=/tmp/claude-0/s/094454384426/scratchpad; R=/home/user/Seventy_Steps; cd /tmp
for id in "$@"; do
  o=$S/work/trial/$id; rm -rf $o; mkdir -p $o
  if $S/work/dslot.sh python3 -I $S/work/wear_quick.py $id --from $S/bare --out $o > $S/work/logs/redress_$id.log 2>&1 && [ -s $o/$id.s7m ]; then
    cp $o/textures/*.jpg $R/public/creatures/textures/ && cp $o/$id.s7m $S/worn/$id.s7m
    echo "$(date -u +%H:%M) redressed $id: $(tail -n 1 $S/work/logs/redress_$id.log | cut -c1-250)" >> $S/runtime/done.log
  else echo "$(date -u +%H:%M) redress FAILED $id: $(tail -n 2 $S/work/logs/redress_$id.log | cut -c1-250)" >> $S/runtime/done.log; fi
done
