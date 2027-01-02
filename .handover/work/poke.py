"""python3 -I poke.py [--new eased] [asset ...]: what is seen of each piece of a body (its separate meshes) in every clip, before the easing and after: says where a piece is seen much more than it was
(something inside that has come out through the skin) or much less (something drowned in it). Six views, each clip at a few frames, the morphs in."""
import sys,os,subprocess,tempfile
S='/tmp/claude-0/s/094454384426/scratchpad'; os.environ.setdefault('NUMBA_CACHE_DIR',S+'/work/numba'); A=sys.argv[1:]; new=S+'/eased'
if '--new' in A: i=A.index('--new'); new=A[i+1]; del A[i:i+2]
sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np,s7m,repaint
from numba import njit
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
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
def clips_of(path):
    t=subprocess.run(['node',S+'/work/posed.mjs',path,'/dev/null','list'],capture_output=True,text=True,cwd='/home/user/Seventy_Steps').stdout.split('\n')
    return [(l.split()[0],int(l.split()[1])) for l in t if len(l.split())==2]
def corners(path,poses):
    t=tempfile.mktemp(dir=S+'/work'); subprocess.run(['node',S+'/work/posed.mjs',path,t,*poses],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,cwd='/home/user/Seventy_Steps'); Q=np.fromfile(t,np.float32).reshape(len(poses),-1,3); os.remove(t); return Q.astype(float)
for name in A or sorted(f[:-4] for f in os.listdir(new) if f.endswith('.s7m')):
    old=f'{S}/worn/{name}.s7m'; meta,blob=s7m.unpack(open(old,'rb').read()); lv=repaint.level(meta,blob,0.0); T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); H=meta['height']
    _,f,of=np.unique(np.round(P/(2e-5*H)).astype(np.int64),axis=0,return_index=True,return_inverse=True); of=of.ravel(); F=of[T]; _,pc=connected_components(coo_matrix((np.ones(3*len(F)),(F.ravel(),np.roll(F,1,1).ravel())),(len(f),len(f))),directed=False); tp=pc[F[:,0]]; n=pc.max()+1
    part=np.asarray(lv['part'])[T[:,0]].astype(int); cl=clips_of(old); poses=[f'{c}:{round(k*q,1)}' for c,k in cl for q in ((.3,.7) if not c.startswith(('hurt','turn','stagger')) else (.4,))]
    a,b=corners(old,poses),corners(f'{new}/{name}.s7m',poses); px=max(np.ptp(a[0],0).max(),H)/170; found={}
    for k,pose in enumerate(poses):
        for yaw in range(0,360,60):
            c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw)); cnt=[]; rng=None
            for Q in (a[k],b[k]):
                X=Q[:,0]*c-Q[:,2]*s; Z=Q[:,0]*s+Q[:,2]*c; Y,Z=Q[:,1]*.99-Z*.15,Q[:,1]*.15+Z*.99
                if rng is None: rng=X.min()-3*px,Y.max()+3*px,int(np.ptp(X)/px)+7,int(np.ptp(Y)/px)+7
                o=seen((X-rng[0])/px,(rng[1]-Y)/px,Z,T,rng[2],rng[3],bool(meta.get('lined'))); cnt.append(np.bincount(tp[o[o>=0]],minlength=n).astype(float))
            d=cnt[1]-cnt[0]; rel=np.abs(d)/np.sqrt(cnt[0]+8)
            for q in np.flatnonzero((np.abs(d)>14)&((cnt[1]>2.2*cnt[0]+6)|(cnt[0]>2.2*cnt[1]+6))):
                v=(abs(d[q]),pose,yaw,int(cnt[0][q]),int(cnt[1][q])); found.setdefault(int(q),[]).append(v)
    say=[]
    for q,v in sorted(found.items(),key=lambda w:-max(w[1])[0])[:6]:
        m=max(v); on=tp==q; say.append(f"{meta['parts'][np.bincount(part[on]).argmax()]['name']} ({on.sum()} tri, at {P[T[on]].mean((0,1)).round(2).tolist()}): {m[3]} -> {m[4]} dots in {m[1]} from {m[2]}, {len(v)} looks")
    print(name,len(poses),'poses:','; '.join(say) if say else 'nothing comes out or goes in',flush=True)
