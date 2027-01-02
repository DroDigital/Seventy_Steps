#!/bin/bash
# q2.sh: dresses the creatures of work/q2.txt again, one after another, with the repository's tool, into worn/ (a line taken from the list as it begins); waits while memory is short
S=/tmp/claude-0/s/094454384426/scratchpad
cd /home/user/Seventy_Steps
while true; do
  id=$(head -n 1 $S/work/q2.txt); [ -z "$id" ] && break
  sed -i 1d $S/work/q2.txt
  while [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -lt 4200 ]; do sleep 5; done
  mkdir -p $S/work/q2out
  if nice -n 5 python3 -I $S/work/wear_quick.py $id --from $S/bare --out $S/work/q2out > $S/work/logs/$id.log 2>&1; then mv $S/work/q2out/$id.s7m $S/worn/$id.s7m; tail -n 1 $S/work/logs/$id.log >> $S/work/run_q2.log; else echo "$id: FAILED $(tail -n 1 $S/work/logs/$id.log)" >> $S/work/run_q2.log; fi
done
echo "all done" >> $S/work/run_q2.log
