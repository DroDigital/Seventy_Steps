"""The Ancient One's worn mesh (level 0) in the colours its laid originals give each place now (per pixel: nearest place asked): the hollow at its left side."""
import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[S+'/work',R,R+'/creatures']
import numpy as np, time, importlib, bpy
import wear_bodies, wear_sheet, wear, s7m
from PIL import Image
t=time.time(); name=sys.argv[1]; mod=importlib.import_module(name); body=wear_bodies.of(name,mod,mod.skeleton()); print('laid',round(time.time()-t,1))
meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read()); L=wear.level(meta,blob,0,0.0)
P,T,N=L['pos'].astype(float),L['tris'].astype(int),L['nrm'].astype(float)
views=[float(v) for v in sys.argv[3].split(',')]; box=[float(v) for v in sys.argv[4].split(',')]; h=int(sys.argv[5]); sc=h/(box[3]-box[2]); w=int((box[1]-box[0])*sc)
pics=[np.asarray(wear_sheet.original(s.sheet))[...,:3] for s in body.laid.sources]; row=[]
for yaw in views:
    c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw)); X=P[:,0]*c-P[:,2]*s; Z=P[:,0]*s+P[:,2]*c
    zb=np.full((h,w),-1e9); who=np.full((h,w),-1); bc=np.zeros((h,w,3))
    sx,sy=(X-box[0])*sc,(box[3]-P[:,1])*sc
    for k,(a,b,d) in enumerate(T):
        ar=(sx[b]-sx[a])*(sy[d]-sy[a])-(sx[d]-sx[a])*(sy[b]-sy[a])
        if ar>=-1e-9: continue
        x0,x1=max(int(min(sx[a],sx[b],sx[d])),0),min(int(max(sx[a],sx[b],sx[d]))+1,w-1); y0,y1=max(int(min(sy[a],sy[b],sy[d])),0),min(int(max(sy[a],sy[b],sy[d]))+1,h-1)
        if x1<x0 or y1<y0: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        p=((sx[b]-gx)*(sy[d]-gy)-(sx[d]-gx)*(sy[b]-gy))/ar; q=((sx[d]-gx)*(sy[a]-gy)-(sx[a]-gx)*(sy[d]-gy))/ar; r=1-p-q
        z=p*Z[a]+q*Z[b]+r*Z[d]; on=(p>=0)&(q>=0)&(r>=0)&(z>zb[y0:y1+1,x0:x1+1])
        zb[y0:y1+1,x0:x1+1][on]=z[on]; who[y0:y1+1,x0:x1+1][on]=k; bc[y0:y1+1,x0:x1+1][on]=np.stack([p,q,r],-1)[on]
    m=who>=0; tr=T[who[m]]; q=np.einsum('nk,nkd->nd',bc[m],P[tr]); n=np.einsum('nk,nkd->nd',bc[m],N[tr]); n/=np.linalg.norm(n,axis=1,keepdims=True)
    look=body.laid.look(q,n); im=np.full((h,w,3),60,np.uint8); col=np.zeros((len(q),3),np.uint8); col[:]=(255,0,255)
    for j,pic in enumerate(pics):
        o=look.source==j; i0=np.clip(((1-look.uv[o,1])*pic.shape[0]).astype(int),0,pic.shape[0]-1); i1=np.clip((look.uv[o,0]*pic.shape[1]).astype(int),0,pic.shape[1]-1); col[o]=pic[i0,i1]
    im[m]=col; row.append(im)
Image.fromarray(np.concatenate(row,1)).save(sys.argv[2]); print(sys.argv[2],row[0].shape,round(time.time()-t,1),'s')
