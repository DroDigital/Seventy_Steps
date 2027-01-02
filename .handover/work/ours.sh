#!/bin/bash
# one creature after another, each in a process of its own, while enough memory is free
S=/tmp/claude-0/s/094454384426/scratchpad; cd /tmp
for a in "$@"; do
  while [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -lt 4000 ]; do sleep 4; done
  nice -n 8 timeout 900 python3 -I $S/work/ours.py "$a" >> $S/work/logs/ours.log 2>&1
done
echo "ALL ASKED" >> $S/work/logs/ours.log
