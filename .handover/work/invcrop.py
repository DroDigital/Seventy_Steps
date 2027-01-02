import numpy as np
from PIL import Image, ImageDraw
z = np.load('work/inv_studio.npz'); tex = z['tex']
im = Image.fromarray(tex)
k = 2048/1400
def crop(x0,y0,x1,y1,s=1.0): 
    c = im.crop([int(v*k) for v in (x0,y0,x1,y1)])
    return c.resize((int(c.size[0]*s), int(c.size[1]*s)), Image.LANCZOS)
cs = [crop(0,1180,150,1360,2.0), crop(1100,1010,1250,1240,1.6), crop(500,80,620,260,2.0), crop(0,100,320,260,1.4), crop(330,120,520,300,1.4), crop(600,120,780,260,1.6), crop(110,260,330,430,1.6)]
W = sum(c.size[0] for c in cs[:4])+30; H = max(c.size[1] for c in cs[:4])
out = Image.new('RGB', (max(W, sum(c.size[0] for c in cs[4:])+20), H + max(c.size[1] for c in cs[4:])+10))
x = 0
for c in cs[:4]: out.paste(c,(x,0)); x += c.size[0]+10
x = 0
for c in cs[4:]: out.paste(c,(x,H+10)); x += c.size[0]+10
out.save('shots/inv_leather.png'); print(out.size)
