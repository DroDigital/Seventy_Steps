"""python3 -I flat_seen.py [--dir worn] [--say N] [--pics folder] [asset ...]: places of a dressed body, seen from outside, where its picture is one plain colour with a
sharp border to what is painted beside it: what the generator took for hidden and filled in. Drawn from 18 sides; the largest N per asset: size, where, which piece."""
import sys, os
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S+'/work/numba')
sys.path[:0]=[S+'/work',R]
import numpy as np, s7m, see
from numba import njit
from scipy import ndimage
from PIL import Image
args=sys.argv[1:]; d=S+'/worn'; say=2; pics=None
for k in ('--dir','--say','--pics'):
    if k in args:
        i=args.index(k); v=args[i+1]; del args[i:i+2]
        if k=='--dir': d=v
        elif k=='--say': say=int(v)
        else: pics=v; os.makedirs(v,exist_ok=True)
TH=float(os.environ.get('TH','1.0'))
names=args or sorted(f[:-4] for f in os.listdir(d) if f.endswith('.s7m'))
@njit(cache=True)
def paint(sx,sy,z,T,UV,img,w,h,both):
    H,W=img.shape[:2]; out=np.zeros((h,w,3),np.float32); zb=np.full((h,w),-1e18); who=np.full((h,w),-1,np.int32)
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
                if ar<0 or both:
                    who[y,x]=t
                    u=p*UV[t,0,0]+q*UV[t,1,0]+r*UV[t,2,0]; v=p*UV[t,0,1]+q*UV[t,1,1]+r*UV[t,2,1]
                    i=min(max(int((1-v)*H),0),H-1); j=min(max(int(u*W),0),W-1)
                    out[y,x,0]=img[i,j,0]; out[y,x,1]=img[i,j,1]; out[y,x,2]=img[i,j,2]
                else: who[y,x]=-2
    return out,zb,who
VIEWS=[(y,0.12) for y in range(0,360,45)]+[(y,0.6) for y in range(0,360,60)]+[(0,1.2),(180,1.2),(90,-0.3),(270,-0.3)]
def turned(P,yaw,pitch):
    c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw)); X=P[:,0]*c-P[:,2]*s; Z=P[:,0]*s+P[:,2]*c; cp,sp=np.cos(pitch),np.sin(pitch)
    return X,P[:,1]*cp-Z*sp,P[:,1]*sp+Z*cp
box=lambda a,n: ndimage.uniform_filter(a,n,mode='constant')
rows=[]
for name in names:
    meta,_=s7m.unpack(open(f'{d}/{name}.s7m','rb').read()); sh=meta.get('sheet')
    if not sh: continue
    P,T,UV,img,marks,height=see.thing(f'{d}/{name}.s7m'); W,H=sh['size']
    size=np.ptp(P,0).max(); px=max(0.0036,size/760)
    A=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); e,g=UV[:,1]-UV[:,0],UV[:,2]-UV[:,0]
    dens=float(np.sqrt(np.abs(e[:,0]*g[:,1]-e[:,1]*g[:,0]).sum()*img.shape[0]*img.shape[1]/max(A.sum(),1e-9)))
    im=np.ascontiguousarray(see.mip(img,max(1,int(dens*px))).astype(np.float32)[...,:3])
    found=[]
    for yaw,pitch in VIEWS:
        X,Y,Z=turned(P,yaw,pitch); w_,h_=int(np.ptp(X)/px)+3,int(np.ptp(Y)/px)+3
        out,zb,who=paint((X-X.min())/px+1,(Y.max()-Y)/px+1,Z,T,UV,im,w_,h_,bool(meta.get('lined')))
        on=(who>=0).astype(np.float64); L=out@np.array([.3,.59,.11]); n=np.maximum(box(on,5),1e-6); m=box(L*on,5)/n
        sd=np.sqrt(np.maximum(box(L*L*on,5)/n-m*m,0)); full=box(on,5)>0.98
        plain=full&(sd<TH)&(m>12); plain=ndimage.binary_opening(plain,iterations=2)
        l,k=ndimage.label(plain)
        for j,sl in enumerate(ndimage.find_objects(l)):
            q=l[sl]==j+1; ar=q.sum()
            if ar*px*px<(0.012*height)**2: continue
            y0,y1,x0,x1=max(sl[0].start-9,0),sl[0].stop+9,max(sl[1].start-9,0),sl[1].stop+9
            here=l[y0:y1,x0:x1]==j+1; near=ndimage.binary_dilation(here,iterations=7)&~ndimage.binary_dilation(here,iterations=3)&(who[y0:y1,x0:x1]>=0)
            if near.sum()<30: continue
            ring=float(np.median(sd[y0:y1,x0:x1][near])); jump=float(np.abs(np.median(L[y0:y1,x0:x1][near])-np.median(L[y0:y1,x0:x1][here])))
            if ring<2.5*TH: continue
            t=np.unique(who[y0:y1,x0:x1][here]); at=P[T[t]].mean((0,1)); mid=UV[t].mean((0,1)); tx,ty=mid[0]*W,(1-mid[1])*H
            tex=next((g['texture'] for g in sh['pieces'] if not g.get('skins') and 0<=tx-g['at'][0]<g['size'][0] and 0<=ty-g['at'][1]<g['size'][1]),'patch')
            cy,cx=ndimage.center_of_mass(here); cy,cx=int(cy)+y0,int(cx)+x0; r=int(max(70,1.1*max(y1-y0,x1-x0))); crop=None
            if pics:
                pad=np.pad(out,((r,r),(r,r),(0,0)),constant_values=58); crop=pad[cy:cy+2*r,cx:cx+2*r].copy(); edge=np.pad(np.zeros_like(who,bool),r); full_=np.zeros_like(who,bool); full_[y0:y1,x0:x1]=here; edge[r:-r,r:-r]=ndimage.binary_dilation(full_,iterations=3)&~ndimage.binary_dilation(full_,iterations=2); crop[edge[cy:cy+2*r,cx:cx+2*r]]=(255,0,255)
            found.append((ar*px*px*min(ring/3,3),ar*px*px,yaw,pitch,at,tex,ring,jump,np.median(out[y0:y1,x0:x1][here],0),crop))
    found.sort(key=lambda f:-f[0]); kept=[]
    for f in found:
        if all(np.linalg.norm(f[4]-g[4])>0.05*height for g in kept): kept.append(f)
        if len(kept)>=say: break
    for i_,f in enumerate(kept):
        s=np.sqrt(f[1])
        if pics and not (f[4][1]<0.06*height): Image.fromarray(np.clip(f[9],0,255).astype(np.uint8)).resize((300,300),Image.LANCZOS).save(f'{pics}/{100*s/height*min(f[6]/3,3)/3:05.1f}_{name}_{i_}.png')
        rows.append((s/height,f'{name:24s} {s*1000:5.0f} mm = {100*s/height:4.1f}% of its height, {s/0.0072:4.0f} px at 2 m; from {f[2]} deg up {f[3]}; at {f[4].round(2)}; {f[5]}; beside it {f[6]:.1f}, off by {f[7]:.0f}; colour {f[8].round()}'))
    print(name,len(found),flush=True) if len(names)>3 else None
rows.sort(reverse=True)
for _,r in rows: print(r)
