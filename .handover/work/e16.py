import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image, ImageDraw
def grid(im,mid,k,step=0.1,flip=1):
    im=Image.fromarray(im).convert('RGB'); d=ImageDraw.Draw(im); W,H=im.size; s=H/k
    for i in range(-30,31):
        x=i*step; u=W/2+(x-mid[0])*s; v=H/2-(x-mid[1])*s
        if 0<=u<W: d.line([(u,0),(u,H)],fill=(70,70,160)); d.text((u+2,2),f'{x:.1f}',fill=(255,255,255))
        if 0<=v<H: d.line([(0,v),(W,v)],fill=(70,70,160)); d.text((2,v+2),f'{x:.1f}',fill=(255,255,255))
    return np.asarray(im)
p,c=near.of('elder_thing_a1',lambda m:m[:,1]<0.95,2200000)
a=grid(splat.draw(p,c,'top',900,w=900,mid=(0,0),k=2.3,dot=2),(0,0),2.3)
Image.fromarray(a).save('../shots/e16_top.png')
b=splat.draw(p,c,'front',560,w=1300,mid=(0,0.45),k=1.0,dot=2); b2=splat.draw(p,c,'left',560,w=1300,mid=(0,0.45),k=1.0,dot=2)
Image.fromarray(np.concatenate([grid(b,(0,0.45),1.0),grid(b2,(0,0.45),1.0)])).save('../shots/e16_side.png')
