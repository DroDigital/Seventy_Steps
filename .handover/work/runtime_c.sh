#!/bin/bash
# the looks that failed or came later, once the first queue is through
S=/tmp/claude-0/s/094454384426/scratchpad; O=$S/runtime
export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
cd /home/user/test_copy
one() { n=$1; shift; [ -f $O/$n.ok ] && return; $S/work/slot.sh timeout 1000 "$@" > $O/$n.log 2>&1 && touch $O/$n.ok; echo "$(date -u +%H:%M) $n $([ -f $O/$n.ok ] && echo good || echo FAILED) $(tail -n 1 $O/$n.log | cut -c1-120)" >> $O/done.log; }
one cut_new2b node tools/impact_shots.mjs $O/cut_new2 --url http://127.0.0.1:5177 --frames 0,8,20,40,90 --cols 5 cut:zoog:axe:heavy1:0 cut:innsmouth_hybrid:axe:heavy1:90
echo ALLB >> $O/done.log
