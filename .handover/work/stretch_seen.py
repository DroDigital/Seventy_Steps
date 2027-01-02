"""python3 -I stretch_seen.py [--dir worn] [--pic out.png view asset] [asset ...]: as stretch.py, but only what is seen from outside: the body is drawn from 18 sides, and of each side's
dots those are counted whose picture is drawn out over it (the worst way holds less than a third of what is usual on that piece, and less than a third of the best way).
Per asset: the share of the dots seen, the largest place in one view (as a square: its side in the game's pixels at two metres, and as a share of the body's height), which view, where, which piece."""
import sys, os
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S+'/work/numba')
sys.path[:0]=[R]
import numpy as np, s7m, wear
from numba import njit
from scipy import ndimage
args=sys.argv[1:]; d=S+'/worn'; pic=None
if '--dir' in args: i=args.index('--dir'); d=args[i+1]; del args[i:i+2]
if '--pic' in args: i=args.index('--pic'); pic=args[i+1:i+3]; del args[i:i+3]
names=args or sorted(f[:-4] for f in os.listdir(d) if f.endswith('.s7m'))
@njit(cache=True)
def ids(sx,sy,z,T,w,h,both):
    out=np.full((h,w),-1,np.int32); zb=np.full((h,w),-1e18)
    for t in range(len(T)):
        a,b,c=T[t,0],T[t,1],T[t,2]
        ar=(sx[b]-sx[a])*(sy[c]-sy[a])-(sx[c]-sx[a])*(sy[b]-sy[a])
        if abs(ar)<1e-9: continue
        x0,x1=max(int(min(sx[a],sx[b],sx[c])),0),min(int(max(sx[a],sx[b],sx[c]))+1,w-1)
        y0,y1=max(int(min(sy[a],sy[b],sy[c])),0),min(int(max(sy[a],sy[b],sy[c]))+1,h-1)
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px,py=x+.5,y+.5
                p=((sx[b]-px)*(sy[c]-py)-(sx[c]-px)*(sy[b]-py))/ar
                q=((sx[c]-px)*(sy[a]-py)-(sx[a]-px)*(sy[c]-py))/ar
                r=1-p-q
                if p<0 or q<0 or r<0: continue
                k=p*z[a]+q*z[b]+r*z[c]
                if k<=zb[y,x]: continue
                zb[y,x]=k
                out[y,x]=t if (ar<0 or both) else -2
    return out
def stretch(name):
    meta,blob=s7m.unpack(open(f'{d}/{name}.s7m','rb').read()); sheet=meta.get('sheet')
    if not sheet: return None
    lv=wear.level(meta,blob,0,0.0); uv,P,T=lv['uv'].copy(),np.asarray(lv['pos'],float),np.asarray(lv['tris'],int); uv[:,1]=1-uv[:,1]
    W,H=sheet['size']; x=uv[T]*[W,H]; p=P[T]
    e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0]; a=np.maximum(np.linalg.norm(e1,axis=1),1e-12)
    u=e1/a[:,None]; b=(e2*u).sum(1); r=e2-b[:,None]*u; c=np.linalg.norm(r,axis=1); area=a*c/2; c=np.maximum(c,1e-9)
    f1,f2=x[:,1]-x[:,0],x[:,2]-x[:,0]; J1=f1/a[:,None]; J2=(f2-(b/a)[:,None]*f1)/c[:,None]
    G11,G22,G12=(J1**2).sum(1),(J2**2).sum(1),(J1*J2).sum(1); mid,dif=(G11+G22)/2,np.sqrt(((G11-G22)/2)**2+G12**2)
    lo,hi=np.sqrt(np.maximum(mid-dif,0)),np.sqrt(mid+dif); m=x.mean(1); of=np.full(len(T),-1); tex=[]
    for k,q in enumerate(sheet['pieces']):
        tex.append(q['texture'])
        if q.get('skins'): continue
        ix,iy=q['at']; w,h=q['size'][:2]; of[(m[:,0]>=ix)&(m[:,0]<ix+w)&(m[:,1]>=iy)&(m[:,1]<iy+h)]=k
    bad=np.zeros(len(T),bool)
    for k in set(of.tolist()):
        on=of==k
        if k<0 or not on.any(): continue
        o=np.argsort(hi[on]); cs=np.cumsum(area[on][o]); usual=hi[on][o][min(np.searchsorted(cs,cs[-1]/2),on.sum()-1)]
        bad[on]=(lo[on]<0.33*usual)&(hi[on]>3*lo[on])
    return meta,P,T,bad,of,tex
VIEWS=[(y,0.12) for y in range(0,360,45)]+[(y,0.6) for y in range(0,360,60)]+[(0,1.2),(180,1.2),(90,-0.3),(270,-0.3)]
def turned(P,yaw,pitch):
    c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw)); X=P[:,0]*c-P[:,2]*s; Z=P[:,0]*s+P[:,2]*c; cp,sp=np.cos(pitch),np.sin(pitch)
    return X,P[:,1]*cp-Z*sp,P[:,1]*sp+Z*cp
rows=[]
for name in names:
    got=stretch(name)
    if got is None: continue
    meta,P,T,bad,of,tex=got; h=meta['height']; size=np.ptp(P,0).max(); px=max(0.0072,size/420); seen=wrong=0; best=(0,)
    for yaw,pitch in VIEWS:
        X,Y,Z=turned(P,yaw,pitch); w_,h_=int(np.ptp(X)/px)+3,int(np.ptp(Y)/px)+3
        o=ids((X-X.min())/px+1,(Y.max()-Y)/px+1,Z,T,w_,h_,bool(meta.get('lined')))
        on=o>=0; b=on&bad[np.maximum(o,0)]; seen+=on.sum(); wrong+=b.sum()
        l,n=ndimage.label(ndimage.binary_closing(b,iterations=1)&on)
        if n:
            c=np.bincount(l[b],minlength=n+1); c[0]=0; j=int(c.argmax())
            if c[j]*px*px>best[0]:
                t=o[(l==j)&b]; best=(c[j]*px*px,yaw,pitch,P[T[t]].mean((0,1)),tex[np.bincount(of[t]).argmax()])
    if best[0]:
        s=np.sqrt(best[0]); rows.append((s/h,f'{name:24s} h {h:6.2f} seen stretched {100*wrong/max(seen,1):5.2f}%  largest {s*1000:.0f} mm = {100*s/h:.1f}% of its height, {s/0.0072:.0f} px at 2 m, from {best[1]} ({best[2]}) at {np.round(best[3],2).tolist()} {best[4]}'))
rows.sort(reverse=True)
for _,r in rows: print(r)
