#!/bin/bash
# g.sh whole|parts id=export ... : fetch the files and unpack them
S=$S; k=$1; shift
for p in "$@"; do i=${p%%=*}; m=${p#*=}; $S/venv/bin/python -I $S/bin/grab.py file $m $S/raw/$i/$k.glb && (cd $S/wt/assets && node tools/creatures/glb_plain.mjs $S/raw/$i/$k.glb $S/raw/$i/${k}_plain.glb | tail -1); done
