"""python3 tri.py <out.png> <folder> <moon|lantern> <view> <spec> ...: the old game, the new one as photographed before (gal/new) and a trial, side by side, cut to the body; with how light each is"""
import sys, os
from PIL import Image, ImageDraw
import numpy as np
S='/tmp/claude-0/s/094454384426/scratchpad'
out,trial,view=sys.argv[1],sys.argv[2],sys.argv[3]; specs=sys.argv[4:]
rows=[]
for sp in specs:
    for light in ('moon','lantern'):
        ims=[]
        for f in ('old','new',trial):
            p=f'{S}/gal/{f}/{sp}_{light}_{view}.png'
            if os.path.exists(p): ims.append((f,Image.open(p).convert('RGB')))
        if len(ims)<2 or ims[-1][0]!=trial: continue
        rows.append((sp,light,ims))
if not rows: sys.exit('nothing yet')
W,H=rows[0][2][0][1].size; cw,ch=int(W*0.62),H
im=Image.new('RGB',(3*(cw+6),len(rows)*(ch+18))); d=ImageDraw.Draw(im)
for r,(sp,light,ims) in enumerate(rows):
    x=0
    for f,i in ims:
        c=i.crop(((W-cw)//2,0,(W-cw)//2+cw,H)); a=np.asarray(c.crop((cw//4,H//8,3*cw//4,7*H//8)),float)@[.299,.587,.114]
        im.paste(c,(x,r*(ch+18)+16)); d.text((x+4,r*(ch+18)+2),f'{sp} {light} {f}: 50/90/99 % '+' '.join(str(int(v)) for v in np.percentile(a,[50,90,99])),fill=(255,255,0)); x+=cw+6
s=float(os.environ.get('SCALE','1'))
if s!=1: im=im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS)
im.save(out); print(im.size,[r[:2] for r in rows])
