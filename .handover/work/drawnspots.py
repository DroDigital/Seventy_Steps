"""drawnspots.py <n> <least %> [ids]: the n worst places of each body as specs for padsee.py"""
import sys,os,glob; S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import bpy, numpy as np, s7m, wear
from scipy.spatial import cKDTree
n,least=int(sys.argv[1]),float(sys.argv[2]); ids=sys.argv[3:] or sorted(os.path.basename(f)[:-10] for f in glob.glob(S+'/judge/*_drawn.npz'))
for name in ids:
    z=np.load(f'{S}/judge/{name}_drawn.npz'); r,a=z['r'],z['area']
    if 100*a[(r>2)&(z['d']<200)].sum()/a.sum()<least: continue
    meta,blob=s7m.unpack(open(f'{S}/worn/{name}.s7m','rb').read()); lv=wear.level(meta,blob,0,0.0); P=np.asarray(lv['pos'],float)[np.asarray(lv['tris'],int)]; mid=P.mean(1); N=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12); H=np.ptp(P.reshape(-1,3)[:,1]); W=.13*H
    bad=np.flatnonzero(r>2); tree=cKDTree(mid[bad]); w=(z['d'][bad]<200)*a[bad]*np.clip(np.log2(r[bad]),0,2.5); left=np.ones(len(bad),bool)
    for _ in range(n):
        near=tree.query_ball_point(mid[bad],W); score=np.array([(w[j]*left[j]*(N[bad[j]]@N[bad[i]]>.3)).sum()*left[i] for i,j in enumerate(near)])
        i=score.argmax(); j=np.array(near[i]); j=j[(N[bad[j]]@N[bad[i]]>.3)&left[j]]; at=np.average(mid[bad[j]],axis=0,weights=w[j]); d=np.average(N[bad[j]],axis=0,weights=w[j]); d/=np.linalg.norm(d); d[1]=np.clip(d[1],-.75,.75); d/=np.linalg.norm(d); eye=at+d*.55*H
        print(f"{name}@{','.join(f'{v:.2f}' for v in eye)}@{','.join(f'{v:.2f}' for v in at)}@38"); left[j]=False
        left&=np.linalg.norm(mid[bad]-at,axis=1)>W
