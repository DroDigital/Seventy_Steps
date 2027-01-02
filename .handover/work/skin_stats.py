"""python3 -I skin_stats.py: hue, strength and light of the faces and the hands of the men and women to be corrected (Oklab), as they come and as they are mended."""
import sys, os
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
import wear_sheet, wear_retouch as wr
R={'keziah_mason':{'face':((-0.075,0.075),(0.72,0.90),(0.02,1)),'hand':((0.20,1),(0.25,0.60),(-1,1))},
   'ephraim_waite':{'face':((-0.04,0.04),(0.86,0.95),(0.04,1)),'hand':((0.28,1),(0.30,0.60),(-1,1))},
   'joseph_curwen':{'face':((-0.04,0.04),(0.86,0.95),(0.03,1)),'hand':((0.22,1),(0.30,0.60),(-1,1))},
   'simon_orne':{'face':((-0.04,0.04),(0.86,0.95),(0.03,1)),'hand':((0.22,1),(0.30,0.60),(-1,1))},
   'wilbur_whateley':{'face':((-0.02,0.08),(0.80,0.94),(0.12,1)),'hand':((0.28,1),(0.30,0.58),(-1,1))}}
for piece in sys.argv[1:] or R:
    for what,rgb in (('came',np.asarray(Image.open(wear_sheet.downloaded(piece)).convert('RGB'))),('mended',wear_sheet.original(piece))):
        p=wr.Picture(piece,rgb); q,n=p.at; ok=p.laid
        for part,((x0,x1),(y0,y1),(z0,z1)) in R[piece].items():
            x=q[...,0] if part=='face' else np.abs(q[...,0])
            on=ok&(x>x0)&(x<x1)&(q[...,1]>y0)&(q[...,1]<y1)&(q[...,2]>z0)&(q[...,2]<z1)
            h=np.degrees(np.arctan2(p.ab[...,1],p.ab[...,0])); s=p.strength
            skin=on&(np.abs(h-42)<34)&(s>0.02)&(p.L>0.35)
            if not skin.any():
                e=ok&(np.abs(h-42)<34)&(s>0.05)&(p.L>0.45); print(piece,part,'NONE; skin lies', np.percentile(q[e],[2,50,98],axis=0).round(2).tolist()); continue
            c=np.array([p.L[skin],s[skin],h[skin]]); 
            print(f'{piece:16s} {what:7s} {part:5s} texels {skin.sum():7d} of {on.sum():7d}  L {np.percentile(c[0],[10,50,90]).round(2)} strength {np.median(c[1]):.3f} hue {np.percentile(c[2],[10,50,90]).round(0)} rgb {np.median(np.asarray(rgb)[skin],0).astype(int).tolist()}')
