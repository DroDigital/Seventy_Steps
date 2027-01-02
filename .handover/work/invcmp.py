"""python3 -I invcmp.py <out.png> <h> <arena|world> <views> <dir> <dir>…: the same views of each folder beside one another, lamp above moon"""
import sys
from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/shots/'
out,h,where,views,*dirs=sys.argv[1:]; h=int(h); rows=[]
for light in ('lamp','moon'):
    row=[]
    for v in views.split(','):
        for d in dirs:
            a=Image.open(S+f'{d}/player_{where}_{light}_{v}.png').convert('RGB'); W,H=a.size
            box=(int(W*.36),int(H*.3),int(W*.66),int(H*.98)) if v=='play' else (int(W*.3),0,int(W*.7),H) if v not in ('bust','nape') else (int(W*.22),0,int(W*.78),H)
            a=a.crop(box); row.append(a.resize((round(a.size[0]*h/a.size[1]),h),Image.NEAREST))
    rows.append(row)
w=max(sum(c.size[0]+6 for c in r) for r in rows); o=Image.new('RGB',(w,(h+8)*len(rows)),(90,0,0))
for j,r in enumerate(rows):
    x=0
    for c in r: o.paste(c,(x,j*(h+8))); x+=c.size[0]+6
o.save(S+out); print(o.size)
