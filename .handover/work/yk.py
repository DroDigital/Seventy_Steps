import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import wear_source, wear_sheet, wear_retouch as w, numpy as np
from PIL import Image
for piece in ('yekubian','yekubian_arm','yekubian_leg'):
    rgb=np.asarray(Image.open(f'/home/user/Seventy_Steps/tools/creatures/build/{piece}/original.jpg').convert('RGB')).astype(np.float32)
    p=w.Picture(piece,rgb)
    if 'm' in sys.argv[1:] and piece in w.MENDED: w.MENDED[piece](p)
    q,n=p.at; L,ab=p.L,p.ab; on=np.linalg.norm(n,axis=-1)>.5
    print(piece,'x y z',np.round(np.percentile(q[on],(0,100),axis=0),2).tolist())
    ys=np.percentile(q[on][:,1],(0,33,66,100))
    for a,b in zip(ys,ys[1:]):
        k=on&(q[...,1]>=a)&(q[...,1]<=b); print('  ',round(a,2),round(b,2),'L',np.round(np.percentile(L[k],(10,50,90)),2),'ab',np.round(np.median(ab[k],0),3),'chroma',np.round(np.percentile(np.hypot(*ab[k].T),(50,90)),3),'hue',np.round(np.degrees(np.arctan2(*np.median(ab[k],0)[::-1]))))
