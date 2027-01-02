"""Where the belt lies on the investigator's picture, and its colour beside the strap's and the boots' (before any mend)."""
import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import json, numpy as np
from pathlib import Path
from PIL import Image
from source import BUILD, Source
from mend import Page, LIGHT
from wear_retouch import lab
b=Source(BUILD/'investigator.glb'); p=Page(b.P,b.T,b.UV,b.tex); y=p.at[...,1]
ok=np.zeros_like(p.rgb); ok[p.on]=lab(p.rgb[p.on])
for lo in np.arange(0.590,0.650,0.004):
    m=p.on&(y>=lo)&(y<lo+0.004)&(np.abs(p.at[...,0])<0.12)&(p.way[...,2]<-0.4)
    c=np.median(p.rgb[m],axis=0); print(round(lo,3),m.sum(),np.round(c).astype(int),'lab',np.round(np.median(ok[m],axis=0),3))
m=p.on&(y<0.09)&(p.way[...,2]>0.4); print('boot front',np.round(np.median(p.rgb[m],axis=0)),np.round(np.median(ok[m],axis=0),3))
# draw the belt's band from the back, front, sides at the picture's own grain
band=p.on&(y>0.598)&(y<0.645)&(np.abs(p.at[...,0])<0.14); ys,xs=np.nonzero(band); print('texels',band.sum(),'x',xs.min(),xs.max(),'y',ys.min(),ys.max())
im=np.where(band[...,None],p.rgb,20).astype(np.uint8); Image.fromarray(im).save('/tmp/claude-0/s/094454384426/scratchpad/shots/belt_tex.png')
