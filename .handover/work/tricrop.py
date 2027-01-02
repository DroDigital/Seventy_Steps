import sys,os; S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
path,tex,t,out=sys.argv[1:5]; os.environ['TEX']=tex; t=int(t)
import numpy as np,s7m,wear
from view import pages_of
from PIL import Image,ImageDraw
meta,blob=s7m.unpack(open(path,'rb').read()); lv=wear.level(meta,blob,0,0.0); T=np.asarray(lv['tris'],int); uv=lv['uv'].astype(float)
img=pages_of(meta,blob,'base')[...,:3]; H,W=img.shape[:2]; c=uv[T[t]]*[W,H]; c[:,1]=H-c[:,1]; print('uv px',c.round(1), 'place',np.asarray(lv['pos'])[T[t]].round(3).tolist(),'part',np.asarray(lv['part'])[T[t]] if 'part' in lv else '')
for p in meta['sheet']['pieces']: print(p['texture'],p['at'],p['size'])
for p in meta['sheet']['patches']: print({k:v for k,v in p.items() if k in('at','size')},end=' ')
lo=np.maximum(c.min(0)-60,0).astype(int); hi=np.minimum(c.max(0)+60,[W,H]).astype(int); im=Image.fromarray(img[lo[1]:hi[1],lo[0]:hi[0]].astype(np.uint8)); k=max(1,min(5,900//max(im.size))); im=im.resize((im.width*k,im.height*k)); ImageDraw.Draw(im).polygon([tuple(((q-lo)*k).tolist()) for q in c],outline=(0,255,0)); im.save(out); print(im.size)
