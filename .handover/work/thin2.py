import sys, time, numpy as np
from thin1 import *
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
def weld(d,w,h,tol):
    """corners at one place whose texels are within `tol` metres (on the body) become one"""
    s=scale(d,w,h)
    _,g=np.unique(np.round(d['pos']/1e-6).astype(np.int64),axis=0,return_inverse=True); g=g.ravel()
    order=np.argsort(g,kind='stable'); gs=g[order]; pairs=[]
    n=len(g)
    for step in range(1,14):
        a,b=order[:-step],order[step:]; same=gs[:-step]==gs[step:]
        if not same.any(): break
        a,b=a[same],b[same]
        off=np.hypot((d['uv'][a,0]-d['uv'][b,0])*w,(d['uv'][a,1]-d['uv'][b,1])*h)*np.minimum(s[a],s[b])
        ok=(off<tol)&((d['nrm'][a]*d['nrm'][b]).sum(1)>0.8)&(d['part'][a]==d['part'][b])
        pairs.append(np.stack([a[ok],b[ok]],1))
    pr=np.concatenate(pairs)
    c,of=connected_components(coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),shape=(n,n)),directed=False)
    first=np.full(c,-1); first[of[::-1]]=np.arange(n)[::-1]
    T=first[of][d['tris']]
    T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,2]!=T[:,0])]
    used,own=np.unique(T,return_inverse=True)
    out={k:(v[used] if len(v)==n and k!='tris' else v) for k,v in d.items()}; out['tris']=own.reshape(-1,3)
    return out
if __name__=='__main__':
    for name in sys.argv[1:]:
        meta,blob=s7m.unpack(open(S+f'worn/{name}.s7m','rb').read()); w,h=meta['sheet']['size']
        for k in range(3):
            d=level(meta,blob,k); print(name,k,'tris',len(d['tris']),'verts',len(d['pos']),'texel',f"{np.median(scale(d,w,h))*1000:.2f} mm")
            for t in (0.05,0.15,0.35):
                e=weld(d,w,h,PIXEL[k]*t); c,_=comps(len(e['pos']),e['tris'])
                row=[]
                for f in (0.15,0.35,0.7):
                    T,er,_=thin(e,w,h,PIXEL[k]*f,grain=0.01); row.append(f'{f}: {len(T)} t {len(np.unique(T))} v')
                print('   weld',t,'->',len(e['tris']),'t',len(e['pos']),'v',c,'islands |',' | '.join(row),flush=True)
