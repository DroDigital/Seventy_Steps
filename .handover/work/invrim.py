import sys, os, pickle
B='/home/user/Seventy_Steps/tools/player/body'
sys.path[:0] = [B, B+'/..', B+'/../../creatures']
import numpy as np
import studio, bindpose as R
s = studio.load()
np.savez_compressed('/tmp/claude-0/s/094454384426/scratchpad/work/inv_studio.npz', B=s.B, S=s.S, T=s.T, N=s.N, drawn=s.drawn, UV=s.UV, tex=s.tex, head=s.head, legR=s.legR, legL=s.legL, coat=s.coat)
from ray import texel
c = texel(s.tex, s.UV.mean(1))
mid = s.B[s.T].mean(1)
for side, sign in R.SIDES:
    q = R.unplace(R.bind()['arm'+side], mid)
    on = s.coat & (np.sign(mid[:,0])==sign) & (np.abs(s.drawn[s.T].mean(1)[:,0])>0.3)
    d = -q[:,1]
    red = c[:,0] > 1.6*c[:,1]
    for a in np.arange(0.40, 0.62, 0.01):
        m = on & (d>=a) & (d<a+0.01)
        if m.sum(): print(side, round(a,2), m.sum(), 'red', round(red[m].mean(),2), 'r', np.linalg.norm(q[m][:,[0,2]],axis=1).mean().round(3), c[m].mean(0).round(2))
leg = s.legR | s.legL
print('boot/trouser by height')
for a in np.arange(0.0, 0.62, 0.04):
    m = leg & (mid[:,1]>=a) & (mid[:,1]<a+0.04)
    print(round(a,2), m.sum(), c[m].mean(0).round(3))
