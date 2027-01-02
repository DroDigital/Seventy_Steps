"""srcstretch.py [--keep] <id ...>: how far each place of a body's skin has its original's picture drawn out where it is LAID (whatever picture of ours it was laid on): a blind spot of stretch_seen.py.
For each: share of the skin drawn out over 2, 3, 5 times and coarser than 200 texels to the metre that way; the largest places; judge/<id>_drawn.npz for the sheets."""
import sys,os; S='/tmp/claude-0/s/094454384426/scratchpad'; names=sys.argv[1:] or [l.strip() for l in open(S+'/work/ez_all.txt')][::-1]
sys.argv=['wear_quick.py']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures',S+'/work']
import numpy as np, importlib, importlib.util, time, traceback
import s7m, wear, wear_bodies, last_build
from wear import level, Kept, BUILT
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
def body_of(name):
    meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read()); says=importlib.import_module(f'{name}_wear') if importlib.util.find_spec(f'{name}_wear') else None
    kept=getattr(says,'KEPT',False); mod=Kept(name,meta,blob) if kept else importlib.import_module(name); sk=None if kept else mod.skeleton(); shift=np.asarray(getattr(mod,'SHIFT',(0.,0.,0.)),float)
    if not kept: last_build.read_back(name,[level(meta,blob,k,shift) for k in range(len(meta['lods']))])
    return wear_bodies.of(name,mod,sk),shift
if __name__=='__main__':
    for name in names:
        t=time.time(); out=f'{S}/judge/{name}_drawn.npz'
        if os.path.exists(out): continue
        try:
            if name in BUILT: print(name,'painted anew',flush=True); continue
            body,shift=body_of(name); meta,blob=s7m.unpack(open(f'{S}/worn/{name}.s7m','rb').read()); lv=level(meta,blob,0,shift); P=np.asarray(lv['pos'],float); T=np.asarray(lv['tris'],int)
            c=P[T]; n=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]); area=np.linalg.norm(n,axis=1)/2; n/=np.maximum(2*area,1e-15)[:,None]; worst=np.zeros(len(T)); told=np.zeros(len(T),int)
            b=np.array([[1/3,1/3,1/3],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]]); R=[]; D=[]; SRC=[]
            for w in b:
                q=np.einsum('k,nkd->nd',w,c); L=body.laid.look(q,n); M=L.map*2048; a=np.where(np.abs(n[:,1:2])<.9,[[0.,1.,0.]],[[1.,0.,0.]]); u=np.cross(n,a); u/=np.maximum(np.linalg.norm(u,axis=1,keepdims=True),1e-12); v=np.cross(n,u); J=np.stack([np.einsum('nij,nj->ni',M,u),np.einsum('nij,nj->ni',M,v)],2)
                s=np.linalg.svd(J,compute_uv=False); src=L.source; per=np.array([x.per for x in body.laid.sources]+[1])[src]*2048; off=src<0; R.append(np.where(off,1,per/np.maximum(s[:,1],1e-3))); D.append(np.where(off,1e4,s[:,1])); SRC.append(src)
            r,d,src=np.median(R,0),np.median(D,0),SRC[0]; bad=(r>2.)&(d<200); A=area.sum(); H=meta['height']
            e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1); _,at=np.unique(P.round(5),axis=0,return_inverse=True); e=np.sort(at.reshape(-1)[e],1); tri=np.tile(np.arange(len(T)),3); o=np.lexsort((e[:,1],e[:,0])); e,tri=e[o],tri[o]; j=np.flatnonzero((e[1:]==e[:-1]).all(1)); a1,a2=tri[j],tri[j+1]; k=bad[a1]&bad[a2]; _,lab=connected_components(coo_matrix((np.ones(k.sum()),(a1[k],a2[k])),shape=(len(T),)*2),directed=False)
            big=np.bincount(lab,np.where(bad,area,0)); top=np.argsort(-big)[:4]; where='; '.join(f"{100*np.sqrt(big[i]):.0f} cm at {np.average(c[lab==i].mean(1),0,area[lab==i]).round(2).tolist()} x{np.median(r[(lab==i)&bad]):.1f} of {body.laid.sources[int(np.bincount(np.maximum(src[(lab==i)&bad],0)).argmax())].sheet}" for i in top if big[i]>0)
            np.savez(out,r=r.astype(np.float32),d=d.astype(np.float32),src=src,area=area)
            print(f"{name:24s} over 2 {100*area[bad].sum()/A:5.1f} %  3 {100*area[bad&(r>3)].sum()/A:5.1f} %  5 {100*area[bad&(r>5)].sum()/A:5.1f} %  | {where} | {time.time()-t:.0f} s",flush=True)
        except Exception: print(name,'FAILED',traceback.format_exc()[-300:],flush=True)
