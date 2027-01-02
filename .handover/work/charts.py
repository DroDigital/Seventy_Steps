import sys, time, importlib
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
import s7m, tripo, repaint
def charts(b):
    T=np.asarray(b.T); n=len(b.P)
    a=np.concatenate([T[:,0],T[:,1]]); c=np.concatenate([T[:,1],T[:,2]])
    k,l=connected_components(coo_matrix((np.ones(len(a),np.int8),(a,c)),shape=(n,n)),directed=False)
    return k,l[T[:,0]]
if __name__=='__main__':
    for name in sys.argv[1:]:
        t=time.time()
        b=tripo.Body(name,1.0)
        k,l=charts(b)
        cnt=np.bincount(l)
        e=b.UV; area=0.5*np.abs((e[:,1,0]-e[:,0,0])*(e[:,2,1]-e[:,0,1])-(e[:,2,0]-e[:,0,0])*(e[:,1,1]-e[:,0,1]))
        s=np.cross(b.P[b.T[:,1]]-b.P[b.T[:,0]],b.P[b.T[:,2]]-b.P[b.T[:,0]]); sa=0.5*np.linalg.norm(s,axis=1)
        print(name,'charts',k,'biggest',np.sort(cnt)[::-1][:8],'tris',len(l),'covered',round(area.sum(),3),'surface',round(sa.sum(),3),'texel per unit',round(2048*np.sqrt(area.sum()/sa.sum())), round(time.time()-t,1),'s')
        ca=np.bincount(l,area); o=np.argsort(-ca); print('  charts holding 90% of the page:',int(np.searchsorted(np.cumsum(ca[o])/ca.sum(),0.9))+1,'99%:',int(np.searchsorted(np.cumsum(ca[o])/ca.sum(),0.99))+1)
