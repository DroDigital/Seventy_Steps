import sys, json, io; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend
from PIL import Image
from source import BUILD, Source
cast=json.loads((mend.HERE/'sources.json').read_text())['cast']; cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast['investigator']['selected']}.glb")
now=np.asarray(Image.open(io.BytesIO(mend.mended('investigator',b.P,b.T,b.UV,b.tex,b.picture))).convert('RGB'))
S='/tmp/claude-0/s/094454384426/scratchpad/shots/'
Image.fromarray(now).resize((1024,1024)).save(S+'inv_tex2.png')
rows=[np.concatenate([mend.drawn(b.P,b.T,b.UV,t,y,620) for y in (0,45,90,180,270)],1) for t in (b.tex,now)]
Image.fromarray(np.concatenate(rows)).save(S+'inv_round2.png')
rows=[np.concatenate([mend.drawn(b.P,b.T,b.UV,t,y,560,.86,1.0) for y in (0,45,90,180,270)],1) for t in (b.tex,now)]
im=np.concatenate(rows); w=im.shape[1]//5; im=np.concatenate([im[:,i*w+w//2-240:i*w+w//2+240] for i in range(5)],1); Image.fromarray(im).save(S+'inv_head2.png'); print(im.shape)
