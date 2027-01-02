import sys, numpy as np
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import s7m, wear
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree
import creatures.moon_beast as mod; import moon_beast_parts as parts
meta,blob=s7m.unpack(open('/tmp/claude-0/s/094454384426/scratchpad/bare/moon_beast.s7m','rb').read())
l=wear.level(meta,blob,0,0.0); P,T=l['pos'],l['tris']
_,inv=np.unique(np.round(P,5),axis=0,return_inverse=True); inv=inv.ravel(); W=inv[T]
n=inv.max()+1; g=coo_matrix((np.ones(3*len(T)),(np.r_[W[:,0],W[:,1],W[:,2]],np.r_[W[:,1],W[:,2],W[:,0]])),(n,n)); k,c=connected_components(g,False); comp=c[W[:,0]]
mid=P[T].mean(1); H=meta.get('height',1.56)
fp,ft=parts.feelers(); d=cKDTree(np.asarray(fp)).query(mid)[0]
names=[x['name'] for x in meta['bones']]; bone=np.array([names[b] for b in l['bi'][T[:,0],0]])
near=(np.abs(mid[:,0]-0.127)<0.05)&(np.abs(mid[:,1]-1.199)<0.03)&(mid[:,2]>0.4)
print('components',k,[(int(i),int(n)) for i,n in zip(*np.unique(comp,return_counts=True)) if n>30][:12])
for i in np.unique(comp[near]): 
    m=near&(comp==i); print('comp',i,'of',(comp==i).sum(),'here',m.sum(),'dist to feelers',np.percentile(d[m],[5,50,95]).round(4),np.unique(bone[m],return_counts=True), 'z',mid[m][:,2].min().round(3),mid[m][:,2].max().round(3))
