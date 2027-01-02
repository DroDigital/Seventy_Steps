#!/bin/bash
# many.sh <h> <asset...>: an unlit picture a creature, new over old, four views: shots/u_<asset>.png
S=/tmp/claude-0/s/094454384426/scratchpad; h=$1; shift; cd /tmp
for a in "$@"; do timeout 200 python3 -I $S/work/see.py $S/shots/u_$a.png --views=0,55,180,-90 --h $h $a old:$a > /dev/null 2>&1 || echo "failed $a"; done
