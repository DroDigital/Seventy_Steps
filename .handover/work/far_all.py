"""far_all.py <id>...: for every creature, the shells of its shipped mesh that do not lie close on the original they wear (or wear none): a piece brought in turned the wrong way shows here"""
import os, sys, time
os.environ.setdefault('NUMBA_CACHE_DIR', '/tmp/claude-0/s/094454384426/scratchpad/work/numba')
R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures']; S='/tmp/claude-0/s/094454384426/scratchpad'
import bpy, importlib, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import s7m, repaint, wear_bodies, wear_fit
from wear_fit import welded
def one(name):
    t0=time.time()
    meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read()); mod=importlib.import_module(name); sk=mod.skeleton()
    shift=np.asarray(getattr(mod,'SHIFT',(0,0,0)),float); lod=repaint.level({**meta,'lods':[meta['lods'][0]]},blob,shift)
    laid=wear_bodies.of(name,mod,sk).laid; H=meta['height']; T=lod['tris'].astype(int); P=lod['pos']
    first,of=welded(P); f=of[T]; e=np.concatenate([f[:,0],f[:,1]]),np.concatenate([f[:,1],f[:,2]])
    n,lab=connected_components(coo_matrix((np.ones(len(e[0]),np.int8),e),shape=(len(first),len(first))),directed=False); lab=lab[f[:,0]]
    mid=P[T].mean(1); w=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); area=np.linalg.norm(w,axis=1)/2; way=w/np.maximum(2*area[:,None],1e-12)
    whose=wear_fit.shells(laid,lod); r=np.random.default_rng(1); out=[]; ours=0.0
    for l in range(n):
        on=np.flatnonzero(lab==l); share=area[on].sum()/area.sum()
        some=on if len(on)<=300 else r.choice(on,300,replace=False)
        k=int(np.bincount(whose[on]+2).argmax())-2
        if k==-2: ours+=share
        if k>=0: d=laid.sources[k].asked(mid[some],way[some])[0]
        elif k==-1:
            got=laid.look(mid[some],way[some]); d=got.far; j=None; src='of '+','.join(sorted({laid.sources[i].sheet for i in got.source if i>=0})[:5])
        else:
            rough=laid.roughly(mid[some]); near=np.argsort(np.median(rough,0))[:4]
            ds=[laid.sources[j].asked(mid[some],way[some])[0] for j in near]; j=int(np.argmin([np.median(v) for v in ds])); d=ds[j]
            if k==-2: k=-2-int(near[j])*0
            src=laid.sources[near[j]].sheet
        src=laid.sources[k].sheet if k>=0 else src
        m,q=np.median(d)/H,np.percentile(d,90)/H
        if share>0.004 and (k==-2 or m>0.004 or q>0.014): out.append((share,f'    {"CODE  " if k==-2 else "      "}{share*100:5.1f}% {len(on):5d} tris at {np.round(mid[on].mean(0),2)} nearest {src} median {m:.4f} p90 {q:.4f}'))
    print(f'{name}: {n} shells, {len(laid.sources)} originals, code {ours*100:.1f}%, reach {laid.reach/H:.3f}, {time.time()-t0:.0f} s'); [print(t) for _,t in sorted(out,reverse=True)[:12]]; sys.stdout.flush()
for name in sys.argv[1:]:
    try: one(name)
    except Exception as x: print(name,'FAILED',repr(x)[:300],flush=True)
