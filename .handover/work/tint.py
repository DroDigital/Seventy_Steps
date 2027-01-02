"""python3 -I tint.py <piece> <x0,x1,y0,y1,z0,z1 (body one high)> [...]: light, strength and hue (Oklab) of the original's picture in each box: 20th, 50th, 80th percentile"""
import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np
import wear_retouch as r
from PIL import Image
import wear_sheet
piece=sys.argv[1]; rgb=np.asarray(Image.open(wear_sheet.downloaded(piece)).convert('RGB').resize((1024,1024),Image.BOX)); p=r.Picture(piece,rgb); q=p.at[0]; on=p.laid
h=np.degrees(np.arctan2(p.ab[...,1],p.ab[...,0]))
for b in sys.argv[2:]:
    x0,x1,y0,y1,z0,z1=map(float,b.split(','))
    m=on&(q[...,0]>x0)&(q[...,0]<x1)&(q[...,1]>y0)&(q[...,1]<y1)&(q[...,2]>z0)&(q[...,2]<z1)
    print(b,int(m.sum()),'L',np.percentile(p.L[m],[20,50,80]).round(2),'strength',np.percentile(p.strength[m],[20,50,80]).round(3),'hue',np.percentile(h[m],[20,50,80]).round(0),'rgb',np.median(rgb[m],0))
