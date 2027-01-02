"""The people's pictures: is one side of a cloth lit in another tint than the other? For each person the texels facing left and right at the same height, by bands: median tint (Oklab a/L, b/L)."""
import sys, json; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend, io, contextlib
from source import BUILD, Source
from wear_retouch import lab
cast=json.loads((mend.HERE/'sources.json').read_text())['cast']; cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
for name in (sys.argv[1:] or [n for n in cast if n!='investigator']):
    try:
        with contextlib.redirect_stdout(io.StringIO()): b=Source(BUILD/f"{cast[name]['selected']}.glb")
    except Exception as e: print(name,'no source',e); continue
    P=b.P/b.P[:,1].max(); c=P[b.T]; n=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]); area=np.linalg.norm(n,axis=1); n/=np.maximum(area,1e-12)[:,None]
    m=c.mean(1); uv=b.UV.mean(1); h,w=b.tex.shape[:2]
    t=lab(b.tex[np.clip(((1-uv[:,1])*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)][:,:3].astype(np.float32))
    L=np.maximum(t[:,0],.05); tint=t[:,1:]/L[:,None]
    yaw=np.degrees(np.arctan2(n[:,0],n[:,2])); out=[]
    for lo,hi,what in ((.93,1.0,'top'),(.62,.80,'chest'),(.35,.55,'hips'),(.10,.25,'legs')):
        k=(m[:,1]>lo)&(m[:,1]<hi)&(np.abs(n[:,1])<.8)
        q=[np.median(tint[k&(np.abs(yaw-a)<45)],0) if (k&(np.abs(yaw-a)<45)).sum()>40 else [np.nan]*2 for a in (90,-90)]
        l=[np.median(t[k&(np.abs(yaw-a)<45),0]) if (k&(np.abs(yaw-a)<45)).sum()>40 else np.nan for a in (90,-90)]
        d=np.hypot(*(np.array(q[0])-np.array(q[1]))); out.append(f"{what} {d:.3f} (b {q[0][1]:+.3f}/{q[1][1]:+.3f}, L {l[0]:.2f}/{l[1]:.2f})")
    print(f'{name:10}', ' | '.join(out), flush=True)
