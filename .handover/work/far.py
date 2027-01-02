"""far.py <id>: how far each shell of a creature's shipped mesh lies from each of its originals (medians, shares of its height), and which it is told it wears"""
import os, sys
os.environ.setdefault('NUMBA_CACHE_DIR', '/tmp/claude-0/s/094454384426/scratchpad/work/numba')
R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures']; S='/tmp/claude-0/s/094454384426/scratchpad'
import bpy, importlib, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import s7m, repaint, wear_bodies, wear_fit
from wear_fit import welded
name=sys.argv[1]; meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read()); mod=importlib.import_module(name); sk=mod.skeleton()
shift=np.asarray(getattr(mod,'SHIFT',(0,0,0)),float); lod=repaint.level({**meta,'lods':[meta['lods'][0]]},blob,shift)
b=wear_bodies.of(name,mod,sk); laid=b.laid; H=meta['height']; T=lod['tris'].astype(int); P=lod['pos']
first,of=welded(P); f=of[T]; e=np.concatenate([f[:,0],f[:,1]]),np.concatenate([f[:,1],f[:,2]])
n,lab=connected_components(coo_matrix((np.ones(len(e[0]),np.int8),e),shape=(len(first),len(first))),directed=False); lab=lab[f[:,0]]
mid=P[T].mean(1); w=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); way=w/np.maximum(np.linalg.norm(w,axis=1,keepdims=True),1e-12)
whose=wear_fit.shells(laid,lod)
print(name,'height',H,'reach',round(laid.reach/H,4),'apart',laid.apart,'told',bool(laid.told),'originals',len(laid.sources),[s.sheet for s in laid.sources][:4], 'shells',n)
r=np.random.default_rng(1)
for l in sorted(range(n),key=lambda v:-(lab==v).sum())[:16]:
    on=np.flatnonzero(lab==l); some=on if len(on)<=400 else r.choice(on,400,replace=False)
    d=[np.median(s.asked(mid[some],way[some])[0])/H for s in laid.sources]; i=int(np.argmin(d))
    print(' shell',l,len(on),'tris, middle',np.round(mid[on].mean(0),2),'wears',sorted(set(whose[on].tolist())),'| nearest',i,laid.sources[i].sheet,'median',round(float(d[i]),4),'p90',round(float(np.percentile(laid.sources[i].asked(mid[some],way[some])[0],90))/H,4))
