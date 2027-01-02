#!/bin/bash
# near2.sh <out.png> <id> <clip:frame> <eye> <at> <fov> <new dir>: what stands | the trial, from near by
S=/tmp/claude-0/s/094454384426/scratchpad; T=/home/user/Seventy_Steps/public/creatures/textures; cd /tmp
TEX=$T python3 -I $S/work/posesee.py $S/work/n2a_$$.png $S/worn/$2.s7m $3 --eye=$4 --at=$5 --fov $6 --h ${H:-800} --modes pic > /dev/null 2>&1
TEX=${7}/textures python3 -I $S/work/posesee.py $S/work/n2b_$$.png $7/$2.s7m $3 --eye=$4 --at=$5 --fov $6 --h ${H:-800} --modes pic > /dev/null 2>&1
python3 - $S/work/n2a_$$.png $S/work/n2b_$$.png $1 <<'P'
import sys; from PIL import Image
a,b=[Image.open(p).convert('RGB') for p in sys.argv[1:3]]; g=1.7; a,b=[i.point(lambda v:min(255,int(v*g))) for i in (a,b)]; W=Image.new('RGB',(a.width*2+8,a.height)); W.paste(a,(0,0)); W.paste(b,(a.width+8,0)); W.save(sys.argv[3])
P
rm -f $S/work/n2?_$$.png
