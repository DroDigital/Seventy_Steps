#!/bin/bash
# both.sh <k> <n>: every n-th eased body measured: drawn out as it moves (moving2), and smeared places (baldmv)
S=/tmp/claude-0/s/094454384426/scratchpad; cd /tmp
awk "NR%$2==$1" $S/work/mv_all.txt | while read a; do
  nice -n 5 python3 -I $S/work/stretch_moving.py --dir $S/eased --out $S/work/moving2 $a 2>&1 | grep -v WebS
  nice -n 5 python3 -I $S/work/bald_moving.py --dir $S/eased $a 2>&1 | grep -v WebS | sed 's/^/BALD /'
done
