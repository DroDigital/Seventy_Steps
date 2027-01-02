import sys, os
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R, R+'/creatures', S+'/work']
import numpy as np, bpy  # noqa
from PIL import Image
import deep_one_eldritch_shape as shape, wear_sheet, mesh_ops
b,w,by,sk,was=shape.made()
P,T,UV=b.P,b.T,b.UV.reshape(-1,3,2)
pic=np.asarray(wear_sheet.original('deep_one'))[...,:3]
if pic.dtype!=np.uint8: pic=(np.clip(pic,0,1)*255).astype(np.uint8) if pic.max()<=1.01 else pic.astype(np.uint8)
trunk=w[:,[sk.index(n) for n in ('hips','spine','chest')]].sum(1)
on=(trunk[T].min(1)>0.35)&(P[T][:,:,1].min(1)>0.85)&(P[T][:,:,1].max(1)<1.72)
t=T[on]; uv=UV[on]
y0,y1=0.85,1.72
axis=lambda y: np.interp(y,[0.85,1.1,1.3,1.6],[-0.10,-0.10,-0.10,-0.12])
a=np.degrees(np.arctan2(P[:,0],P[:,2]-axis(P[:,1]))); r=np.hypot(P[:,0],P[:,2]-axis(P[:,1]))
W,H=720,int((y1-y0)/0.0015)
img=np.zeros((H,W,3),np.uint8); dep=np.zeros((H,W))
# sample points on triangles
g=np.random.default_rng(0)
for k in range(14):
    q=g.dirichlet((1,1,1),len(t)); 
    p=np.einsum('nk,nkd->nd',q,P[t]); u=np.einsum('nk,nkd->nd',q,uv)
    ang=np.degrees(np.arctan2(p[:,0],p[:,2]-axis(p[:,1]))); rr=np.hypot(p[:,0],p[:,2]-axis(p[:,1]))
    X=np.clip(((ang+180)/360*W).astype(int),0,W-1); Y=np.clip(((y1-p[:,1])/(y1-y0)*H).astype(int),0,H-1)
    c=pic[np.clip(((1-u[:,1])*pic.shape[0]).astype(int),0,pic.shape[0]-1),np.clip((u[:,0]*pic.shape[1]).astype(int),0,pic.shape[1]-1)]
    o=np.argsort(rr); X,Y,c,rr=X[o],Y[o],c[o],rr[o]
    better=rr>dep[Y,X]; img[Y[better],X[better]]=c[better]; dep[Y[better],X[better]]=rr[better]
im=Image.fromarray(img).resize((W*2,H)); 
from PIL import ImageDraw
d=ImageDraw.Draw(im)
for deg in range(-180,181,30):
    x=(deg+180)/360*W*2; d.line([(x,0),(x,8)],fill=(255,255,0)); d.text((x+2,0),str(deg),fill=(255,255,0))
for yy in np.arange(0.9,1.71,0.1):
    Yp=(y1-yy)/(y1-y0)*H; d.line([(0,Yp),(10,Yp)],fill=(255,255,0)); d.text((12,Yp-5),f'{yy:.1f}',fill=(255,255,0))
im.save(S+'/shots/de_map.png'); print(im.size)
np.savez(S+'/work/de_map.npz',dep=dep)
