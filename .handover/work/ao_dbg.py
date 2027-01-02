import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[S+'/work',R,R+'/creatures']
import numpy as np, importlib, bpy, wear_bodies, wear, s7m
np.set_printoptions(precision=3,suppress=True,linewidth=170)
mod=importlib.import_module('ancient_ones'); body=wear_bodies.of('ancient_ones',mod,mod.skeleton())
import ancient_ones_rig as rig
k=[s.kind for s in rig.LAID.shells].index('robe'); r=body.laid.sources[k]
meta,blob=s7m.unpack(open(f'{S}/bare/ancient_ones.s7m','rb').read()); L=wear.level(meta,blob,0,0.0)
P,T,N=L['pos'].astype(float),L['tris'].astype(int),L['nrm'].astype(float)
q=P[T].mean(1); n=N[T].mean(1); n/=np.linalg.norm(n,axis=1,keepdims=True)
a=np.degrees(np.arctan2(q[:,0],q[:,2])); rad=np.hypot(q[:,0],q[:,2])
print('height',mod.HEIGHT,'reach',body.laid.reach if hasattr(body.laid,'reach') else None,'apart',r.apart,'grown',r.grown)
for lo,hi in ((0.3,0.4),(0.4,0.5),(0.5,0.6),(0.6,0.7),(0.7,0.8),(0.8,0.9),(0.9,1.0),(1.0,1.1)):
    m=(q[:,1]>lo)&(q[:,1]<hi)&(a>70)&(a<125)&(rad>0.4)
    if not m.any(): continue
    p,w,A,first=r.back(q[m],n[m]); far=r.asked(q[m],n[m])[0]; who,share,d=r.source.near(p,w)
    turn=np.degrees(np.arctan2(p[:,0],p[:,2])); 
    print(f'y {lo}-{hi}: {m.sum()} tris; raw y {np.percentile(p[:,1],[5,50,95])}, raw bearing {np.percentile(turn,[5,50,95])}, far {np.percentile(far,[10,50,90])}, off cloth {np.percentile(d,[10,50,90])}, told {np.percentile(np.linalg.norm(r.L[first]-q[m],axis=1),[10,50,90])}')
