import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[S+'/work',R,R+'/creatures']
import numpy as np, importlib, bpy, wear_laid, wear, s7m, mesh_ops
np.set_printoptions(precision=3,suppress=True,linewidth=190)
import ancient_ones_rig as rig
from scipy.spatial import cKDTree
shell=[s for s in rig.LAID.shells if s.kind=='robe'][0]
closed,faces=rig.PIECES.whole('robe'); L=shell.place(closed); ways=mesh_ops.normals(closed,faces)
print('closed',len(closed),'y',closed[:,1].min(),closed[:,1].max(),'laid y',L[:,1].min(),L[:,1].max())
meta,blob=s7m.unpack(open(f'{S}/bare/ancient_ones.s7m','rb').read()); V=wear.level(meta,blob,0,0.0)
P,T,N=V['pos'].astype(float),V['tris'].astype(int),V['nrm'].astype(float)
q=P[T].mean(1); a=np.degrees(np.arctan2(q[:,0],q[:,2])); rad=np.hypot(q[:,0],q[:,2])
tree=cKDTree(L); 
for lo,hi in ((0.2,0.3),(0.3,0.4),(0.4,0.5),(0.5,0.6),(0.6,0.7),(0.7,0.8),(0.8,1.0)):
    m=(q[:,1]>lo)&(q[:,1]<hi)&(a>70)&(a<125)&(rad>0.4)
    if not m.any(): continue
    d,i=tree.query(q[m]); c=closed[i]; b=np.degrees(np.arctan2(c[:,0],c[:,2]))
    print(f'worn y {lo}-{hi}: {m.sum()} tris, rad {np.percentile(rad[m],[5,50,95])}; nearest placed {np.percentile(d,[10,50,90])}; its raw y {np.percentile(c[:,1],[5,50,95])}, bearing {np.percentile(b,[5,50,95])}, raw normal x {np.percentile(ways[i][:,0],[5,50,95])}')
# which part's tris are they: parts/bones
bi=V.get('bi'); print({k:(getattr(v,'shape',None)) for k,v in V.items()}); print([ (s.kind,) for s in rig.LAID.shells][:20], len(rig.LAID.shells))
