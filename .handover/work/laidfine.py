"""laidfine.py [ids]: how fine the picture is on the faces laid anew against the faces about them that wear the generator's own (1: as fine), and how dense its texels are."""
import sys,os; S='/tmp/claude-0/s/094454384426/scratchpad'; names=sys.argv[1:]
sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear; from PIL import Image; from scipy.ndimage import gaussian_filter; from scipy.spatial import cKDTree; import posesee as V
TEX=os.environ.get('TEX') or '/home/user/Seventy_Steps/public/creatures/textures'
rows=[]
for a in names or sorted(f[:-4] for f in os.listdir(S+'/worn')):
    path=a if a.endswith('.s7m') else f'{S}/worn/{a}.s7m'
    meta,blob=s7m.unpack(open(path,'rb').read()); sheet=meta.get('sheet')
    if not sheet: continue
    lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); uv[:,1]=1-uv[:,1]; W,H=sheet['size']; of=V.piece_of(sheet,uv,T); _,hi,area=V.grain(P,T,uv,np.array([W,H],float))
    r=np.random.default_rng(0); sh=r.dirichlet(np.ones(3),16); raw=np.zeros(len(T)); m=P[T].mean(1); laid=np.zeros(len(T),bool)
    for k in set(of.tolist()):
        if k<0: continue
        q=sheet['pieces'][k]; on=np.flatnonzero(of==k); f=f"{TEX}/{q['texture']}.jpg"
        if not os.path.exists(f): continue
        L=(np.asarray(Image.open(f).convert('L'),np.float32)/255)**.6; (ix,iy),(w,h)=q['at'],q['size'][:2]; sc=L.shape[1]/w
        d=np.abs(L-gaussian_filter(L,2.5))/np.maximum(gaussian_filter(L,12),.08); at=np.einsum('sc,tcd->tsd',sh,uv[T[on]]*[W,H]); raw[on]=d[np.clip((at[...,1]-iy)*sc,0,L.shape[0]-1).astype(int),np.clip((at[...,0]-ix)*sc,0,L.shape[1]-1).astype(int)].mean(1)
        if q['texture'].endswith('_laid'): laid[on]=True
    A=np.flatnonzero(laid&(area>np.percentile(area,30))); B=np.flatnonzero(~laid)
    if len(A)<20 or len(B)<50: continue
    dd,j=cKDTree(m[B]).query(m[A],k=8); near=dd[:,-1]<.03*meta['height']; by=area[B][j]; own=(raw[B][j]*by).sum(1)/by.sum(1); den=(hi[B][j]*by).sum(1)/by.sum(1); A,own,den=A[near],own[near],den[near]
    if len(A)<20: continue
    w=area[A]; q=raw[A]/np.maximum(own,1e-4); med=lambda v:float(np.sort(v)[np.searchsorted(np.cumsum(w[np.argsort(v)]),.5*w.sum())])
    rows.append((med(q),a.split('/')[-1],round(100*area[laid].sum()/area.sum(),1),round(med(hi[A]/den),2))); print(rows[-1],flush=True)
for q,a,s,d in sorted(rows): print(f'{a:28s} {q:.2f} as fine   laid {s:5.1f} % of the skin   texels {d:.2f}')
