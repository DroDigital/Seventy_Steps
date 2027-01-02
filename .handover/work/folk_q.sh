#!/bin/bash
# folk_q.sh <views> <id ...>: these people photographed new and old, by moon and by lantern, one browser at a time
S=/tmp/claude-0/s/094454384426/scratchpad; cd $S/work; V=$1; shift
for l in moon lantern; do
  ./slot.sh timeout 500 node folk.mjs $S/shots/folk_new 5173 $l $V "$@" > logs/folk_new_$l.log 2>&1
  ./slot.sh timeout 500 node folk.mjs $S/shots/folk_old 5174 $l $V "$@" > logs/folk_old_$l.log 2>&1
done
echo "$(date -u +%H:%M) $*" >> logs/folk_q.done
