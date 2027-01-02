"""python3 -I bald_moving.py [--dir eased] [--out dir] [asset ...]: where a body's picture has next to no grain against its own usual (its generator saw nothing there and smeared it), as it is seen moving: the largest such places.
As stretch_moving.py."""
import sys, os, subprocess, json, tempfile, re
S='/tmp/claude-0/s/094454384426/scratchpad'; os.environ.setdefault('NUMBA_CACHE_DIR', S+'/work/numba')
args=sys.argv[1:]; d=S+'/eased'; out=S+'/work/hidmv'
if '--dir' in args: i=args.index('--dir'); d=args[i+1]; del args[i:i+2]
if '--out' in args: i=args.index('--out'); out=args[i+1]; del args[i:i+2]
sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear
from scipy import ndimage
from numba import njit
from posesee import grain, piece_of
os.makedirs(out,exist_ok=True)
names=args or sorted(f[:-4] for f in os.listdir(d) if f.endswith('.s7m'))
@njit(cache=True)
def seen(sx,sy,z,T,w,h,both):
    out=np.full((h,w),-1,np.int32); zb=np.full((h,w),-1e18)
    for t in range(len(T)):
        a,b,c=T[t,0],T[t,1],T[t,2]; ar=(sx[b]-sx[a])*(sy[c]-sy[a])-(sx[c]-sx[a])*(sy[b]-sy[a])
        if abs(ar)<1e-9: continue
        x0,x1=max(int(min(sx[a],sx[b],sx[c])),0),min(int(max(sx[a],sx[b],sx[c]))+1,w-1); y0,y1=max(int(min(sy[a],sy[b],sy[c])),0),min(int(max(sy[a],sy[b],sy[c]))+1,h-1)
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px,py=x+.5,y+.5; p=((sx[b]-px)*(sy[c]-py)-(sx[c]-px)*(sy[b]-py))/ar; q=((sx[c]-px)*(sy[a]-py)-(sx[a]-px)*(sy[c]-py))/ar; r=1-p-q
                if p<0 or q<0 or r<0: continue
                k=p*z[a]+q*z[b]+r*z[c]
                if k>zb[y,x]: zb[y,x]=k; out[y,x]=t if (ar<0 or both) else -2
    return out
VIEWS=[(y,0.15) for y in range(0,360,60)]
def clips_of(path):
    t=subprocess.run(['node',S+'/work/posed.mjs',path,'/dev/null','list'],capture_output=True,text=True,cwd='/home/user/Seventy_Steps').stdout.split('\n')
    return [(l.split()[0],int(l.split()[1])) for l in t if len(l.split())==2]
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
def grained(meta,uv,T,of,P,area):
    W,H=meta['sheet']['size']; r=np.random.default_rng(0); sh=r.dirichlet(np.ones(3),12); g=np.ones(len(T)); raw=np.zeros(len(T)); m=P[T].mean(1)
    for k in set(of.tolist()):
        if k<0: continue
        q=meta['sheet']['pieces'][k]; on=np.flatnonzero(of==k); f=f"/home/user/Seventy_Steps/public/creatures/textures/{q['texture']}.jpg"
        if not os.path.exists(f): continue
        L=(np.asarray(Image.open(f).convert('L'),np.float32)/255)**.6; (ix,iy),(w,h)=q['at'],q['size'][:2]; sc=L.shape[1]/w
        d=np.abs(L-gaussian_filter(L,2.5))/np.maximum(gaussian_filter(L,12),.08); at=np.einsum('sc,tcd->tsd',sh,uv[T[on]]*[W,H]); x=np.clip((at[...,0]-ix)*sc,0,L.shape[1]-1).astype(int); y=np.clip((at[...,1]-iy)*sc,0,L.shape[0]-1).astype(int); raw[on]=d[y,x].mean(1)
    a=area/area.sum(); wide=.018*meta['height']; dd,j=cKDTree(m).query(m,k=min(24,len(m))); by=np.exp(-(dd/wide)**2)*a[j]; raw=(raw[j]*by).sum(1)/by.sum(1)
    for k in set(of.tolist()):
        on=of==k; o=np.argsort(raw[on]); cs=np.cumsum(area[on][o]); g[on]=raw[on]/max(raw[on][o][min(np.searchsorted(cs,cs[-1]/2),on.sum()-1)],1e-4)
    whole=np.sort(raw)[int(.5*len(raw))]; return raw
def openness(P,T,N=48):
    """How much of the sky each face sees as the body stands: what share of the looks at it from outside reach it."""
    k=np.arange(N)+.5; ph=np.arccos(1-2*k/N); th=np.pi*(1+5**.5)*k; D=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1)
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12); px=np.ptp(P,0).max()/420; got=np.zeros(len(T)); could=np.zeros(len(T)); m=P[T].mean(1)
    for d in D:
        u=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]); u/=np.linalg.norm(u); v=np.cross(d,u); X,Y,Z=P@u,P@v,P@d; x0,y0=X.min(),Y.min()
        o=seen((X-x0)/px+1,(Y-y0)/px+1,Z,T,int(np.ptp(X)/px)+3,int(np.ptp(Y)/px)+3,True); zb=np.full(o.shape,-1e18); on=o>=0; zb[on]=(m[o[on]]@d)
        f=n@d; g=f>.25; cx=np.clip(((m@u-x0)/px+1).astype(int),0,o.shape[1]-1); cy=np.clip(((m@v-y0)/px+1).astype(int),0,o.shape[0]-1)
        could[g]+=f[g]; vis=g&((o[cy,cx]==np.arange(len(T)))|(m@d>=zb[cy,cx]-3*px)); got[vis]+=f[vis]
    return got/np.maximum(could,1e-9)
def smear(raw,op,of,P,T,area,h):
    """How much grain a hidden face has against the open skin about it (1: as much)."""
    m=P[T].mean(1); out=np.ones(len(T)); free=op>.6
    for k in set(of.tolist()):
        on=np.flatnonzero((of==k)&(op<.45)); fr=np.flatnonzero((of==k)&free)
        if k<0 or len(fr)<20 or not len(on): continue
        dd,j=cKDTree(m[fr]).query(m[on],k=min(60,len(fr))); w=area[fr][j]; r=raw[fr][j]; o=np.argsort(r,1); cs=np.cumsum(np.take_along_axis(w,o,1),1); q=(cs>=cs[:,-1:]*.5).argmax(1); mid=np.take_along_axis(r,o,1)[np.arange(len(on)),q]
        out[on]=raw[on]/np.maximum(mid,1e-4)
    return out
def main():
    for name in names:
        path=f'{d}/{name}.s7m'; meta,blob=s7m.unpack(open(path,'rb').read()); sheet=meta.get('sheet')
        if not sheet: continue
        poses=['rest:0']
        cl=[(c,n) for c,n in clips_of(path) if not c.startswith(('hurt','turn','stagger'))]; cl=[v for v in cl if v[0] in ('idle','walk','run','death')]+[v for v in cl if v[0] not in ('idle','walk','run','death')][:9]
        poses+=[f'{c}:{round(n*k,1)}' for c,n in cl for k in ((.5,) if c in ('idle','death') else (.25,.75) if c in ('walk','run') else (.35,))]
        t=tempfile.mktemp(dir=S+'/work'); subprocess.run(['node',S+'/work/posed.mjs',path,t,*poses],check=True,stdout=subprocess.DEVNULL,cwd='/home/user/Seventy_Steps')
        Q=np.fromfile(t,np.float32).reshape(len(poses),-1,3); os.remove(t)
        lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); T=np.asarray(lv['tris'],int); uv[:,1]=1-uv[:,1]; size=np.array(sheet['size'],float); of=piece_of(sheet,uv,T)
        lo0,hi0,area=grain(Q[0].astype(float),T,uv,size); R0=Q[0].astype(float); op=openness(R0,T); G=smear(grained(meta,uv,T,of,R0,area),op,of,R0,T,area,meta['height']); usual=np.ones(len(T)); h=meta['height']
        for k in set(of.tolist()):
            on=of==k; o=np.argsort(hi0[on]); cs=np.cumsum(area[on][o]); usual[on]=hi0[on][o][min(np.searchsorted(cs,cs[-1]/2),on.sum()-1)]
        rest=lo0/usual; span=np.ptp(Q[0],0).max(); px=max(0.0072,span/260); rows=[]; drawn=np.zeros(len(T)); times=np.zeros(len(T))
        for p,P in zip(poses,Q.astype(float)):
            lo,_,_=grain(P,T,uv,size); bad=G; n=a4=a25=pose4=0; best=(0,)
            for yaw,pitch in VIEWS:
                c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw)); X=P[:,0]*c-P[:,2]*s; Z=P[:,0]*s+P[:,2]*c; cp,sp=np.cos(pitch),np.sin(pitch); Y,Z=P[:,1]*cp-Z*sp,P[:,1]*sp+Z*cp
                o=seen((X-X.min())/px+1,(Y.max()-Y)/px+1,Z,T,int(np.ptp(X)/px)+3,int(np.ptp(Y)/px)+3,bool(meta.get('lined'))); on=o>=0; i=o[on]; b=np.zeros(o.shape,bool); b[on]=bad[i]<.5
                n+=len(i); a4+=int(b.sum()); a25+=int((bad[i]<.3).sum()); pose4+=int(((bad[i]<.5)&(rest[i]>=.5)).sum()); np.add.at(times,i,1); np.add.at(drawn,i,bad[i]<.5)
                l,m=ndimage.label(ndimage.binary_closing(b)&on)
                if m:
                    cnt=np.bincount(l[b],minlength=m+1); cnt[0]=0; j=int(cnt.argmax())
                    if cnt[j]*px*px>best[0]:
                        w=o[(l==j)&b]; best=(float(cnt[j]*px*px),yaw,[round(v,2) for v in P[T[w]].mean((0,1)).tolist()],float(np.median(bad[w])),float(np.median(rest[w])),sheet['pieces'][max(0,int(np.bincount(np.maximum(of[w],0)).argmax()))]['texture'])
            rows.append(dict(pose=p,share=round(100*a4/max(n,1),2),quarter=round(100*a25/max(n,1),2),moving=round(100*pose4/max(n,1),2),side=round(best[0]**.5,3),yaw=best[1] if best[0] else 0,at=best[2] if best[0] else None,bad=round(best[3],2) if best[0] else 1,rest=round(best[4],2) if best[0] else 1,piece=best[5] if best[0] else ''))
        json.dump(dict(height=h,rows=rows),open(f'{out}/{name}.json','w')); r=rows[0]; m=[v for v in rows[1:]]; w=max(m,key=lambda v:v['side']); mean=np.mean([v['share'] for v in m]); mid=np.mean([v['moving'] for v in m])
        print(f"{name:26s} h {h:6.2f} rest {r['share']:5.2f}% | moving: mean {mean:5.2f}% (of it by the pose {mid:5.2f}%) worst {max(v['share'] for v in m):5.2f}% | largest place {w['side']*100:4.0f} cm = {100*w['side']/h:4.1f}% of its height, {w['side']/.0072:3.0f} px at 2 m, {w['pose']} from {w['yaw']} at {w['at']}: {w['bad']} (at rest {w['rest']}) {w['piece']}",flush=True)
main()
