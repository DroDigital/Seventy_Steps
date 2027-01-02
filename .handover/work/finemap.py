"""finemap.py <out.png> <s7m> <texdir> [--bright 1.7]: eight looks round a body at rest: its picture, and how fine the picture's grain is at each place against the 70th percentile of the body (grey as fine, red half, white a quarter)."""
import sys; S='/tmp/claude-0/s/094454384426/scratchpad'
out,path,tex=sys.argv[1:4]; sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; import os; os.environ['POSETEX']=tex; os.environ['TEX']=tex
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear; from PIL import Image; from scipy.ndimage import gaussian_filter; from scipy.spatial import cKDTree
import posesee as V; from view import pages_of
meta,blob=s7m.unpack(open(path,'rb').read()); lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); sheet=meta['sheet']; img=pages_of(meta,blob,'base')[...,:3].astype(np.float32); uv[:,1]=1-uv[:,1]; W,H=sheet['size']; of=V.piece_of(sheet,uv,T); _,hi,area=V.grain(P,T,uv,np.array([W,H],float))
r=np.random.default_rng(0); sh=r.dirichlet(np.ones(3),16); raw=np.zeros(len(T)); at=np.einsum('sc,tcd->tsd',sh,uv[T]*[W,H]).astype(int)
L=(img.mean(2)/255)**.6; d=np.abs(L-gaussian_filter(L,2.5))/np.maximum(gaussian_filter(L,12),.08); raw=d[np.clip(at[...,1],0,H-1),np.clip(at[...,0],0,W-1)].mean(1)
m=P[T].mean(1); wide=.008*meta['height']; dd,j=cKDTree(m).query(m,k=12); by=np.exp(-(dd/wide)**2)*area[j]; raw=(raw[j]*by).sum(1)/by.sum(1)
o=np.argsort(raw); cs=np.cumsum(area[o]); top=raw[o][np.searchsorted(cs,.7*cs[-1])]; g=raw/top; print('share of the skin under .8 .65 .5 .35:',[round(float(area[g<v].sum()/area.sum()),3) for v in(.8,.65,.5,.35)])
heat=np.stack([np.interp(g,[.2,.45,.75],[255,220,120]),np.interp(g,[.2,.45,.75],[255,40,120]),np.interp(g,[.2,.45,.75],[255,40,120])],1)
h=meta['height']; mid=(P.min(0)+P.max(0))/2; rad=np.linalg.norm(P-mid,axis=1).max(); cells=[]; N0=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); N0/=np.maximum(np.linalg.norm(N0,axis=1,keepdims=True),1e-9); hh=560
for yaw,pit in ((0,5),(60,5),(120,5),(180,5),(240,5),(300,5)):
    y,p=np.radians(yaw),np.radians(pit); e=mid+np.array([np.sin(y)*np.cos(p),np.sin(p),np.cos(y)*np.cos(p)])*rad*3.0; f=(mid-e)/np.linalg.norm(mid-e); rr=np.cross(f,[0,1,0]); rr/=np.linalg.norm(rr); up=np.cross(rr,f); k=hh/2/np.tan(np.radians(38)/2); d=P-e; z=d@f; sx,sy=hh/2+d@rr*k/z,hh/2-d@up*k/z
    col=[]
    for mode in(0,1):
        o=np.full((hh,hh,3),58,np.float32); V.paint(sx,sy,1/z,T,uv[T],img,heat*(.55+.45*np.abs(N0@f))[:,None],mode,o,np.zeros((hh,hh)),np.full((hh,hh),-1,np.int32)); col.append(np.clip(o*(1.7 if mode==0 else 1),0,255))
    cells.append(np.concatenate(col,0))
Image.fromarray(np.concatenate(cells,1).astype(np.uint8)).save(out)
