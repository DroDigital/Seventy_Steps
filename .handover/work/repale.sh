#!/bin/bash
# once the running orders on 5177 have ended: the test copy gets the branch's newest commit, the pale ones' pictures go, and the photographer begins again
S=/tmp/claude-0/s/094454384426/scratchpad; touch $S/work/gal.stop
while ps -eo args | grep -q "^python3 .*gal2.py new"; do sleep 3; done
$S/work/update_test.sh
for n in charles_le_sorcier pickman innsmouth_hybrid innsmouth_hybrid-eldritch moon_beast nug gyaa_yothn ghast lilith bokrug--1 shub_niggurath flying_polyp-boss; do rm -f $S/gal2/new/${n}_moon_*.png $S/gal2/new/${n}_lantern_*.png; done
rm -f $S/work/gal.stop
cd /tmp; exec python3 $S/work/gal2.py new
