#!/bin/bash
# the looks that failed or came later, once the first queue is through
S=/tmp/claude-0/s/094454384426/scratchpad; O=$S/runtime
while ! grep -q '^ALL' $O/done.log; do sleep 10; done
export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
cd /home/user/test_copy
one() { n=$1; shift; [ -f $O/$n.ok ] && return; $S/work/slot.sh timeout 1000 "$@" > $O/$n.log 2>&1 && touch $O/$n.ok; echo "$(date -u +%H:%M) $n $? $(tail -n 1 $O/$n.log | cut -c1-120)" >> $O/done.log; }
one sky_new node tools/life_shots.mjs $O/sky_new --url http://127.0.0.1:5177 --frames 4 sky:vermont:700:700:mi_go sky:dreamlands:700:700:night_gaunt
echo ALLB >> $O/done.log
