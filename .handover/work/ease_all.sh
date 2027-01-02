#!/bin/bash
# ease_all.sh: three at a time, every dressed body eased from worn/ into eased/ (kept while newer than the worn one and than wear_ease.py), the gate's loop compiled
S=/tmp/claude-0/s/094454384426/scratchpad; cd /tmp; export S; mkdir -p $S/work/logs/ez
one() { a=$1; E=$S/eased/$a.s7m
  [ -s $E ] && [ $E -nt $S/worn/$a.s7m ] && [ $E -nt /home/user/Seventy_Steps/tools/creatures/wear_ease.py ] && return
  while [ $($S/work/left.sh) -lt 3500 ]; do sleep 5; done
  nice -n 5 python3 -I $S/work/fast/ez.py $a --from $S/worn --out $S/eased > $S/work/logs/ez/$a.log 2>&1; }
export -f one; grep -vx gug $S/work/ez_all.txt | xargs -P ${1:-3} -I{} bash -c 'one {}'
echo ALL DONE
