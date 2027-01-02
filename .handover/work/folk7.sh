#!/bin/bash
# Carter and Nathaniel (and four more of the people) by lantern and moon, old and new; then the companion and the Tall Man without the lift
S=/tmp/claude-0/s/094454384426/scratchpad; cd $S/work
for l in lantern moon; do
$S/work/slot.sh timeout 900 node folk.mjs $S/shots/folk7_new 5177 $l q34,bust,back carter nathaniel kuranes akeley gilman zadok >> $S/work/logs/folk7.log 2>&1
$S/work/slot.sh timeout 900 node folk.mjs $S/shots/folk7_old 5176 $l q34,bust,back carter nathaniel kuranes akeley gilman zadok >> $S/work/logs/folk7.log 2>&1; done
echo "$(date -u +%H:%M) folk7" >> $S/runtime/done.log
$S/work/slot.sh $S/work/inv_new.sh 'companion tallman' >> $S/work/logs/folk7.log 2>&1
