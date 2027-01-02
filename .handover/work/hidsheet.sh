#!/bin/bash
# hidsheet.sh <out.png> <asset ...>: the largest smeared hidden places of each, two a body, as worn today
S=/tmp/claude-0/s/094454384426/scratchpad; out=$1; shift; T=$(mktemp -d -p $S/work); cd /tmp
for a in "$@"; do nice -n 3 python3 -I $S/work/worst.py $T/$a.png $a --src $S/work/hidmv --n 3 --h 330 --new $S/worn > /dev/null 2>&1; done
python3 - $out $T "$@" <<'PY'
import sys; from PIL import Image
out,T,*names=sys.argv[1:]; ims=[]
for a in names:
    try: im=Image.open(f'{T}/{a}.png').convert('RGB')
    except Exception as e: print('no',a); continue
    ims.append(im.crop((0,0,im.width,im.height//2)))
c=2; w=max(i.width for i in ims); h=ims[0].height; r=(len(ims)+c-1)//c; o=Image.new('RGB',(w*c,h*r))
for k,i in enumerate(ims): o.paste(i,(k%c*w,k//c*h))
o.save(out); print(o.size)
PY
rm -rf $T
