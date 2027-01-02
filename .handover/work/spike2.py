import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear_source, wear
S='/tmp/claude-0/s/094454384426/scratchpad/'
m,b=s7m.unpack(open(S+'bare/shub_niggurath.s7m','rb').read())
for k in (0,1,2):
    L=wear.level(m,b,k,0.0); P,T=L['pos'],L['tris']; c=P[T].mean(1)
    u,inv=np.unique(np.round(P/0.002).astype(int),axis=0,return_inverse=True); t=inv.ravel()[T]
    near=(np.abs(c-np.array([-11.4,6.9,5.95])).max(1)<.45)
    print('level',k,near.sum()); 
    for i in np.flatnonzero(near): print('  ',i,T[i].tolist(),t[i].tolist(),P[T[i]].round(2).tolist())
