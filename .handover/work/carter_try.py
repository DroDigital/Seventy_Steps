import sys,json; R='/home/user/Seventy_Steps/tools/'
sys.path[:0]=[R+'people',R+'creatures',R+'player/body']
import wear_source, numpy as np, mend
from PIL import Image
from source import BUILD, Source
cast=json.load(open(R+'people/sources.json'))['cast']; cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast['carter']['selected']}.glb"); p=mend.Page(b.P,b.T,b.UV,b.tex); was=p.rgb.copy()
mend.combed(p)
rows=[np.hstack([mend.drawn(b.P,b.T,b.UV,t,y,700,0.82,0.96) for y in (30,70,0,-30,-70)]) for t in (was,p.rgb)]
Image.fromarray(np.clip(np.vstack(rows),0,255).astype(np.uint8)).save(sys.argv[1])
i=np.clip(np.vstack(rows),0,255).astype(np.uint8); w=i.shape[1]//5; out=[]
for r in range(2): out.append(np.hstack([i[r*700+140:r*700+700, k*w+w//2-280:k*w+w//2+280] for k in (0,1,3,4)]))
Image.fromarray(np.vstack(out)).save(sys.argv[1].replace('.png','_near.png'))
