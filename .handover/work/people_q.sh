#!/bin/bash
# dresses the other townspeople with the better fit into work/people_fit, one after another, when there is memory
S=/tmp/claude-0/s/094454384426/scratchpad
free_mb() { C=/sys/fs/cgroup/memory/$(grep ':memory:' /proc/self/cgroup | cut -d: -f3); awk -v lim="$(cat $C/memory.limit_in_bytes)" '/^total_rss |^total_shmem /{s+=$2} END{print int((lim-s)/1048576)}' $C/memory.stat; }
cd /tmp
for n in akeley curtis dyer gilman johansen kuranes morgan peaslee willett wilmarth zadok zamacona; do
  while [ "$(free_mb)" -lt 3000 ]; do sleep 5; done
  nice -n 12 python3 -I /home/user/Seventy_Steps/tools/people/dress.py $n --from $S/people_bare --out $S/work/people_fit > $S/work/logs/pf_$n.log 2>&1 && tail -n 1 $S/work/logs/pf_$n.log >> $S/work/people_q.log || echo "$n FAILED $(tail -n 1 $S/work/logs/pf_$n.log)" >> $S/work/people_q.log
done
echo done >> $S/work/people_q.log
