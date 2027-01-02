import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np,s7m,repaint
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
path=sys.argv[1]; near=np.array([float(v) for v in sys.argv[2].split(',')])
meta,blob=s7m.unpack(open(path,'rb').read()); lv=repaint.level(meta,blob,0.0); T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float)
_,f,of=np.unique(np.round(P/1e-4).astype(int),axis=0,return_index=True,return_inverse=True); of=of.ravel(); F=of[T]; n=len(f)
_,pc=connected_components(coo_matrix((np.ones(3*len(F)),(F.ravel(),np.roll(F,1,1).ravel())),(n,n)),directed=False); pc=pc[of]
t=int(sys.argv[3]) if len(sys.argv)>3 else None
for c in sorted(set(pc[T[t]])) if t is not None else range(pc.max()+1):
    on=pc==c; w={}
    for b,k in zip(np.asarray(lv['bi'])[on].ravel(),np.asarray(lv['bw'])[on].ravel()): w[meta['bones'][int(b)]['name']]=w.get(meta['bones'][int(b)]['name'],0)+float(k)
    s=sum(w.values()); print('piece',c,'corners',on.sum(),'low',P[on].min(0).round(2),'high',P[on].max(0).round(2),'parts',{meta['parts'][int(p)]['name'] if int(p)<len(meta['parts']) else int(p) for p in set(np.asarray(lv['part'])[on].tolist())},{k:round(v/s,2) for k,v in sorted(w.items(),key=lambda q:-q[1])[:6]})
