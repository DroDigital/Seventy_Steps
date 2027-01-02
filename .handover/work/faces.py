"""does the original of every body lie the way its shipped mesh does? For each asset: the share of the body its pictures cover with the original's own colours (what.py's figure) and the best of the
four turns for each original against the shell that wears it, measured on the shipped mesh. Prints only what is amiss."""
import json, sys, numpy as np
sys.path[:0]=['/tmp/claude-0/s/094454384426/scratchpad/work','/home/user/Seventy_Steps/tools/creatures']
from view import model
import glob, os
S='/tmp/claude-0/s/094454384426/scratchpad'
rows=[]
for f in sorted(glob.glob(S+'/worn/*.s7m')):
    n=os.path.basename(f)[:-4]; meta,b,l=model(f,0); s=meta['sheet']; W,H=s['size']; P,T,UV=l['pos'],l['tris'].astype(int),l['uv']
    A=0.5*np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); mid=UV[T].mean(1)*[W,H]; mid[:,1]=H-mid[:,1]
    on=np.zeros(len(T),bool)
    for p in s['pieces']:
        if 'skins' in p: continue
        on|=(mid[:,0]>=p['at'][0])&(mid[:,0]<p['at'][0]+p['size'][0])&(mid[:,1]>=p['at'][1])&(mid[:,1]<p['at'][1]+p['size'][1])
    for p in s['patches']:
        if 'skins' in p and 'base' not in p['skins']: continue
        x=(mid[:,0]>=p['at'][0])&(mid[:,0]<p['at'][0]+p['size'][0])&(mid[:,1]>=p['at'][1])&(mid[:,1]<p['at'][1]+p['size'][1]); on&=~x
    rows.append((1-A[on].sum()/A.sum(),n))
print(' '.join(f'{n} {v*100:.0f}%' for v,n in sorted(rows,reverse=True) if v>0.02))
