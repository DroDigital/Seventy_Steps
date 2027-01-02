import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, hypnos_body as made, wear_retouch as w
b=made.coat(); print(type(b), [a for a in dir(b) if a[0]!='_'][:30])
P=getattr(b,'P',None); T=b.T; mid=P[T].mean(1)
col=b.colour(mid); L=w.lab((col*255 if col.max()<=1.01 else col))[...,0]; n=np.cross(P[T][:,1]-P[T][:,0],P[T][:,2]-P[T][:,0]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
near=np.abs(mid[:,0])<0.13
for a in np.arange(1.50,1.74,0.02):
    k=near&(mid[:,1]>=a)&(mid[:,1]<a+0.02)
    if k.sum(): print('%.2f'%a,k.sum(),'L pct 50/90/99',np.percentile(L[k],[50,90,99]).round(2),'light>0.30 radius',np.percentile(np.hypot(mid[k&(L>.3)][:,0]-made.COLLAR[0],mid[k&(L>.3)][:,2]-made.COLLAR[1]),[0,50,100]).round(3) if (k&(L>.3)).any() else '')
