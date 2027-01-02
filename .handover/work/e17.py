import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image, ImageDraw
f=lambda m:(m[:,2]<-0.06)&(np.abs(m[:,0]-0.01)<0.17)&(m[:,1]<0.44)
p,c=near.of('elder_thing_a1',f,900000)
def ruled(view,sel,mid,k,H,W,step=0.02):
    im=Image.fromarray(splat.draw(p[sel],c[sel],view,H,w=W,mid=mid,k=k,dot=2)).convert('RGB'); d=ImageDraw.Draw(im); s=H/k
    for i in range(-60,60):
        x=i*step; u=W/2+(x-mid[0])*s
        if 0<=u<W: d.line([(u,0),(u,H)],fill=(255,255,0) if i%5==0 else (70,70,200))
        if i%5==0 and 0<=u<W: d.text((u+2,2),f'{x:.1f}',fill=(255,255,255))
        v=H/2-(x-mid[1])*s
        if 0<=v<H: d.line([(0,v),(W,v)],fill=(255,255,0) if i%5==0 else (70,70,200))
        if i%5==0 and 0<=v<H: d.text((2,v+2),f'{x:.1f}',fill=(255,255,255))
    return im
ruled('left',np.abs(p[:,0]-0.01)<0.03,(0.46,0.20),0.46,560,980).save('../shots/e17_side.png')
B=ruled('back',(p[:,2]<-0.10)&(p[:,2]>-0.32),(-0.01,0.20),0.46,560,480); C=ruled('back',(p[:,2]<-0.32),(-0.01,0.20),0.46,560,480)
im=Image.new('RGB',(966,560)); im.paste(B,(0,0)); im.paste(C,(486,0)); im.save('../shots/e17_back.png')
for z in np.arange(-0.10,-0.82,-0.04):
    q=p[(np.abs(p[:,2]-z)<0.006)]
    if len(q)<20: continue
    print(f'{z:.2f} x {q[:,0].min():.3f}..{q[:,0].max():.3f} y {q[:,1].min():.3f}..{q[:,1].max():.3f}')
