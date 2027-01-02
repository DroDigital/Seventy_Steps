"""python3 -I openings.py <a.s7m> <b.s7m> …: a level's edges that only one triangle has (by place, not by vertex), and how many of them have a point of the mesh lying in their midst (T-junctions)"""
import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/tmp/claude-0/s/094454384426/scratchpad/work']
import numpy as np
from scipy.spatial import cKDTree
from view import model
for f in sys.argv[1:]:
    for k in range(3):
        meta,blob,l=model(f,k); P,T=l['pos'],l['tris']; box=np.array(meta['box']); step=(box[3:]-box[:3]).max()/65535
        key=np.round(P/(step*1.01)).astype(np.int64); _,first,of=np.unique(key,axis=0,return_index=True,return_inverse=True); of=of.reshape(-1); F=of[T]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
        e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,n=np.unique(e,axis=0,return_counts=True); once=u[n==1]
        Q=P[first]; tree=cKDTree(Q); a,b=Q[once[:,0]],Q[once[:,1]]; L=np.linalg.norm(b-a,axis=1); worst=0; tj=0; gaps=[]
        for i in range(len(once)):
            near=tree.query_ball_point((a[i]+b[i])/2,L[i]/2+step)
            near=[j for j in near if j not in once[i]]
            if not near: continue
            v=Q[near]-a[i]; t=np.clip((v@(b[i]-a[i]))/max(L[i]**2,1e-18),0,1); d=np.linalg.norm(v-t[:,None]*(b[i]-a[i]),axis=1); m=(t>.001)&(t<.999)&(d<3*step)
            if m.any(): tj+=1; gaps.append(d[m].max())
        print(f.split('/')[-1][:-4].ljust(18),'level',k,'triangles',len(F),'edges used once',len(once),'with a point in their midst',tj,('off by up to %.3f mm (a step is %.3f)'%(max(gaps)*1e3,step*1e3)) if gaps else '')
