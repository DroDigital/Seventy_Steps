# what WebP does to a form page
import sys,io,numpy as np
sys.path.insert(0,'$S/wt/surfaces/tools/surfaces')
from lib import pack
from lib.photo import photo
from lib.field import slopes
from PIL import Image
s=photo('castle_wall_varriation',1024,2.0)
dx,dy=slopes(s.h,2/1024); z=1/np.sqrt(1+dx*dx+dy*dy); op=pack.openness(s.h,2/1024)
form=pack.to8(np.stack([.5-.5*dx*z,.5-.5*dy*z,op,s.gloss],-1)); im=Image.fromarray(form,'RGBA')
def nrm(a): 
    a=a.astype(float)/255; x=a[...,0]*2-1; y=a[...,1]*2-1; return np.stack([x,y,np.sqrt(np.maximum(1-x*x-y*y,0.0001))],-1)
N0=nrm(form)
for name,kw in {'q92':dict(quality=92),'q92sharp':dict(quality=92,use_sharp_yuv=True),'q94s':dict(quality=94,use_sharp_yuv=True),'q97s':dict(quality=97,use_sharp_yuv=True),'lossless':dict(lossless=True,quality=60)}.items():
    b=io.BytesIO(); im.save(b,'WEBP',method=4,exact=True,**kw); a=np.asarray(Image.open(b).convert('RGBA'))
    n=nrm(a); ang=np.degrees(np.arccos(np.clip((n*N0).sum(-1)/np.linalg.norm(n,axis=-1)/np.linalg.norm(N0,axis=-1),-1,1)))
    print(name,len(b.getvalue())//1024,'KB mean deg',ang.mean().round(2),'p95',np.quantile(ang,.95).round(2),'open err',np.abs(a[...,2].astype(float)-form[...,2]).mean().round(2),'gloss',np.abs(a[...,3].astype(float)-form[...,3]).mean().round(2))
# the lean split over green (up) and alpha (right): luma carries green
sw=np.stack([form[...,2],form[...,1],form[...,3],form[...,0]],-1); im2=Image.fromarray(sw,'RGBA')
for name,kw in {'swap92s':dict(quality=92,use_sharp_yuv=True,alpha_quality=90),'swap94s aq100':dict(quality=94,use_sharp_yuv=True,alpha_quality=100)}.items():
    b=io.BytesIO(); im2.save(b,'WEBP',method=4,exact=True,**kw); a=np.asarray(Image.open(b).convert('RGBA'))
    n=nrm(np.stack([a[...,3],a[...,1]],-1)); ang=np.degrees(np.arccos(np.clip((n*N0).sum(-1)/np.linalg.norm(n,axis=-1)/np.linalg.norm(N0,axis=-1),-1,1)))
    print(name,len(b.getvalue())//1024,'KB mean deg',ang.mean().round(2),'p95',np.quantile(ang,.95).round(2),'open err',np.abs(a[...,0].astype(float)-form[...,2]).mean().round(2),'gloss',np.abs(a[...,2].astype(float)-form[...,3]).mean().round(2))
mean=np.degrees(np.arccos(N0[...,2])).mean(); print('mean lean',mean.round(1))
print('--- half-breadth openness and gloss, lean right in alpha')
def half(c): 
    b=c.reshape(512,2,512,2).mean((1,3)); return np.asarray(Image.fromarray(b.astype(np.float32)).resize((1024,1024),Image.BICUBIC))
ho,hg=half(form[...,2].astype(np.float32)),half(form[...,3].astype(np.float32))
sw=np.stack([np.clip(ho,0,255)+.5,form[...,1],np.clip(hg,0,255)+.5,form[...,0]],-1).astype(np.uint8); im2=Image.fromarray(sw,'RGBA')
for name,kw in {'q90 a90':dict(quality=90,alpha_quality=90),'q92 a92':dict(quality=92,alpha_quality=92),'q92 a100':dict(quality=92,alpha_quality=100),'q95 a100':dict(quality=95,alpha_quality=100),'q95 a95':dict(quality=95,alpha_quality=95)}.items():
    b=io.BytesIO(); im2.save(b,'WEBP',method=4,exact=True,**kw); a=np.asarray(Image.open(b).convert('RGBA'))
    n=nrm(np.stack([a[...,3],a[...,1]],-1)); ang=np.degrees(np.arccos(np.clip((n*N0).sum(-1)/np.linalg.norm(n,axis=-1)/np.linalg.norm(N0,axis=-1),-1,1)))
    print(name,len(b.getvalue())//1024,'KB mean deg',ang.mean().round(2),'p95',np.quantile(ang,.95).round(2),'open err',np.abs(a[...,0].astype(float)-form[...,2]).mean().round(2),'gloss',np.abs(a[...,2].astype(float)-form[...,3]).mean().round(2))
