import sys, numpy as np
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import wear_source, wear_sheet, wear_retouch as w
from PIL import Image
p=w.Picture('great_ones', np.asarray(Image.open(wear_sheet.downloaded('great_ones')))[...,:3]); q,n=p.at; x,y=q[...,0],q[...,1]
for s in (1,-1):
    arm=p.laid&(x*s>0.06)&(x*s<0.14)&(y>0.68)&(y<0.76)
    for side,t in (('front',n[...,2]>0.3),('out',n[...,0]*s>0.6),('back',n[...,2]<-0.3),('in',n[...,0]*s<-0.5)):
        row=[]
        for lo in np.arange(0.69,0.75,0.003):
            c=arm&t&(y>=lo)&(y<lo+0.003); row.append(f'{lo:.3f}:{np.median(p.strength[c]) if c.sum()>20 else 0:.3f}')
        print(s,side,' '.join(row))
