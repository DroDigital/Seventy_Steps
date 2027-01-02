"""python3 -I stretch.py [--dir worn] [--say N] [asset ...]: where a dressed body's picture is drawn out over it. For each triangle of level 0: how many texels a metre has along the
picture's worst and best way (singular values of place -> texel). Stretched: the worst way holds less than a third of what is usual on that piece. Neighbouring ones are one place.
Prints per asset the share of its area, and its largest places: size in millimetres, in the game's pixels at two metres, where it lies, which piece."""
import sys, os
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R]
import numpy as np, s7m, wear
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
args=sys.argv[1:]; d=S+'/worn'; say=3
if '--dir' in args: i=args.index('--dir'); d=args[i+1]; del args[i:i+2]
if '--say' in args: i=args.index('--say'); say=int(args[i+1]); del args[i:i+2]
names=args or sorted(f[:-4] for f in os.listdir(d) if f.endswith('.s7m'))
SHARE=float(os.environ.get('SHARE','0.33'))
def look(name):
    meta,blob=s7m.unpack(open(f'{d}/{name}.s7m','rb').read())
    sheet=meta.get('sheet')
    if not sheet: return None
    return meta,sheet,blob
def uv_of(meta,blob):
    import inspect
    return wear.level(meta,blob,0,0)
rows=[]
for name in names:
    got=look(name)
    if got is None: continue
    meta,sheet,blob=got
    lv=wear.level(meta,blob,0,0.0)
    uv,P,T=lv['uv'].copy(),np.asarray(lv['pos'],float),np.asarray(lv['tris'],int); uv[:,1]=1-uv[:,1]
    W,H=sheet['size']; x=uv[T]*[W,H]; p=P[T]
    e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0]; a=np.linalg.norm(e1,axis=1); a[a==0]=1e-12
    u=e1/a[:,None]; b=(e2*u).sum(1); r=e2-b[:,None]*u; c=np.linalg.norm(r,axis=1); area=a*c/2
    c=np.maximum(c,1e-9); f1,f2=x[:,1]-x[:,0],x[:,2]-x[:,0]
    J1=f1/a[:,None]; J2=(f2-(b/a)[:,None]*f1)/c[:,None]
    G11,G22,G12=(J1**2).sum(1),(J2**2).sum(1),(J1*J2).sum(1)
    mid,dif=(G11+G22)/2,np.sqrt(((G11-G22)/2)**2+G12**2); lo,hi=np.sqrt(np.maximum(mid-dif,0)),np.sqrt(mid+dif)
    m=x.mean(1); of=np.full(len(T),-1); names_=[]
    for k,q in enumerate(sheet['pieces']):
        if q.get('skins'): names_.append(None); continue
        names_.append(q['texture'])
        ix,iy=q['at']; w,h=q['size'][:2]
        y=m[:,1]
        in_=(m[:,0]>=ix)&(m[:,0]<ix+w)&(y>=iy)&(y<iy+h); of[in_]=k
    bad=np.zeros(len(T),bool)
    for k in set(of):
        on=of==k
        if k<0 or not on.any(): continue
        o=np.argsort(hi[on]); cs=np.cumsum(area[on][o]); usual=hi[on][o][np.searchsorted(cs,cs[-1]/2)]
        bad[on]=(lo[on]<SHARE*usual)&(hi[on]>3*lo[on])
    bad&=area>0
    share=area[bad].sum()/area.sum()
    _,w=np.unique(np.round(P/1e-5).astype(np.int64),axis=0,return_inverse=True); w=w.ravel(); t=w[T[bad]]
    n=w.max()+1; g=coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),(n,n))
    _,l=connected_components(g,directed=False); l=l[t[:,0]] if len(t) else np.zeros(0,int)
    A=area[bad]; mids=p[bad].mean(1); which=of[bad]
    out=[]
    for j in np.unique(l):
        on=l==j; s=np.sqrt(A[on].sum()); out.append((s,np.average(mids[on],0,weights=A[on]),names_[which[on][0]],on.sum(),np.average((lo/np.maximum(hi,1e-9))[bad][on],weights=A[on])))
    out.sort(key=lambda v:-v[0])
    rows.append((out[0][0]/0.0072 if out else 0,name,share,meta['height'],out[:say]))
rows.sort(key=lambda r:-r[0])
for big,name,share,h,out in rows:
    print(f'{name:24s} h {h:6.2f} stretched {100*share:5.2f}%  '+' | '.join(f"{s*1000:.0f} mm ({s/0.0072:.0f} px) at {np.round(c,2).tolist()} {pc} {n}t {q:.2f}" for s,c,pc,n,q in out))
