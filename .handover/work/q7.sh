#!/bin/bash
# q7.sh <list>: as q4.sh, but it leaves the two places of dslot.sh to the helpers as long as more than one of them waits or works there
S=/tmp/claude-0/s/094454384426/scratchpad; L=$1
cd /home/user/Seventy_Steps
free_mb() { C=/sys/fs/cgroup/memory/$(grep ':memory:' /proc/self/cgroup | cut -d: -f3); awk -v lim="$(cat $C/memory.limit_in_bytes)" '/^total_rss /{print int((lim-$2)/1048576)}' $C/memory.stat; }
theirs() { ps -eo args | grep -c "^/bin/bash $S/work/[d]slot.sh"; }
while true; do
  while [ "$(theirs)" -ge 2 ] || [ "$(free_mb)" -lt 3500 ]; do sleep 7; done
  id=$(flock $L.lock bash -c "head -n 1 $L; sed -i 1d $L"); [ -z "$id" ] && break
  O=$S/work/q7out_$id; mkdir -p $O; t=$(date +%s)
  if nice -n 5 python3 -I $S/work/wear_quick.py $id --from $S/bare --out $O > $S/work/logs/$id.log 2>&1; then mv $O/textures/*.jpg /home/user/Seventy_Steps/public/creatures/textures/; mv $O/$id.s7m $S/worn/$id.s7m; rmdir $O/textures $O; echo "$(date -u +%H:%M) $(( $(date +%s) - t ))s $(tail -n 1 $S/work/logs/$id.log)" >> $S/work/run_q4.log; else echo "$(date -u +%H:%M) $id: FAILED $(tail -n 1 $S/work/logs/$id.log)" >> $S/work/run_q4.log; fi
done
echo "$(date -u +%H:%M) list $L empty" >> $S/work/run_q4.log
