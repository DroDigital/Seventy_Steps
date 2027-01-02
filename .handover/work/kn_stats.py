import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_retouch as wr, wear_sheet
from wear_retouch import ramp
from PIL import Image; raw=Image.open(wear_sheet.downloaded('kn_yan_dweller')).convert('RGB')
p=wr.Picture('kn_yan_dweller', np.asarray(raw)[...,:3]); q,n=p.at; on=p.laid
warm=p.hue(70,60)
for name,where in (('front',n[...,2]>0.5),('left',n[...,0]>0.7),('right',n[...,0]<-0.7),('back',n[...,2]<-0.5)):
    for lo,hi in ((0.05,0.3),(0.3,0.55),(0.55,0.84)):
        m=on&where&(q[...,1]>lo)&(q[...,1]<hi)&(warm<0.3)
        print(name,lo,hi,m.sum(),'L',np.percentile(p.L[m],[10,50,90]).round(3),'ab',np.median(p.ab[m],0).round(3),'strength',np.percentile(p.strength[m],[10,50,90]).round(3))
