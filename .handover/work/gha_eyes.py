import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_retouch as wr, wear_sheet
from PIL import Image
rgb=np.asarray(Image.open(wear_sheet.downloaded('ghatanothoa')).convert('RGB'))
p=wr.Picture('ghatanothoa',rgb); q,n=p.at; on=p.laid
print('low',q[on].min(0),'high',q[on].max(0))
for s,(ex,ey) in {'R':(-0.244,0.473),'M':(0.013,0.488),'L':(0.263,0.473)}.items():
    m=on&(np.hypot(q[...,0]-ex,q[...,1]-ey)<0.055)&(p.L>0.66)&(q[...,2]>0.1)
    v=q[m]; print(s,int(m.sum()),'middle',np.round(np.median(v,0),3),'spread',np.round(np.percentile(v,95,0)-np.percentile(v,5,0),3))
    S4=np.linalg.lstsq(np.concatenate([2*v,np.ones((len(v),1))],1),(v**2).sum(1),rcond=None)[0]; print('   ball',np.round(S4[:3],3),'radius',round(float(np.sqrt(max(S4[3]+(S4[:3]**2).sum(),0))),4))
a=np.degrees(np.arctan2(q[...,0],q[...,2])); y=q[...,1]
for lo in range(-180,180,30):
    m=on&(a>=lo)&(a<lo+30)&(y>0.15)&(y<0.75)
    print(lo, int(m.sum()), 'L %.3f'%np.median(p.L[m]), 'ab',np.round(np.median(p.ab[m],0),4), np.median(rgb[m],0))
