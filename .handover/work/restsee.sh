#!/bin/bash
# restsee.sh <out.png> <asset[@k]> ...: where each body is drawn out the most at rest: its picture and, below, how far it is drawn out
S=/tmp/claude-0/s/094454384426/scratchpad; cd /tmp; out=$1; shift; i=0; fs=()
for a in "$@"; do
  read eye at <<< $(python3 -c "
import json,math
d=json.load(open('$S/work/moving/$a.json')); r=d['rows'][0]; h=d['height']; y=math.radians(r['yaw']); D=max(1.5,.5*h); a=r['at']
print('%.2f,%.2f,%.2f %.2f,%.2f,%.2f'%(a[0]-D*math.sin(y),a[1]+.2*D,a[2]+D*math.cos(y),*a))")
  python3 -I $S/work/posesee.py $S/shots/rs_$i.png $a rest:0 --eye=$eye --at=$at --fov 50 --h 480 --modes pic,drawn 2>/dev/null | grep -v WebS | cut -c1-170; fs+=($S/shots/rs_$i.png); i=$((i+1))
done
python3 - $out "${fs[@]}" <<'P'
import sys; from PIL import Image
a=[Image.open(f) for f in sys.argv[2:]]; w,h=a[0].size; O=Image.new('RGB',(w*2+6,(h+6)*((len(a)+1)//2)))
for i,x in enumerate(a): O.paste(x,((i%2)*(w+6),(i//2)*(h+6)))
O.save(sys.argv[1]); print(O.size)
P
