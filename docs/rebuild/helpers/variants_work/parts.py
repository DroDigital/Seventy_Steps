import sys,os,numpy as np,time
S='$S'
sys.path.insert(0,S+'/wt/variants/tools/props')
from glb import Glb
import parts as pt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
for i in sys.argv[1:]:
    t=time.time()
    w=Glb(f'{S}/raw/{i}/whole_plain.glb'); m=w.meshes()[0]
    q=pt.places(m['pos']); t2=q[m['tris']]
    n=q.max()+1
    _,c=connected_components(coo_matrix((np.ones(len(t2)*2,bool),(np.r_[t2[:,0],t2[:,1]],np.r_[t2[:,1],t2[:,2]])),(n,n)),directed=False)
    b=np.sort(np.bincount(c[t2[:,0]]))[::-1]
    n2=len(m['pos']); _,u=connected_components(coo_matrix((np.ones(len(t2)*2,bool),(np.r_[m['tris'][:,0],m['tris'][:,1]],np.r_[m['tris'][:,1],m['tris'][:,2]])),(n2,n2)),directed=False)
    p=f'{S}/raw/{i}/parts_plain.glb'
    print(i,len(m['tris']),'pieces',len(b),b[:6],'isles',len(np.unique(u)),{k:v.shape for k,v in w.pictures().items()},'parts',len(Glb(p).meshes()) if os.path.exists(p) else None,round(time.time()-t,1),flush=True)
