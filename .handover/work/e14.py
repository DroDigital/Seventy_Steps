import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image, ImageDraw
f=lambda m:(m[:,1]<0.30)
p,c=near.of('elder_thing',f,1500000)
H=W=1100; k=2.1; mid=(0,0)
im=Image.fromarray(splat.draw(p,c,'top',H,w=W,mid=mid,k=k,dot=2)).convert('RGB'); d=ImageDraw.Draw(im); s=H/k
for i in range(-10,11):
    x=i*0.1; u=W/2+x*s
    d.line([(u,0),(u,H)],fill=(70,70,160)); d.text((u+2,2),f'{x:.1f}',fill=(255,255,255))
    d.line([(0,u),(W,u)],fill=(70,70,160)); d.text((2,u+2),f'{x:.1f}',fill=(255,255,255))
im.save('../shots/e14_feet.png')
