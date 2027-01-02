"""python3 -I bald.py <piece> <out.png>: where an original has less grain than elsewhere (smeared by its generator), seen on its body from six sides: as it is | grain (grey usual, red half of it, white a quarter)."""
import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, originals, wear_retouch as wr
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
piece,out=sys.argv[1:3]
import wear_sheet; rgb=np.asarray(wear_sheet.original(piece),np.float32) if '--mend' in sys.argv else np.asarray(Image.open(originals.picture(wr.source_of(piece))).convert('RGB'),np.float32)
p=wr.Picture(piece,rgb); q,n=p.at; laid=p._at[2]; L=p.L
def over(v,much,wide):
    low=q.reshape(-1,3).min(0); at=(q-low)/(wide/2); cell=np.round(at).astype(np.int64); size=cell.reshape(-1,3).max(0)+1; flat=np.ravel_multi_index(cell.reshape(-1,3).T,size)
    a,b=(gaussian_filter(np.bincount(flat,x.ravel(),size.prod()).reshape(size),1.0) for x in (v*much,much)); return map_coordinates(a/np.maximum(b,1e-6),at.reshape(-1,3).T,order=1,mode='nearest').reshape(L.shape)
m=laid.astype(np.float32); d=np.abs(L-gaussian_filter(L,2.5))/np.maximum(gaussian_filter(L,12),.05)
g=over(d,m,.03); med=np.median(g[laid]); r=g/med; print(piece,'median',round(float(med),4),'under half',round(100*float((r[laid]<.5).mean()),1),'%')
b=originals.body(wr.source_of(piece)); d_=np.load(originals.path(wr.source_of(piece),'body.npz')); print({k:d_[k].shape for k in d_.files})
# splat the texels
H=520; O=np.full((H*2,H*6,3),58,np.uint8); Q=q[laid]; N=n[laid]; C=rgb[laid]; R=r[laid]; lo,hi=Q.min(0),Q.max(0); mid=(lo+hi)/2; k=(H-20)/max(hi-lo)
col=np.stack([np.interp(R,[0,.25,.5,1],[255,255,225,110]),np.interp(R,[0,.25,.5,1],[255,235,40,110]),np.interp(R,[0,.25,.5,1],[255,225,35,110])],1)
for i,(yaw,el) in enumerate(((0,0),(45,0),(90,0),(180,0),(270,0),(315,0))):
    a=np.radians(yaw); f=np.array([-np.sin(a),0,np.cos(a)]); rt=np.array([np.cos(a),0,np.sin(a)]); see=(N@f)>.05; P=Q[see]-mid; x=(H/2+P@rt*k).astype(int); y=(H/2-P[:,1]*k).astype(int); z=P@f; o=np.argsort(z)
    for j,c in enumerate((C[see],col[see])): O[j*H+y[o],i*H+x[o]]=np.clip(c[o]*(1.5 if j==0 else 1),0,255)
Image.fromarray(O).save(out)
