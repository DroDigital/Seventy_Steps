#!/bin/bash
# holds new orders, brings the test copy up, lets them go, and photographs the tall man
S=/tmp/claude-0/s/094454384426/scratchpad
kill -STOP 12642
bash $S/work/update_test.sh "s/^\(.*PICTURE_LIGHT.*lift: \)1\b/\1[1, 0.55]/"
kill -CONT 12642
cd $S/work
$S/work/slot3.sh timeout 900 node $S/work/folk2h.mjs $S/shots/tall9 5177 lantern whole,q34,bust,back tallman > $S/work/logs/tall9.log 2>&1
$S/work/slot3.sh timeout 900 node $S/work/folk2h.mjs $S/shots/tall9 5177 moon whole,bust tallman >> $S/work/logs/tall9.log 2>&1
echo "$(date -u +%H:%M) tall9" >> $S/runtime/done.log
