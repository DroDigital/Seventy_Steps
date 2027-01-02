#!/bin/bash
# ease_all.sh <k> <n>: every n-th of the dressed bodies, eased from worn/ into eased/ (kept while newer than the worn one)
S=/tmp/claude-0/s/094454384426/scratchpad; cd /tmp
awk "NR%$2==$1" $S/work/ez_all.txt | while read a; do
  [ -s $S/eased/$a.s7m ] && [ $S/eased/$a.s7m -nt $S/worn/$a.s7m ] && [ $S/eased/$a.s7m -nt /home/user/Seventy_Steps/tools/creatures/wear_ease.py ] && continue
  while [ $($S/work/left.sh) -lt 3500 ]; do sleep 5; done
  nice -n 5 python3 -I /home/user/Seventy_Steps/tools/creatures/wear_ease.py $a --from $S/worn --out $S/eased 2>&1 | tail -n 2
done
