#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad; cd $S/work
cp /home/user/Seventy_Steps/public/people/carter.s7m /home/user/test_copy/public/people/; cp /home/user/Seventy_Steps/public/people/textures/carter*.jpg /home/user/test_copy/public/people/textures/
$S/work/slot.sh timeout 700 node folk.mjs $S/shots/folk8_new 5177 lantern q34,bust,back carter > $S/work/logs/folk8.log 2>&1
$S/work/slot.sh timeout 700 node folk.mjs $S/shots/folk8_new 5177 moon q34,bust,back carter >> $S/work/logs/folk8.log 2>&1
echo "$(date -u +%H:%M) carter shots" >> $S/runtime/done.log
