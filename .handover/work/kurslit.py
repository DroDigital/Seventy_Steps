import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import bpy
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw
from source import Source, BUILD
import json
SEL=json.load(open('/home/user/Seventy_Steps/tools/people/sources.json')); SEL={k:v.get('selected',k) for k,v in SEL.get('people',SEL).items() if isinstance(v,dict)}
for name in ('kuranes','nathaniel'):
    cast=json.load(open('/home/user/Seventy_Steps/tools/people/sources.json')); 
    c=[v for k,v in (cast.items() if isinstance(cast,dict) else enumerate(cast)) if isinstance(v,dict) and v.get('selected')] if False else None
    b=Source(BUILD/f'{SEL.get(name,name)}.glb'); tri=b.P[b.T]; n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); mid=tri.mean(1); uv=b.UV.mean(1)
    t=np.asarray(b.tex).astype(float)/255; h,w=t.shape[:2]
    col=t[np.clip(((1-uv[:,1])*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)]
    # draw from behind
    H=900; k=H/0.75; y0=0.05; img=np.zeros((H,int(0.42*k),3)); z=np.full(img.shape[:2],1e9)
    back=n[:,2]<0
    from numpy import floor
    for i in np.flatnonzero(back):
        p=tri[i]; X=(-p[:,0]+0.21)*k; Y=(0.80-p[:,1])*k
        x0,x1=int(max(0,X.min())),int(min(img.shape[1]-1,X.max()+1)); a0,a1=int(max(0,Y.min())),int(min(H-1,Y.max()+1))
        for yy in range(a0,a1+1):
            for xx in range(x0,x1+1):
                d=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
                if abs(d)<1e-9: continue
                s1=((xx+.5-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(yy+.5-Y[0]))/d; s2=((X[1]-X[0])*(yy+.5-Y[0])-(xx+.5-X[0])*(Y[1]-Y[0]))/d
                if s1<-.01 or s2<-.01 or s1+s2>1.01: continue
                zz=p[0,2]*(1-s1-s2)+p[1,2]*s1+p[2,2]*s2
                if zz<z[yy,xx]:
                    z[yy,xx]=zz; u=b.UV[i,0]*(1-s1-s2)+b.UV[i,1]*s1+b.UV[i,2]*s2
                    img[yy,xx]=t[min(h-1,int((1-u[1])*h)),min(w-1,int(u[0]*w))]
    Image.fromarray((img*255).astype(np.uint8)).save(f'{S}/shots/orig_back_{name}.png' if False else f'/tmp/claude-0/s/094454384426/scratchpad/shots/orig_back_{name}.png')
