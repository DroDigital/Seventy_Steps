"""python3 -I bodies.py <part of 3>: every dressed body, front and back, unlit, each to work/bodies/<asset>_<skin>.png"""
import os,sys
sys.path[:0]=['/tmp/claude-0/s/094454384426/scratchpad/work']
import numpy as np
from PIL import Image, ImageDraw
from pack import loaded, shot, S
os.makedirs(S+'/work/bodies',exist_ok=True)
names=sorted(f[:-4] for f in os.listdir(S+'/worn') if f.endswith('.s7m')); part=int(sys.argv[1]); h=400
for n in names[part::3]:
    try:
        meta,P,T,UV,img,d=loaded(f'{S}/worn/{n}.s7m',0,'base')
    except Exception as e: print(n,'FAILED',e); continue
    lo,hi=P.min(0),P.max(0); c=(lo+hi)/2; half=max((hi[1]-lo[1])/2*1.03, 0.3*max(hi[0]-lo[0],hi[2]-lo[2])); w=min(int(h*(max(hi[0]-lo[0],0.1)/2*1.05)/half),640)
    im=np.concatenate([shot(P,T,UV,img,y,(w,h),c,half,d) for y in (0,180)],1)
    q=Image.fromarray(im); ImageDraw.Draw(q).text((4,3),n,fill=(255,255,0)); q.save(f'{S}/work/bodies/{n}.png')
print('done',part)
