"""padshare.py [--dir D] [ids]: how much of a body's skin shows what lies between the islands of its original's picture (flat filling), by piece; judge/<id>_pad.npz (share of each LOD0 triangle)."""
import sys,os,re,time,traceback; S='/tmp/claude-0/s/094454384426/scratchpad'; a=sys.argv[1:]; D=S+'/worn'
if a[:1]==['--dir']: D=a[1]; a=a[2:]
names=a or [l.strip() for l in open(S+'/work/ez_all.txt')][::-1]
sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear, posesee as V, originals
from scipy.ndimage import distance_transform_edt
from wear_retouch import source_of
def mask(piece):
    """how far (texels of 2048) each texel lies outside the islands"""
    src=source_of(piece); f=f'{S}/work/masks/{src}.npy'
    if os.path.exists(f): return np.load(f)
    d=originals.body(src); T,UV=d['T'],d['UV'].astype(np.float32); uv=UV[T] if UV.ndim==2 else UV; N=2048
    e,g=uv[:,1]-uv[:,0],uv[:,2]-uv[:,0]; tx=np.abs(e[:,0]*g[:,1]-e[:,1]*g[:,0])*.5*N*N; r=np.random.default_rng(5); many=np.clip(np.ceil(tx*3).astype(int),1,4000); who=np.repeat(np.arange(len(T)),many); x,y=r.random(len(who),np.float32),r.random(len(who),np.float32); x,y=np.where(x+y>1,1-x,x),np.where(x+y>1,1-y,y)
    p=uv[who,0]*(1-x-y)[:,None]+uv[who,1]*x[:,None]+uv[who,2]*y[:,None]; on=np.zeros((N,N),bool); on[np.clip(((1-p[:,1])*N).astype(int),0,N-1),np.clip((p[:,0]*N).astype(int),0,N-1)]=True
    out=distance_transform_edt(~on).astype(np.float16); np.save(f,out); return out
pieces={p for p in os.listdir(os.path.dirname(originals.path('gug','x')).rsplit('/',1)[0])} if False else None
for name in names:
    t0=time.time()
    try:
        meta,blob=s7m.unpack(open(f'{D}/{name}.s7m','rb').read())
        if not meta['lods']: continue
        lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); uv[:,1]=1-uv[:,1]; T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); sheet=meta['sheet']; size=np.array(sheet['size'],float); of=V.piece_of(sheet,uv,T); lo,hi,area=V.grain(P,T,uv,size)
        w=np.random.default_rng(3).dirichlet(np.ones(3),24); at=np.einsum('sk,tkd->tsd',w,uv[T]*size); share=np.zeros(len(T)); said=[]
        for k in np.unique(of[of>=0]):
            q=sheet['pieces'][k]; tex=q['texture']; m=np.flatnonzero(of==k)
            if tex.endswith('_laid') or 'skins' in q and False: continue
            piece=re.sub(r'_\d{3,4}$','',tex)
            try: M=mask(piece)
            except BaseException as e: said.append(f'{tex} none'); continue
            z=np.array(q['size'],float); u=(at[m]-np.array(q['at']))/z*2048; off=M[np.clip(u[...,1].astype(int),0,2047),np.clip(u[...,0].astype(int),0,2047)]; share[m]=(off>1.5).mean(1)
            b=(share[m]*area[m]).sum(); said.append(f'{tex} {100*b/max(area[m].sum(),1e-9):.1f}% of it')
        A=area.sum(); np.savez(f'{S}/judge/{name}_pad.npz',share=share.astype(np.float32),area=area)
        print(f'{name:24s} {100*(share*area).sum()/A:5.1f} % of its skin; in triangles over .25: {100*area[share>.25].sum()/A:5.1f} %, over .5: {100*area[share>.5].sum()/A:5.1f} % ({(share>.25).sum()} of {len(T)}) |',', '.join(said),f'| {time.time()-t0:.0f} s',flush=True)
    except Exception: print(name,'FAILED',traceback.format_exc()[-300:],flush=True)
