#!/bin/bash
# inv_new.sh: the three of them in the new game alone, by the lantern he always carries
S=/tmp/claude-0/s/094454384426/scratchpad; cd $S/work
timeout 700 node folk2.mjs $S/shots/inv3_new 5177 lantern whole,q34,back,bust,play ${1:-player companion tallman} > logs/inv3_new_lantern.log 2>&1
echo "$(date -u +%H:%M) inv new" >> $S/runtime/done.log
