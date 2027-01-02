#!/bin/bash
# the end of the list of new photographs, in the third lane, while gal2.py takes it from the front
S=/tmp/claude-0/s/094454384426/scratchpad; export MODELS=$S/worn
for l in "bokrug::1 deep_one martense_degenerate great_ones" "innsmouth_hybrid innsmouth_hybrid:eldritch ghoul pickman" "medusa_gorgon father_dagon high_priest yeb" "the_hound mi_go night_gaunt yithian"; do
$S/work/slot3.sh timeout 1200 node $S/work/gallery.mjs $S/gal2/new 5177 moon,lantern arena front,q34b,back,play $l >> $S/work/logs/gal_tail.log 2>&1; done
echo "$(date -u +%H:%M) gal_tail" >> $S/runtime/done.log
