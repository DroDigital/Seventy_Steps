import sys,json,io; R='/home/user/Seventy_Steps/tools/'
sys.path[:0]=[R+'people',R+'creatures',R+'player/body']
import wear_source, numpy as np, mend
from source import BUILD, Source
from wear_retouch import lab, ramp, shown
cast=json.load(open(R+'people/sources.json'))['cast']; cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast['carter']['selected']}.glb"); p=mend.Page(b.P,b.T,b.UV,b.tex)
of=p.body&(p.at[...,1]>0.845)&(p.at[...,1]<0.93)&(np.abs(p.at[...,0])<0.07)&(p.at[...,2]>-0.02)
at=p.at[of]; ok=lab(p.rgb[of]); L=ok[:,0]; t=ok[:,1:]/L[:,None]
print('at',np.percentile(at,[1,50,99],axis=0).round(3).tolist())
skin=(t[:,0]>0.01)&(L>0.35)
print('L',np.percentile(L[skin],[5,25,50,75,95,99]).round(3),'a/L',np.percentile(t[skin,0],[5,25,50,75,95]).round(3),'b/L',np.percentile(t[skin,1],[5,25,50,75,95]).round(3))
for side in (1,-1):
    for y0 in np.arange(0.85,0.925,0.01):
        row=[]
        for x0 in (0.0,0.01,0.02,0.03,0.04):
            m=(at[:,0]*side>x0)&(at[:,0]*side<x0+0.01)&(at[:,1]>y0)&(at[:,1]<y0+0.01)&(at[:,2]>0.0)&(L>0.4)
            row.append(f'{L[m].mean():.2f} {t[m,0].mean():.3f} {t[m,1].mean():.3f}' if m.sum()>20 else '-'*16)
        print(side,f'{y0:.3f}','  '.join(row))
