import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image, ImageDraw
f=lambda m:(m[:,2]<-0.22)&(np.abs(m[:,0]+0.06)<0.30)&(m[:,1]<0.36)
p,c=near.of('elder_thing',f,900000)
def ruled(view,sel,mid,k,H,W,ax,ay,flip):
    im=Image.fromarray(splat.draw(p[sel],c[sel],view,H,w=W,mid=mid,k=k,dot=2)).convert('RGB'); d=ImageDraw.Draw(im); s=H/k
    for i in range(-60,60):
        x=i*0.02; u=W/2+(x-mid[0])*s
        if 0<=u<W: d.line([(u,0),(u,H)],fill=(255,255,0) if i%5==0 else (70,70,200)); 
        if i%5==0 and 0<=u<W: d.text((u+2,2),f'{x:.1f}',fill=(255,255,255))
        v=H/2-(x-mid[1])*s
        if 0<=v<H: d.line([(0,v),(W,v)],fill=(255,255,0) if i%5==0 else (70,70,200))
        if i%5==0 and 0<=v<H: d.text((2,v+2),f'{x:.1f}',fill=(255,255,255))
    return im
import inspect
print(inspect.getsource(splat.draw)[:1500])
al=np.ones(len(p),bool)
a=ruled('top',al,(-0.06,0.6),0.80,800,560,0,2,1)
b=ruled('left',np.abs(p[:,0]+0.085)<0.05,(0.6,0.17),0.42,560,960,2,1,1)
b.save('../shots/e13_legside.png'); a.save('../shots/e13_legtop.png')
