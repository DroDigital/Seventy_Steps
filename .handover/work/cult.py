import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
p=w.Picture('cthulhu_cultist',np.asarray(wear_sheet.original('cthulhu_cultist'))[...,:3]); q,n=p.at; l=p.laid
h=np.degrees(np.arctan2(p.ab[...,1],p.ab[...,0]))
for name,s in (('arm L',(np.abs(q[...,0])>.17)&(q[...,1]>.5)&(q[...,1]<.78)),('chest',(np.abs(q[...,0])<.08)&(q[...,1]>.66)&(q[...,1]<.78)&(q[...,2]>0)),('face',(np.abs(q[...,0])<.05)&(q[...,1]>.89)&(q[...,1]<.95)&(q[...,2]>.03)),('thigh',(q[...,1]>.3)&(q[...,1]<.45)),('mouth',(np.abs(q[...,0])<.02)&(np.abs(q[...,1]-.9)<.015)&(q[...,2]>.03))):
    z=s&l; print(name,z.sum(),'L',np.percentile(p.L[z],[10,50,90]).round(2),'str',np.percentile(p.strength[z],[10,50,90]).round(3),'hue',np.percentile(h[z],[10,50,90]).round(0))
print('mud grey', w.lab(np.array((150,139,122),np.float32)), w.lab(np.array((136,117,102),np.float32)))
