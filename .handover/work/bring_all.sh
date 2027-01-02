#!/bin/bash
S=/tmp/claude-0/s/094454384426/scratchpad
B=/home/user/Seventy_Steps/tools/creatures/build
one() { read -r n id how <<< "$1"; [ -f $B/$n/body.npz ] && [ -f $B/$n/original.jpg ] && exit 0
  full=$(ls $S/tripo/glb | grep "^$id" | head -1); [ -z "$full" ] && { echo "NONE $n $id"; exit 0; }
  python3 -I $S/work/bring.py $n $full $how > /tmp/claude-0/s/094454384426/scratchpad/work/log_$n.txt 2>&1 && rm -f $S/work/log_$n.txt || echo "FAILED $n"; }
export -f one; export S B
grep -v '^#' $S/work/manifest.txt | xargs -P 3 -d '\n' -I{} bash -c 'one "$@"' _ {}
echo done
