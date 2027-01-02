#!/bin/bash
# runs wear.py one after another over the ids appended to fork1_queue.txt; "end" stops it
S=/tmp/claude-0/s/094454384426/scratchpad; Q=$S/work/fork1_queue.txt; n=0
while true; do
  n=$((n+1)); i=$(sed -n "${n}p" $Q)
  while [ -z "$i" ]; do sleep 1; i=$(sed -n "${n}p" $Q); done
  [ "$i" = end ] && break
  $S/work/fork1.sh $i
done
