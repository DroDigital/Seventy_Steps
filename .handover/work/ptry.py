"""python3 -I ptry.py <asset> <out.png> <views> <box or -> <h> [side]: a code-built creature's painter tried at once: its page painted at `side`, looked at unlit beside the old page."""
import os, sys, time, importlib
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S+'/work/numba')
sys.path[:0]=[S+'/work',R,R+'/creatures']
import bpy, numpy as np
from PIL import Image
import s7m, wear, wear_plain, see
name,out,views,box,h=sys.argv[1:6]; side=int(sys.argv[6]) if len(sys.argv)>6 else 1024
mod=importlib.import_module(name); sk=mod.skeleton()
meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read())
lod=wear.level(meta,blob,0,np.asarray(getattr(mod,'SHIFT',(0.,0.,0.)),float))
t=time.time(); rgb,glow=wear_plain.drawn(mod,sk,lod,side,mod.SKINS[0]); print('painted',round(time.time()-t,1),'s')
Image.fromarray(rgb).save(out.replace('.png','_page.png'))
img=np.concatenate([rgb,glow[...,None]],-1).astype(np.float32); T=lod['tris'].astype(np.int64)
box=None if box=='-' else [float(v) for v in box.split(',')]; rows=[]
old=see.thing('old:'+name)
for P,TT,UV,im in ((old[0],old[1],old[2],old[3]),(lod['pos'].astype(float),T,lod['uv'][T].astype(float),img)):
    ims=[see.shot(P,TT,UV,im,see.YAW[v] if v in see.YAW else float(v),box,int(h),[],meta['height'],False) for v in views.split(',')]
    r=Image.new('RGB',(sum(i.width+6 for i in ims),int(h)+6)); x=0
    for i in ims: r.paste(i,(x,0)); x+=i.width+6
    rows.append(r)
if rows[0].width<=rows[0].height: o=Image.new('RGB',(rows[0].width*2,rows[0].height)); o.paste(rows[0],(0,0)); o.paste(rows[1],(rows[0].width,0))
else: o=Image.new('RGB',(rows[0].width,rows[0].height*2)); o.paste(rows[0],(0,0)); o.paste(rows[1],(0,rows[0].height))
o.save(out); print(out,o.size)
