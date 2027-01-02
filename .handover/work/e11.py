import sys
sys.path[:0]=['.']
import numpy as np, near
for name,c0,r0 in (('right',np.array([-0.0534,2.0032,0.2222]),0.0715),('left',np.array([0.060,2.003,0.224]),0.0703)):
    p,c=near.of('elder_thing_a1',lambda m:np.linalg.norm(m-c0,axis=1)<0.10,900000)
    d=p-c0; r=np.linalg.norm(d,axis=1); u=d/r[:,None]
    c=c.astype(float); 
    red=(np.abs(r-r0)<0.006)&(c[:,0]>1.6*c[:,1]+4)&(c[:,2]<c[:,0]*0.75)
    ax=u[red].mean(0); ax/=np.linalg.norm(ax)
    for _ in range(3):
        a=np.degrees(np.arccos(np.clip(u@ax,-1,1)))
        near_=red&(a<45); ax=u[near_].mean(0); ax/=np.linalg.norm(ax)
    a=np.degrees(np.arccos(np.clip(u@ax,-1,1)))
    on=np.abs(r-r0)<0.012
    print(name,'axis',ax.round(3),'red pts',red.sum())
    for lo in range(0,72,4):
        k=on&(a>=lo)&(a<lo+4)
        if k.sum(): print(lo,k.sum(),'red share',round(float(red[k].mean()),2),'colour',np.median(c[k],0).round(0),'r off mm',np.percentile((r[k]-r0)*1000,[5,50,95]).round(1))
    # the bright spot
    br=on&(c.min(1)>150)&(a<35)
    if br.sum(): print('spot at',(u[br].mean(0)/np.linalg.norm(u[br].mean(0))).round(3),br.sum(), 'angle', np.median(a[br]).round(0))
