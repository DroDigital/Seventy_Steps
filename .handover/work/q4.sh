#!/bin/bash
# q3.sh <list file>: dresses the creatures of a list with the repository's tool, into worn/ (a line taken from the list as it begins, so that several may work on one list); waits while memory is short
S=/tmp/claude-0/s/094454384426/scratchpad; L=$1
cd /home/user/Seventy_Steps
while true; do
  id=$(flock $L.lock bash -c "head -n 1 $L; sed -i 1d $L"); [ -z "$id" ] && break
  while [ "$(awk -v lim="$(cat /sys/fs/cgroup/memory/$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)/memory.limit_in_bytes)" '/^total_rss /{print int((lim-$2)/1048576)}' /sys/fs/cgroup/memory/$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)/memory.stat)" -lt 3000 ]; do sleep 5; done
  O=$S/work/q4out_$id; mkdir -p $O; t=$(date +%s)
  if nice -n 10 python3 -I $S/work/wear_quick.py $id --from $S/bare --out $O > $S/work/logs/$id.log 2>&1; then mv $O/textures/*.jpg /home/user/Seventy_Steps/public/creatures/textures/; mv $O/$id.s7m $S/worn/$id.s7m; rmdir $O/textures $O; echo "$(date -u +%H:%M) $(( $(date +%s) - t ))s $(tail -n 1 $S/work/logs/$id.log)" >> $S/work/run_q4.log; else echo "$(date -u +%H:%M) $id: FAILED $(tail -n 1 $S/work/logs/$id.log)" >> $S/work/run_q4.log; fi
done
echo "$(date -u +%H:%M) list $L empty" >> $S/work/run_q4.log
