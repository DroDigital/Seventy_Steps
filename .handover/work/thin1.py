import sys, time, numpy as np
S='/tmp/claude-0/s/094454384426/scratchpad/'
sys.path[:0]=[S+'mo/pkg','/home/user/Seventy_Steps/tools/creatures']
import s7m
from meshoptimizer import simplifier as ms
PIXEL=(0.0072,0.034,0.072)
def level(meta,blob,k):
    d=s7m.lod(meta,blob,k); at=meta['lods'][k]; n=at['verts']
    d['uv']=np.frombuffer(bytes(blob),'<u2',n*2,at['uv']).reshape(n,2)/65535.0
    d['nrm']=np.frombuffer(bytes(blob),np.int8,n*4,at['nrm']).reshape(n,4)[:,:3]/127.0
    return d
def scale(d,w,h):
    """metres a unit of uv is at each vertex: from its triangles"""
    p=d['pos'][d['tris']]; uv=d['uv'][d['tris']]
    a=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1); e,f=uv[:,1]-uv[:,0],uv[:,2]-uv[:,0]
    b=np.abs(e[:,0]*f[:,1]*w*h-e[:,1]*f[:,0]*w*h)
    A=np.bincount(d['tris'].ravel(),np.repeat(a,3),len(d['pos'])); B=np.bincount(d['tris'].ravel(),np.repeat(b,3),len(d['pos']))
    return np.sqrt(A/np.maximum(B,1e-12))   # metres to a texel
def comps(n,T):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    return connected_components(coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),shape=(n,n)),directed=False)
def thin(d,w,h,err,grain=0.0,opts=0):
    c,of=comps(len(d['pos']),d['tris'])
    s=scale(d,w,h); med=np.exp(np.bincount(of,np.log(np.maximum(s,1e-9)),c)/np.maximum(np.bincount(of,minlength=c),1))[of]
    ext=float(np.ptp(d['pos'],0).max())
    at=np.stack([d['uv'][:,0]*w*med,d['uv'][:,1]*h*med],1)
    attr=np.concatenate([at,d['nrm']],1).astype(np.float32); wt=np.array([1/ext,1/ext]+[grain/ext]*3,np.float32)
    out=np.zeros(d['tris'].size,np.uint32); r=np.zeros(1)
    import ctypes as C
    from meshoptimizer._loader import lib
    f=lib.meshopt_simplifyWithAttributes; f.restype=C.c_size_t
    vp=lambda x: x.ctypes.data_as(C.c_void_p)
    I=d['tris'].ravel().astype(np.uint32); P=d['pos'].astype(np.float32).copy(); e=C.c_float()
    m=f(vp(out),vp(I),C.c_size_t(len(I)),vp(P),C.c_size_t(len(P)),C.c_size_t(12),vp(attr),C.c_size_t(20),vp(wt),C.c_size_t(5),None,C.c_size_t(0),C.c_float(err),C.c_uint(4|opts),C.byref(e)); r[0]=e.value
    return out[:m].reshape(-1,3).astype(int),float(r[0]),c
if __name__=='__main__':
    for name in sys.argv[1:]:
        meta,blob=s7m.unpack(open(S+f'worn/{name}.s7m','rb').read()); w,h=meta['sheet']['size']
        for k in range(3):
            d=level(meta,blob,k); row=[]
            for f in (0.15,0.35,0.7):
                t=time.time(); T,e,c=thin(d,w,h,PIXEL[k]*f,grain=0.01); row.append(f'{f}: {len(T)} ({len(np.unique(T))} v, err {e*1000:.1f} mm)')
            print(name,k,len(d['tris']),'tris',len(d['pos']),'verts',c,'islands |',' | '.join(row),f'{time.time()-t:.1f} s',flush=True)
