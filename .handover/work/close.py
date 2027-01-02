"""close.py <out.png> <h> <yaw degrees> <x0,x1,y0,y1 as shares of the height, x across the picture> <file.s7m>... [SKIN, LOD in env]: a region of each model, unlit, side by side"""
import sys, os
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/tmp/claude-0/s/094454384426/scratchpad/work']
import numpy as np
from PIL import Image
from view import pages_of, model
out,h,yaw,box,*files=sys.argv[1:]; h=int(h); yaw=np.radians(float(yaw)); x0,x1,y0,y1=(float(v) for v in box.split(','))
skin,k=os.environ.get('SKIN','base'),int(os.environ.get('LOD','0'))
rows=[]
for f in files:
    meta,blob,l=model(f,k); img=pages_of(meta,blob,skin)[...,:3].astype(np.float32); H=meta['height']
    P,T,UV=l['pos'],l['tris'],l['uv']; c,s=np.cos(yaw),np.sin(yaw)
    x,z=P[:,0]*c-P[:,2]*s,P[:,0]*s+P[:,2]*c; y=P[:,1]
    sc=h/((y1-y0)*H); w=int((x1-x0)*H*sc)
    sx,sy=(x-x0*H)*sc,(y1*H-y)*sc
    a3=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1).sum()
    e,g=UV[T[:,1]]-UV[T[:,0]],UV[T[:,2]]-UV[T[:,0]]; SH,SW=img.shape[:2]
    dens=np.sqrt(np.abs(e[:,0]*g[:,1]-e[:,1]*g[:,0]).sum()*SH*SW/a3)/sc
    by=max(1,int(dens))
    if by>1: img=img[:SH//by*by,:SW//by*by].reshape(SH//by,by,SW//by,by,3).mean((1,3)); SH,SW=img.shape[:2]
    o=np.full((h,w,3),58,np.float32); zb=np.full((h,w),-1e9)
    lo=np.stack([sx[T].min(1),sy[T].min(1)],1); hi=np.stack([sx[T].max(1),sy[T].max(1)],1)
    for t in np.flatnonzero((hi[:,0]>0)&(lo[:,0]<w)&(hi[:,1]>0)&(lo[:,1]<h)):
        a,b,d=T[t]; ar=(sx[b]-sx[a])*(sy[d]-sy[a])-(sx[d]-sx[a])*(sy[b]-sy[a])
        if abs(ar)<1e-9: continue
        i0,i1=max(int(lo[t,0]),0),min(int(hi[t,0])+1,w-1); j0,j1=max(int(lo[t,1]),0),min(int(hi[t,1])+1,h-1)
        if i1<i0 or j1<j0: continue
        px,py=np.arange(i0,i1+1)+.5,(np.arange(j0,j1+1)+.5)[:,None]
        w0=((sx[b]-px)*(sy[d]-py)-(sx[d]-px)*(sy[b]-py))/ar; w1=((sx[d]-px)*(sy[a]-py)-(sx[a]-px)*(sy[d]-py))/ar; w2=1-w0-w1
        zz=w0*z[a]+w1*z[b]+w2*z[d]; bx=(slice(j0,j1+1),slice(i0,i1+1)); ok=(w0>=0)&(w1>=0)&(w2>=0)&(zz>zb[bx])
        if not ok.any(): continue
        u=w0*UV[a,0]+w1*UV[b,0]+w2*UV[d,0]; v=w0*UV[a,1]+w1*UV[b,1]+w2*UV[d,1]
        o[bx][ok]=img[np.clip(((1-v)*SH).astype(int),0,SH-1),np.clip((u*SW).astype(int),0,SW-1)][ok]; zb[bx][ok]=zz[ok]
    rows.append(o.astype(np.uint8)); rows.append(np.full((h,6,3),255,np.uint8))
Image.fromarray(np.concatenate(rows[:-1],1)).save(out)
