#!/bin/bash
# trialpair.sh <out.png> <asset> <trial dir with eased/ and textures/> [worst.py options]: worst places: today above, the trial (its own pictures) below
S=/tmp/claude-0/s/094454384426/scratchpad; out=$1; a=$2; d=$3; shift 3; cd /tmp
T=$(mktemp -d -p $S/work); ln -s /home/user/Seventy_Steps/public/creatures/textures/* $T/; for f in $d/textures/*.jpg; do ln -sf $f $T/$(basename $f); done
python3 -I $S/work/worst.py $out $a --new $d/eased --newtex $T "$@" 2>&1 | grep -v WebS; rm -rf $T
