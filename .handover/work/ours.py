"""python3 -I ours.py <asset> ...: how the triangles of what a creature's module adds by hand (`extras`, the last of every level) are told by its table: which
original each of their shells wears (-2 none, -1 whichever is nearest), and how far from it they lie."""
import sys, importlib, time, os
R='/home/user/Seventy_Steps/tools/creatures'; S='/tmp/claude-0/s/094454384426/scratchpad'
sys.path[:0]=[R, R+'/creatures', S+'/work']
import bpy, numpy as np, s7m, wear, wear_fit, wear_bodies
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
for name in sys.argv[1:]:
    t0=time.time()
    try:
        mod=importlib.import_module(name); sk=mod.skeleton()
        meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read())
        shift=np.asarray(getattr(mod,'SHIFT',(0.,0.,0.)),float)
        lod=wear.level(meta,blob,0,shift)
        try: ex=mod.extras(sk,None,None)
        except Exception as e:
            print(name,'extras:',type(e).__name__,e,flush=True); continue
        many=sum(len(x['tris']) for x in ex); n=len(lod['tris'])
        body=wear_bodies.of(name,mod,sk); of=wear_fit.shells(body.laid,lod)
        first,wel=wear_fit.welded(lod['pos']); f=wel[lod['tris']]
        e=np.concatenate([f[:,0],f[:,1]]),np.concatenate([f[:,1],f[:,2]])
        c,sh=connected_components(coo_matrix((np.ones(len(e[0]),np.int8),e),shape=(len(first),len(first))),directed=False); sh=sh[f[:,0]]
        mid=lod['pos'][lod['tris']].mean(1); nr=lod['nrm'][lod['tris']].mean(1); nr/=np.maximum(np.linalg.norm(nr,axis=1,keepdims=True),1e-9)
        last=np.arange(n-many,n)
        look=body.laid.look(mid[last],nr[last]) if True else None
        print(f'{name}: {many} of {n} by hand; told: '+', '.join(f'{int(v)}: {int(k)}' for v,k in zip(*np.unique(of[last],return_counts=True)))+f'; reach {body.laid.reach:.3f}; {time.time()-t0:.0f} s',flush=True)
        at=n-many
        for x in ex:
            k=np.arange(at,at+len(x['tris'])); at+=len(x['tris'])
            v,m=np.unique(of[k],return_counts=True); far=np.median(look.far[k-(n-many)])
            bones=x.get('bones'); b=bones[0] if bones is not None and len(bones) else '?'
            if v.max()>-2: print(f'    {len(k)} triangles ({b}) told {dict(zip(v.tolist(),m.tolist()))}, median {far:.4f} m from the originals, about {mid[k].mean(0).round(2).tolist()}',flush=True)
    except Exception as e:
        print(name,'FAILED',type(e).__name__,str(e)[:200],flush=True)
