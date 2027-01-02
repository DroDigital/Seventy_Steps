import numpy as np
from PIL import Image, ImageDraw
S='/tmp/claude-0/s/094454384426/scratchpad/'
tex = np.load(S+'work/inv_studio.npz')['tex']
im = Image.fromarray((np.clip((tex/255.0)**0.75,0,1)*255).astype(np.uint8)).resize((1536,1536), Image.LANCZOS)
d = ImageDraw.Draw(im)
for v in range(0,2048,128):
    p = v*0.75
    d.line([(p,0),(p,1536)], fill=(255,255,0) if v%512==0 else (120,120,0)); d.line([(0,p),(1536,p)], fill=(255,255,0) if v%512==0 else (120,120,0))
    d.text((p+2,2), str(v), fill=(255,255,255)); d.text((2,p+2), str(v), fill=(255,255,255))
im.save(S+'shots/inv_grid.png')
