"""fronts.py <out.png> <view> <spec> …: old | new, by moon above and by lantern below, one pair of columns to a creature."""
import sys, os
from PIL import Image, ImageDraw
S='/tmp/claude-0/s/094454384426/scratchpad/gal2/'; out,view,*specs=sys.argv[1:]
W,H=250,375
o=Image.new('RGB',(len(specs)*(2*W+10),2*H+4),(90,90,0)); d=ImageDraw.Draw(o)
for a,spec in enumerate(specs):
    for b,l in enumerate(('moon','lantern')):
        for c,side in enumerate(('old','new')):
            f=f'{S}{side}/{spec.replace(":","-")}_{l}_{view}.png'
            if not os.path.exists(f): f=f.replace('/gal2/','/gal/')
            if not os.path.exists(f): continue
            i=Image.open(f).convert('RGB'); w=240
            if view=='play': i=i.crop((200,0,440,360))
            else: i=i.crop((200,0,440,360))
            o.paste(i.resize((W-2,H-2),1),(a*(2*W+10)+c*W,b*(H+2)))
    d.text((a*(2*W+10)+4,2),spec,fill=(255,255,0))
o.save(out); print(o.size)
