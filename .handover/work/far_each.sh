#!/bin/bash
# far_each.sh: far_all.py for every creature not yet looked at, one process each, two at a time
S=/tmp/claude-0/s/094454384426/scratchpad
one() { grep -q "^$1:" $S/work/logs/far_[0-9].log $S/work/logs/far_done.log 2>/dev/null || timeout 400 python3 $S/work/far_all.py $1 >> $S/work/logs/far_done.log 2>&1; }
export -f one; export S
tr ' ' '\n' < $S/work/all_ids.txt | grep -v -x -e being_from_beyond -e brown_jenkin -e child_of_yig -e formless_spawn -e haunter_of_the_dark -e rat_swarm -e shunned_house_entity -e the_unnamable -e shub_niggurath -e yeb -e flying_polyp | xargs -P 2 -I{} bash -c 'one {}'
echo all looked at >> $S/work/logs/far_done.log
