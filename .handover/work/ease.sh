#!/bin/bash
# between two orders on 5177: the eased light of the ghast and the moon-beast goes into the test copy
S=/tmp/claude-0/s/094454384426/scratchpad
while ps -eo args | grep -q "^node /tmp.*gallery.mjs.* 5177 "; do sleep 0.2; done
cp /home/user/Seventy_Steps/src/data/creatureFx.ts /home/user/test_copy/src/data/creatureFx.ts
echo "$(date -u +%H:%M) eased" >> $S/runtime/done.log
cd /tmp; MODELS=$S/worn exec $S/work/slot.sh timeout 1500 node $S/work/gallery.mjs $S/gal2/new 5177 moon,lantern arena front,q34b,back,play innsmouth_hybrid innsmouth_hybrid:eldritch dunwich_horror pickman lilith
