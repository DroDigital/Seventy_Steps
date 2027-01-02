import sys, numpy as np
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import wear_source, wear_sheet, wear_retouch as w, mends.great_ones as g
from PIL import Image
p=w.Picture('great_ones', np.asarray(Image.open(wear_sheet.downloaded('great_ones')))[...,:3]); q,n=p.at; x,y,z=q[...,0],q[...,1],q[...,2]
b=p.laid&(y>0.63)&(y<0.69)&(np.abs(x)<0.07)&(g._bare(p)<0.5)
print('x',x[b].min(),x[b].max(),'z',z[b].min(),z[b].max())
mx,mz=(x[b].min()+x[b].max())/2,(z[b].min()+z[b].max())/2
t=np.degrees(np.arctan2(x-mx,z-mz))%360
print('mid',mx,mz); print('      ',' '.join(f'{v:.3f}' for v in np.arange(0.636,0.690,0.003)))
for a in range(0,360,12):
    c=b&(t>=a)&(t<a+12); print(f'{a:4d}  ',' '.join(f'{np.median(p.strength[c&(y>=v)&(y<v+0.003)]) if (c&(y>=v)&(y<v+0.003)).sum()>10 else 0:.3f}' for v in np.arange(0.636,0.690,0.003)))
