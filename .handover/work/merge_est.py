"""how many triangles a cut shell would need if what lies on one stretch in one plane were one polygon"""
import sys
sys.path[:0]=['/tmp/claude-0/s/094454384426/scratchpad/work']
from truth import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def estimate(w, laid, tol):
    # nodes: triangles; joined when they share an edge (by share coords in one shipped triangle) and the uv agrees at both ends
    n=len(w.tri); key={}
    link=[]
    q=np.round(w.share*1e6).astype(np.int64)
    for t in range(n):
        for s in range(3):
            a,b=(int(w.tri[t]),*q[t,s]),(int(w.tri[t]),*q[t,(s+1)%3]); ua,ub=w.uv[t,s],w.uv[t,(s+1)%3]
            k=(a,b) if a<b else (b,a); u=(ua,ub) if a<b else (ub,ua)
            if k in key:
                o,v=key[k]
                if w.source[o]==w.source[t] and max(np.abs(u[0]-v[0]).max(),np.abs(u[1]-v[1]).max())<tol: link.append((t,o))
            else: key[k]=(t,u)
    L=np.array(link).reshape(-1,2)
    c,of=connected_components(coo_matrix((np.ones(len(L)),(L[:,0],L[:,1])),shape=(n,n)),directed=False)
    return c,n,len(L)
if __name__=='__main__':
    name,*names=sys.argv[1:]
    mod,whole,lod,of=setup(name)
    pieces=wear_bodies.TABLE[name].__closure__[0].cell_contents
    for nm in names:
        laid,sub,tex=one(whole,lod,of,nm,pieces,mod.HEIGHT)
        for passes in (1,3):
            w=Worn(sub,laid,tex,0.0024,passes)
            for tol in (2/2048,6/2048):
                c,n,l=estimate(w,laid,tol); print(nm,'passes',passes,'shipped',len(sub['tris']),'triangles',n,'regions in one plane',c,'tol',round(tol*2048),flush=True)
