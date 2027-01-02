#!/bin/bash
# the running order on 5177 ends, the test copy gets the branch's newest commit, what was taken with the older light goes, and two photographers go on
S=/tmp/claude-0/s/094454384426/scratchpad; touch $S/work/gal.stop
while ps -eo args | grep -q "^python3 .*gal2.py new"; do sleep 3; done
$S/work/update_test.sh
for n in moon_beast ghast beast_in_the_cave; do rm -f $S/gal2/new/${n}_*.png; done
rm -f $S/work/gal.stop
cd /tmp
(MODELS=$S/worn setsid nohup $S/work/slot.sh timeout 1500 node $S/work/gallery.mjs $S/gal2/new 5177 moon,lantern arena front,q34b,back,play dunwich_horror pickman lilith nug gyaa_yothn flying_polyp:boss beast_in_the_cave > $S/work/logs/gal_second.log 2>&1 &)
exec python3 $S/work/gal2.py new
