"""python3 -I specks.py <asset> <x0,x1,y0,y1,z0,z1 metres> <max mean of rgb 0..255>: which pieces the dark texels of a box lie in"""
import sys; sys.path[:0]=['/tmp/claude-0/s/094454384426/scratchpad/work','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, see, s7m
asset, box, dark = sys.argv[1], [float(v) for v in sys.argv[2].split(',')], float(sys.argv[3])
P,T,UV,img,marks,height = see.thing(asset)
meta=s7m.unpack(open(f'/tmp/claude-0/s/094454384426/scratchpad/worn/{asset}.s7m','rb').read())[0]; sh=meta['sheet']; W,H=sh['size']
C=P[T].mean(1); on=np.ones(len(C),bool)
for k in range(3): on&=(C[:,k]>box[2*k])&(C[:,k]<box[2*k+1])
ids=np.nonzero(on)[0]; print(len(ids),'triangles')
r=np.random.default_rng(1); s=r.dirichlet(np.ones(3),(len(ids),40)); uv=np.einsum('tkc,tcd->tkd',s,UV[ids]); q=np.einsum('tkc,tcd->tkd',s,P[T[ids]])
x=np.clip((uv[...,0]*W).astype(int),0,W-1); y=np.clip(((1-uv[...,1])*H).astype(int),0,H-1); c=np.asarray(img)[y,x,:3].astype(float).mean(-1)
bad=c<dark; print('dark dots',bad.sum(),'of',bad.size)
for p in sh['pieces']:
    (ax,ay),(w,h)=p['at'],p['size']; i=(x>=ax)&(x<ax+w)&(y>=ay)&(y<ay+h); print(p['texture'],'dots',i.sum(),'dark',(i&bad).sum())
t=np.nonzero(bad.any(1))[0][:12]
for k in t: print(ids[k], q[k][bad[k]].mean(0).round(3), 'sheet', x[k][bad[k]].mean().round(), y[k][bad[k]].mean().round(), 'size of triangle', (UV[ids[k]].max(0)-UV[ids[k]].min(0))*[W,H])
