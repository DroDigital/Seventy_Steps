import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/player/body','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, build, studio, surface
s=studio.load(); S,D,B=s.S,s.drawn,s.B
np.savez('/tmp/claude-0/s/094454384426/scratchpad/work/inv_pts.npz',S=S,D=D,B=B,T=s.T,coat=s.coat,N=s.N)
H=S[:,1].max(); print('H',H, 'S',S.min(0),S.max(0)); Q=S/H
bump=surface.Texels._curve(s)
pts=np.unique(s.T[s.coat]) if s.coat.dtype==bool or s.coat.ndim==1 else np.unique(s.coat)
f=pts[(D[pts,2]>0.09)]
for bx,by in surface.BUTTONS:
    near=f[np.hypot(D[f,0]-bx,D[f,1]-by)<0.018]; w=np.clip(bump[near]-0.0006,0,0.002)
    c=(D[near,:2]*w[:,None]).sum(0)/w.sum(); i=near[np.hypot(*(D[near,:2]-c).T)<surface.BUTTON]; q=Q[i]
    print((bx,by),'->',Q[near].T@w/w.sum(), 'n',len(i),'r',np.hypot(*(q[:,:2]-q[:,:2].mean(0)).T).max().round(4))
# the belt: bearing in the bind against bearing in the source
b=pts[(Q[pts,1]>0.607)&(Q[pts,1]<0.637)&(np.abs(Q[pts,0])<0.16)]
zm=np.median(Q[b,2]); a=np.arctan2(Q[b,0],Q[b,2]-zm); way=np.arctan2(B[b,0],B[b,2])
for lo in np.arange(-0.2,1.9,0.1):
    o=(way>lo)&(way<lo+0.1)
    if o.sum(): print('bind %.2f'%(lo+.05),'src %.3f'%np.median(a[o]),'D y',D[b,1][o].min().round(4),D[b,1][o].max().round(4),'Q y',Q[b,1][o].min().round(4),Q[b,1][o].max().round(4),'x',np.median(Q[b,0][o]).round(4))
print('zm',zm)
