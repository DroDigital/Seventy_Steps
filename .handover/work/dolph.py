import sys, os, json
T='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[T, T+'/creatures']
import numpy as np, s7m, repaint, wear
import nodens_plan as plan, nodens_pieces as pieces
from scipy.spatial import cKDTree
name,p='nodens','/tmp/claude-0/s/094454384426/scratchpad/bare/nodens.s7m'
import inspect
import nodens
shift=np.asarray(getattr(nodens,'SHIFT',(0.,0.,0.)),float); print('shift',shift)
meta, blob = s7m.unpack(open(p,'rb').read())
lod = wear.level(meta, blob, 0, shift)
P=lod['pos']
low = P[:,1]<0.62
print('low verts', low.sum(), P[low].min(0), P[low].max(0))
b=pieces.made('dolphin'); print('dolphin', b.creature, b.P.min(0), b.P.max(0))
for s in 'LR':
    q=plan.dolphin(b.P[::50], s); print(s, q.min(0), q.max(0))
    t=cKDTree(q); m = (P[:,0]>0.5) if s=='L' else (P[:,0]<-0.5)
    m &= low
    d=t.query(P[m])[0]; print(s, m.sum(), np.percentile(d,[5,25,50,75,95]))
