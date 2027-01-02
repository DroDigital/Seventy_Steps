import sys, os
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[S+'/work',R,R+'/creatures']
import numpy as np
import wear_source, wear, wear_sheet, s7m
from wear_retouch import lab
meta, blob = s7m.unpack(open(S+'/worn/zann_window_thing.s7m','rb').read())
sh = wear_sheet.Sheet.read(meta, blob)
img = sh.composed(None); H, W = img.shape[:2]
L = wear.level(meta, blob, 0, 0.0)
print([k for k in (L if isinstance(L, dict) else vars(L))])
g = (lambda k: L[k]) if isinstance(L, dict) else (lambda k: getattr(L, k))
P, UV, F = np.asarray(g('pos')), np.asarray(g('uv')), np.asarray(g('tris')).reshape(-1,3)
c = UV[F].mean(1); x=(c[:,0]*W).astype(int).clip(0,W-1); y=((1-c[:,1])*H).astype(int).clip(0,H-1)
col = img[y,x,:3].astype(float); k = lab(col)
k = np.asarray(k).reshape(-1,3)
bad = (k[:,2] < -0.035) & (k[:,0]>0.25)
m = P[F].mean(1)
print('triangles violet', bad.sum(), 'of', len(F))
rects=[('piece',p['texture'],p['at'],p['size']) for p in meta['sheet']['pieces']]+[('patch',i,p['at'],p['size']) for i,p in enumerate(meta['sheet']['patches'])]
from collections import Counter
C=Counter()
for i in np.nonzero(bad)[0]:
    hit=[r for r in rects if r[2][0]<=x[i]<r[2][0]+r[3][0] and r[2][1]<=y[i]<r[2][1]+r[3][1]]
    C[tuple(str(r[1]) for r in hit)]+=1
print(C.most_common(12))
for i in np.nonzero(bad)[0][:12]: print(m[i].round(2), col[i])
