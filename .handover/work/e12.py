import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image, ImageDraw
f=lambda m:(m[:,1]>1.70)&(m[:,1]<1.99)&(np.abs(m[:,0]+0.01)<0.14)&(m[:,2]>0.02)
p,c=near.of('elder_thing',f,900000)
H,W,k=760,760,0.29
im=Image.fromarray(splat.draw(p,c,'front',H,w=W,mid=(-0.01,1.845),k=k,dot=2)).convert('RGB'); d=ImageDraw.Draw(im)
for i in range(-14,14):
    x=i*0.01; u=W/2+(x+0.01)*H/k; d.line([(u,0),(u,H)],fill=(90,90,255) if i%5 else (255,255,0)); 
    if i%5==0: d.text((u+2,2),f'{x:.2f}',fill=(255,255,255))
for i in range(170,200):
    y=i*0.01; v=H/2-(y-1.845)*H/k; d.line([(0,v),(W,v)],fill=(90,90,255) if i%5 else (255,255,0))
    if i%5==0: d.text((2,v+2),f'{y:.2f}',fill=(255,255,255))
im2=Image.fromarray(splat.draw(p[np.abs(p[:,0]+0.015)<0.05],c[np.abs(p[:,0]+0.015)<0.05],'left',H,w=W,mid=(0.12,1.845),k=k,dot=2)).convert('RGB')
o=Image.new('RGB',(W*2+6,H)); o.paste(im,(0,0)); o.paste(im2,(W+6,0)); o.save('../shots/e12_spout.png')
