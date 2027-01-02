import sys, os, importlib, importlib.util
S='/tmp/claude-0/s/094454384426/scratchpad'; T=os.environ.get('WEAR_TOOLS','/home/user/Seventy_Steps/tools/creatures')
sys.path[:0]=[T,T+'/creatures']
import bpy, numpy as np
import s7m, wear, wear_bodies, wear_fit
from wear_fit import welded
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
name=sys.argv[1]
meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read())
mod=importlib.import_module(name); sk=mod.skeleton(); body=wear_bodies.of(name,mod,sk); laid=body.laid
shift=np.asarray(getattr(mod,'SHIFT',(0,0,0)),float); lod=wear.level(meta,blob,0,shift)
first,of=welded(lod['pos']); f=of[lod['tris']]
ends=np.concatenate([f[:,0],f[:,1]]),np.concatenate([f[:,1],f[:,2]])
n,sh=connected_components(coo_matrix((np.ones(len(ends[0]),np.int8),ends),shape=(len(first),len(first))),directed=False); sh=sh[f[:,0]]
P=lod['pos'][lod['tris']]; mid=P.mean(1); ar=.5*np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)
said=laid.told(mid); who=wear_fit.told(laid,lod)
print('height',meta['height'],'sources',[(i,s.sheet) for i,s in enumerate(laid.sources)])
print('shells',n)
for k in np.argsort(-np.bincount(sh)):
    on=sh==k; v=np.unique(said[on],return_counts=True)
    print(k,on.sum(),'area %.3f'%ar[on].sum(),'box',np.round(P[on].reshape(-1,3).min(0),2),np.round(P[on].reshape(-1,3).max(0),2),'->',np.unique(who[on]),'votes',dict(zip(v[0].tolist(),v[1].tolist())))
