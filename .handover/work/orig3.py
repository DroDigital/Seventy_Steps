"""orig3.py <out.png> <h> <piece>[,yaw]...: originals as they are worn (mended), unlit, one high, a grid line each tenth"""
import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/tmp/claude-0/s/094454384426/scratchpad/work']
import numpy as np, tripo, wear_sheet, wear_retouch
from PIL import Image, ImageDraw
out,h,*pieces=sys.argv[1:]; h=int(h); cols=[]
for spec in pieces:
    piece,*yaws=spec.split(','); yaws=[float(y) for y in yaws] or [0.0,180.0]
    b=tripo.Body(wear_retouch.source_of(piece),1.0); tex=wear_sheet.original(piece); P,T=b.P,b.T; UV=b.UV
    a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); r=np.random.default_rng(1); m=1500000
    k=r.choice(len(T),m,p=a/a.sum()); s,u=np.sqrt(r.random(m)),r.random(m); w=np.stack([1-s,s*(1-u),s*u],1)[...,None]
    p=(P[T[k]]*w).sum(1); uv=((UV[T[k]] if len(UV)==len(P) else UV.reshape(-1,3,2)[k])*w).sum(1); H,W=tex.shape[:2]
    c=tex[np.clip(((1-uv[:,1])*H).astype(int),0,H-1),np.clip((uv[:,0]*W).astype(int),0,W-1)]
    n=np.cross(P[T[k,1]]-P[T[k,0]],P[T[k,2]]-P[T[k,0]])
    for yaw in yaws:
        y=np.radians(yaw); x=p[:,0]*np.cos(y)-p[:,2]*np.sin(y); z=p[:,0]*np.sin(y)+p[:,2]*np.cos(y); x=x if False else x
        on=(n[:,0]*np.sin(y)+n[:,2]*np.cos(y))>0
        sc=h*0.96; wd=int(np.ptp(x)*sc)+16; i=((x-x.min())*sc+8).astype(int)[on]; j=(h*0.98-p[:,1]*sc).astype(int)[on]
        im=np.full((h,wd,3),58,np.uint8); zb=np.full(h*wd,-1e9); f=j*wd+i; o=np.argsort(z[on]); f=f[o]; im.reshape(-1,3)[f]=c[on][o]
        im=Image.fromarray(im); d=ImageDraw.Draw(im)
        for t in range(0,11): d.line([(0,h*0.98-t/10*sc),(10,h*0.98-t/10*sc)],fill=(255,255,0)); 
        d.text((12,2),piece,fill=(255,255,0)); d.text((12,14),f'x {x.min():.2f}..{x.max():.2f}',fill=(255,255,0)); cols.append(np.asarray(im))
Image.fromarray(np.concatenate(cols,1)).save(out)
