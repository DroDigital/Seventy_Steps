import json,struct,sys,io
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def glb(p):
    with open(p,'rb') as f:
        f.seek(12); l,_=struct.unpack('<II',f.read(8)); g=json.loads(f.read(l)); f.read(8); d=f.read()
    def view(i):
        v=g['bufferViews'][i]; a=v.get('byteOffset',0); return d[a:a+v['byteLength']]
    def arr(i,w):
        a=g['accessors'][i]; c=a['componentType']; t={5126:'<f4',5125:'<u4',5123:'<u2',5122:'<i2',5121:'u1',5120:'i1'}[c]; v=g['bufferViews'][a['bufferView']]
        size=np.dtype(t).itemsize*w; step=v.get('byteStride') or size
        raw=np.frombuffer(view(a['bufferView']),np.uint8)[a.get('byteOffset',0):]
        n=a['count']; rows=np.lib.stride_tricks.as_strided(raw,(n,size),(step,1)) if step!=size else raw[:n*size].reshape(n,size)
        x=np.ascontiguousarray(rows).view(t).reshape(n,w)
        return x/{5120:127.,5121:255.,5122:32767.,5123:65535.}[c] if a.get('normalized') else x
    out=[]
    for n in g['nodes']:
        if 'mesh' not in n: continue
        for pr in g['meshes'][n['mesh']]['primitives']:
            m=g['materials'][pr['material']]
            out.append(dict(name=n.get('name'),p=arr(pr['attributes']['POSITION'],3).astype(float)+n.get('translation',[0,0,0]),uv=arr(pr['attributes']['TEXCOORD_0'],2).astype(float),n=arr(pr['attributes']['NORMAL'],3).astype(float),t=arr(pr['indices'],1).reshape(-1,3).astype(int),mat=m,node={k:v for k,v in n.items() if k!='mesh'}))
    return g,view,out
def topo(p,t):
    q,b=np.unique(np.round(p,6),axis=0,return_inverse=True); b=b.ravel(); t=b[t]
    t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    e=np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1)
    u,c=np.unique(e,axis=0,return_counts=True)
    n,l=connected_components(coo_matrix((np.ones(len(u)),(u[:,0],u[:,1])),shape=(len(q),len(q))),directed=False)
    return len(q),(c==1).sum(),(c>2).sum(),n,len(np.unique(l[t[:,0]]))
if __name__=='__main__':
  for p in sys.argv[1:]:
    g,view,ms=glb(p); print(p,len(ms))
    for m in ms[:60]:
        q,o,nm,n,_=topo(m['p'],m['t'])
        uvc=len(np.unique(np.round(m['p'],6),axis=0))
        print(m['name'],'tris',len(m['t']),'pts',len(m['p']),'welded',q,'open',o,'nonman',nm,'comps',n, 'uv',m['uv'].min(0).round(2),m['uv'].max(0).round(2),'box',m['p'].min(0).round(3),m['p'].max(0).round(3))
