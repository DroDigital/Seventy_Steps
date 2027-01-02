#!/bin/bash
# row.sh <out.png> -- <see args for picture 1> -- <see args for picture 2> …: several pictures of see.py side by side in one
S=/tmp/claude-0/s/094454384426/scratchpad; out=$1; shift; cd /tmp; k=0; args=(); T=$(mktemp -d $S/work/rowXXXX)
flush() { if [ ${#args[@]} -gt 0 ]; then k=$((k+1)); python3 -I $S/work/see.py $T/$k.png "${args[@]}" > $T/$k.log 2>&1 || tail -3 $T/$k.log; args=(); fi; }
for a in "$@"; do if [ "$a" = "--" ]; then flush; else args+=("$a"); fi; done; flush
python3 - $T $k $out <<'P'
import sys
from PIL import Image
T, k, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
ims = [Image.open(f'{T}/{i}.png') for i in range(1, k + 1)]
a = Image.new('RGB', (sum(i.width for i in ims), max(i.height for i in ims))); x = 0
for i in ims: a.paste(i, (x, 0)); x += i.width
a.save(out); print(out, a.size)
P
rm -r $T
