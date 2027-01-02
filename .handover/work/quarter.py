"""quarter.py <id> [<piece> ...]: each original of a creature given a quarter turn, a half, three quarters: how close do the shells that wear it (or that nothing lies under) then lie? As it is brought in now: 0."""
import os, sys, time
os.environ.setdefault('NUMBA_CACHE_DIR', '/tmp/claude-0/s/094454384426/scratchpad/work/numba')
R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures']; S='/tmp/claude-0/s/094454384426/scratchpad'
import bpy, importlib, numpy as np
from scipy.spatial import cKDTree
import tripo, s7m, repaint
from wear_fit import welded
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
TURN={}
was=tripo.Body.__init__
def init(self,creature,height):
    was(self,creature,height)
    for _ in range(TURN.get(creature,0)): self.P=np.stack([-self.P[:,2],self.P[:,1],self.P[:,0]],1)
tripo.Body.__init__=init
name,only=sys.argv[1],sys.argv[2:]
for k in range(4):
    for m in [m for m in sys.modules if (getattr(sys.modules[m],'__file__',None) or '').startswith(R) and m not in ('tripo','s7m','repaint','sdf','rig')]: del sys.modules[m]
    import wear_bodies, wear_laid
    pieces=only or [name]
    TURN.clear(); TURN.update({p:k for p in pieces})
    meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read()); mod=importlib.import_module(name); sk=mod.skeleton()
    lod=repaint.level({**meta,'lods':[meta['lods'][0]]},blob,np.asarray(getattr(mod,'SHIFT',(0,0,0)),float)); laid=wear_bodies.of(name,mod,sk).laid; H=meta['height']
    T=lod['tris'].astype(int); P=lod['pos']; first,of=welded(P); f=of[T]; e=np.concatenate([f[:,0],f[:,1]]),np.concatenate([f[:,1],f[:,2]])
    n,lab=connected_components(coo_matrix((np.ones(len(e[0]),np.int8),e),shape=(len(first),len(first))),directed=False); lab=lab[f[:,0]]; mid=P[T].mean(1); r=np.random.default_rng(1)
    rough=lambda on: laid.roughly(mid[on if len(on)<=500 else r.choice(on,500,replace=False)])/H
    big=sorted(range(n),key=lambda v:-(lab==v).sum())[:34]; got={}
    for l in big:
        R_=rough(np.flatnonzero(lab==l)); med=np.median(R_,0); j=int(med.argmin()); got.setdefault(laid.sources[j].sheet,[]).append((round(float(med[j]),4),round(float(np.percentile(R_[:,j],90)),4),int((lab==l).sum())))
    print('turned',k*90,{s:sorted(v,key=lambda x:-x[2])[:4] for s,v in got.items() if s in pieces},flush=True)
