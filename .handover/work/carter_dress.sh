#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; R=/home/user/Seventy_Steps; o=$S/work/carter_out2; rm -rf $o; mkdir -p $o; cd /tmp
if $S/work/dslot.sh python3 -I $R/tools/people/dress.py carter --from $S/people_bare --out $o > $S/work/logs/carter_dress.log 2>&1 && [ -s $o/carter.s7m ]; then
  cp $o/textures/carter*.jpg $R/public/people/textures/ && cp $o/carter.s7m $R/public/people/carter.s7m
  echo "$(date -u +%H:%M) carter dressed: $(tail -n 1 $S/work/logs/carter_dress.log | cut -c1-200)" >> $S/runtime/done.log
else echo "$(date -u +%H:%M) carter FAILED $(tail -n 1 $S/work/logs/carter_dress.log | cut -c1-200)" >> $S/runtime/done.log; fi
