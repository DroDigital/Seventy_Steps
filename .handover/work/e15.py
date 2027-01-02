import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image, ImageDraw
f=lambda m:(m[:,2]>0.18)&(np.abs(m[:,0]+0.03)<0.26)&(m[:,1]<0.42)
p,c=near.of('elder_thing',f,900000)
def ruled(view,sel,mid,k,H,W,u_of,step=0.02):
    im=Image.fromarray(splat.draw(p[sel],c[sel],view,H,w=W,mid=mid,k=k,dot=2)).convert('RGB'); d=ImageDraw.Draw(im); s=H/k
    for i in range(-60,60):
        x=i*step; u=W/2+(x-mid[0])*s
        if 0<=u<W: d.line([(u,0),(u,H)],fill=(255,255,0) if i%5==0 else (70,70,200))
        if i%5==0 and 0<=u<W: d.text((u+2,2),f'{x:.1f}',fill=(255,255,255))
        v=H/2-(x-mid[1])*s
        if 0<=v<H: d.line([(0,v),(W,v)],fill=(255,255,0) if i%5==0 else (70,70,200))
        if i%5==0 and 0<=v<H: d.text((2,v+2),f'{x:.1f}',fill=(255,255,255))
    return im
A=ruled('right',np.abs(p[:,0]+0.02)<0.03,(0.56,0.20),0.44,560,980,2)
B=ruled('front',(p[:,2]>0.18)&(p[:,2]<0.36),(-0.02,0.20),0.44,560,700,0)
C=ruled('front',(p[:,2]>0.36),(-0.02,0.20),0.44,560,700,0)
A.save('../shots/e15_side.png')
im=Image.new('RGB',(1406,560)); im.paste(B,(0,0)); im.paste(C,(706,0)); im.save('../shots/e15_front.png')
# the section at several places along it: lowest and highest, left and right
for z in np.arange(0.20,0.94,0.04):
    on=np.abs(p[:,2]-z)<0.006
    q=p[on]
    g=c[on].astype(float); green=(g[:,1]>g[:,0]+6)
    if on.sum()<20: continue
    qq=q[green] if green.sum()>20 else q
    print(f'{z:.2f} all x {q[:,0].min():.3f}..{q[:,0].max():.3f} y {q[:,1].min():.3f}..{q[:,1].max():.3f} | green {green.mean():.2f} x {qq[:,0].min():.3f}..{qq[:,0].max():.3f} y {qq[:,1].min():.3f}..{qq[:,1].max():.3f}')
