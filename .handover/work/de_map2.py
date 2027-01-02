import sys, os
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R, R+'/creatures', S+'/work']
import numpy as np, bpy  # noqa
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
import deep_one_eldritch_shape as shape, wear_sheet, deep_one_eldritch as mod, deep_one_eldritch_wear as ww
b,w,by,sk,was=shape.made()
pic=np.asarray(wear_sheet.original('deep_one'))[...,:3]
if pic.dtype!=np.uint8: pic=(np.clip(pic,0,1)*255).astype(np.uint8) if pic.max()<=1.01 else pic.astype(np.uint8)
src=ww.laid(mod, sk).laid.sources[0]
tri,uv,mid=src.tri.astype(float),src.UV.astype(float),src.mid
tw=w[:,[sk.index(n) for n in ('hips','spine','chest')]].sum(1)
near=(mid[:,1]>0.80)&(mid[:,1]<1.75); idx=np.flatnonzero(near)
own=tw[cKDTree(b.P).query(mid[idx],workers=-1)[1]]>0.35; idx=idx[own]
t,uv=tri[idx],uv[idx]
y0,y1=0.85,1.72; AX=-0.10
W,H=720,int((y1-y0)/0.0015); img=np.zeros((H,W,3),np.uint8); dep=np.zeros((H,W)); g=np.random.default_rng(0)
for k in range(40):
    q=g.dirichlet((1,1,1),len(t)); p=np.einsum('nk,nkd->nd',q,t); u=np.einsum('nk,nkd->nd',q,uv)
    ang=np.degrees(np.arctan2(p[:,0],p[:,2]-AX)); rr=np.hypot(p[:,0],p[:,2]-AX)
    X=np.clip(((ang+180)/360*W).astype(int),0,W-1); Y=((y1-p[:,1])/(y1-y0)*H).astype(int); ok=(Y>=0)&(Y<H); X,Y,u,rr=X[ok],Y[ok],u[ok],rr[ok]
    c=pic[np.clip(((1-u[:,1])*pic.shape[0]).astype(int),0,pic.shape[0]-1),np.clip((u[:,0]*pic.shape[1]).astype(int),0,pic.shape[1]-1)]
    o=np.argsort(rr); X,Y,c,rr=X[o],Y[o],c[o],rr[o]; better=rr>dep[Y,X]; img[Y[better],X[better]]=c[better]; dep[Y[better],X[better]]=rr[better]
im=Image.fromarray(img).resize((W*2,H)); d=ImageDraw.Draw(im)
for deg in range(-180,181,30):
    x=(deg+180)/360*W*2; d.line([(x,0),(x,8)],fill=(255,255,0)); d.text((x+2,0),str(deg),fill=(255,255,0))
for yy in np.arange(0.9,1.71,0.1):
    Yp=(y1-yy)/(y1-y0)*H; d.line([(0,Yp),(10,Yp)],fill=(255,255,0)); d.text((12,Yp-5),f'{yy:.1f}',fill=(255,255,0))
im.save(S+'/shots/de_map2.png'); print(im.size, len(t))
