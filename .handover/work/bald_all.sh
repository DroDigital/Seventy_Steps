#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; cd /tmp; export OPENBLAS_NUM_THREADS=1
for a in $(cat $S/work/mv_all.txt); do [ -s $S/work/baldmv/$a.json ] || nice -n 8 python3 -I $S/work/bald_moving.py --dir $S/worn $a 2>&1 | grep -v WebS; done
