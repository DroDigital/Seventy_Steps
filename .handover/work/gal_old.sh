#!/bin/bash
# gal_old.sh: the old game's pictures of every form, one after another
S=/tmp/claude-0/s/094454384426/scratchpad; cd $S/work
ids=$(python3 -c "import json;print(' '.join(s[0] for s in json.load(open('$S/work/specs.json'))['tripo']+json.load(open('$S/work/specs.json'))['code']))")
for k in 1 2; do
  todo=""; for i in $ids; do [ -f $S/gal/old/${i//:/-}_lantern_play.png ] || todo="$todo $i"; done
  [ -z "$todo" ] && break
  node gallery.mjs $S/gal/old 5174 moon,lantern arena front,q34b,back,play $todo >> logs/gal_old.log 2>&1
done
echo finished >> logs/gal_old.log
