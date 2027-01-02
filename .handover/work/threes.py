"""threes.py <out.png> <spec> …: for each, by lantern and by moon, the old body, the new, and the new with its high lights opened (gleam/new); prints the light of what differs from nothing (bright tenth, brightest hundredth)."""
import sys, os, numpy as np
from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/'; out,*specs=sys.argv[1:]
o=Image.new('RGB',(len(specs)*3*166,2*252))
for a,spec in enumerate(specs):
    n=spec.replace(':','-')
    for b,light in enumerate(('lantern','moon')):
        row=[]
        for c,d in enumerate(('gal2/old','gal2/new','gleam/new')):
            f=f'{S}{d}/{n}_{light}_front.png'
            if not os.path.exists(f): continue
            i=Image.open(f).convert('RGB'); x=np.asarray(i).astype(float)[:,200:440]@[.2126,.7152,.0722]
            row.append(np.percentile(x,[90,97,99]).round().astype(int).tolist())
            o.paste(i.crop((200,0,440,360)).resize((164,246),1),((a*3+c)*166,b*252))
        print(spec,light,*row)
o.save(out); print(o.size)
