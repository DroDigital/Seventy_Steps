"""the same for Yeb's pod and Shub-Niggurath's five pieces, quickly: raw points, turned, laid by the creature's own placing, against the shell of the shipped mesh"""
import os, sys
os.environ.setdefault('NUMBA_CACHE_DIR', '/tmp/claude-0/s/094454384426/scratchpad/work/numba')
R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures']; S='/tmp/claude-0/s/094454384426/scratchpad'
import bpy, numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import s7m, repaint
from wear_cut import welded
def shells(name, shift=(0,0,0)):
    meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read()); lod=repaint.level({**meta,'lods':[meta['lods'][0]]},blob,np.asarray(shift,float))
    T=lod['tris'].astype(int); P=lod['pos']; first,of=welded(P); f=of[T]; e=np.concatenate([f[:,0],f[:,1]]),np.concatenate([f[:,1],f[:,2]])
    n,lab=connected_components(coo_matrix((np.ones(len(e[0]),np.int8),e),shape=(len(first),len(first))),directed=False); lab=lab[f[:,0]]; mid=P[T].mean(1)
    return meta['height'],[mid[lab==l] for l in range(n)]
def turned(P,k):
    for _ in range(k): P=np.stack([-P[:,2],P[:,1],P[:,0]],1)
    return P
def raw(piece,n=60000):
    P=np.load(f'{R}/build/{piece}/body.npz')['P'].astype(float); return P[np.random.default_rng(1).permutation(len(P))[:n]], float(P[:,1].max())
if sys.argv[1]=='yeb':
    import yeb_body as y, importlib; m=importlib.import_module('yeb'); H,ss=shells('yeb',getattr(m,'SHIFT',(0,0,0))); big=max(ss,key=len); P,h=raw('yeb'); P=P*y.GROWN/h
    for k in range(4):
        d=cKDTree(turned(P,k)+[0,y.LIFT,0]).query(big)[0]/H; print('yeb turned',k*90,round(float(np.median(d)),4),round(float(np.percentile(d,90)),4))
else:
    import shub_niggurath_pieces as pc, shub_niggurath_rig as rig, importlib; m=importlib.import_module('shub_niggurath'); H,ss=shells('shub_niggurath',getattr(m,'SHIFT',(0,0,0)))
    for kind,place in (('mass',rig.mass_place),('leg',lambda p:rig.leg_place(1,p)),('rope',lambda p:rig.rope_place(0,p)),('mouth',lambda p:rig.mouth_place(2,p)),('horn',lambda p:rig.horn_place('L',p))):
        P,h=raw(pc.FROM[kind]); P=P/h
        for k in range(4):
            t=cKDTree(place(pc._faced(kind,turned(P,k)))); got=min((float(np.median(t.query(q)[0]))/H,float(np.percentile(t.query(q)[0],90))/H,len(q)) for q in ss if len(q)>200); print(kind,'turned',k*90,[round(v,4) for v in got])
