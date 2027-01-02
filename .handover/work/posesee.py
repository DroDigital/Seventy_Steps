"""python3 -I posesee.py <out.png> <asset|path.s7m> <clip>:<frame>[,...] --eye x,y,z --at x,y,z [--fov 50] [--h 700] [--modes pic,piece,drawn]
A body as a clip's frame poses it, seen through a lens that stands at `eye` and looks at `at` (metres, the body at the origin facing +z). A row a frame, a column a mode:
pic (its picture, unlit), piece (which picture each part wears, a colour each), drawn (how far the picture is drawn out there: the worst way's texels to the metre against what is usual of that picture; grey as usual, red a third, white a tenth; blue: coarse every way)."""
import sys, os, subprocess, json
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S+'/work/numba'); sys.path[:0]=[R, S+'/work']
import argparse, tempfile, numpy as np, s7m, wear
from numba import njit
from PIL import Image
from view import pages_of
import wear_sheet
if os.environ.get('POSETEX'): wear_sheet.TEXTURES=os.environ['POSETEX']
ap=argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('asset'); ap.add_argument('poses'); ap.add_argument('--eye'); ap.add_argument('--at'); ap.add_argument('--fov',type=float,default=50); ap.add_argument('--h',type=int,default=700); ap.add_argument('--modes',default='pic,piece,drawn')
argv=[]; i=1
while i<len(sys.argv):
    if sys.argv[i] in('--eye','--at'): argv.append(sys.argv[i]+'='+sys.argv[i+1]); i+=2
    else: argv.append(sys.argv[i]); i+=1
a=ap.parse_args(argv)
path=a.asset if '.s7m' in a.asset else f'{S}/worn/{a.asset}.s7m'
def posed(path,poses):
    t=tempfile.mktemp(dir=S+'/work'); subprocess.run(['node',S+'/work/posed.mjs',path,t,*poses],check=True,stdout=subprocess.DEVNULL,cwd='/home/user/Seventy_Steps')
    q=np.fromfile(t,np.float32).reshape(len(poses),-1,3).astype(float); os.remove(t); return q
def grain(P,T,uv,size):
    """texels to the metre: the worst way, the best way"""
    x=uv[T]*size; p=P[T]; e1,e2=p[:,1]-p[:,0],p[:,2]-p[:,0]; q=np.maximum(np.linalg.norm(e1,axis=1),1e-12); u=e1/q[:,None]; b=(e2*u).sum(1); r=e2-b[:,None]*u; c=np.maximum(np.linalg.norm(r,axis=1),1e-9)
    f1,f2=x[:,1]-x[:,0],x[:,2]-x[:,0]; J1=f1/q[:,None]; J2=(f2-(b/q)[:,None]*f1)/c[:,None]
    G11,G22,G12=(J1**2).sum(1),(J2**2).sum(1),(J1*J2).sum(1); mid,dif=(G11+G22)/2,np.sqrt(((G11-G22)/2)**2+G12**2)
    return np.sqrt(np.maximum(mid-dif,0)),np.sqrt(mid+dif),q*c/2
def piece_of(sheet,uv,T):
    W,H=sheet['size']; m=uv[T].mean(1)*[W,H]; of=np.full(len(T),-1)
    for k,q in enumerate(sheet['pieces']):
        if q.get('skins'): continue
        (ix,iy),(w,h)=q['at'],q['size'][:2]; of[(m[:,0]>=ix)&(m[:,0]<ix+w)&(m[:,1]>=iy)&(m[:,1]<iy+h)]=k
    return of
@njit(cache=True)
def paint(sx,sy,iz,T,uv,img,own,mode,out,zb,ids):
    H,W=img.shape[:2]; h,w=zb.shape
    for t in range(len(T)):
        A,B,C=T[t,0],T[t,1],T[t,2]
        if iz[A]<=0 or iz[B]<=0 or iz[C]<=0: continue
        ar=(sx[B]-sx[A])*(sy[C]-sy[A])-(sx[C]-sx[A])*(sy[B]-sy[A])
        if abs(ar)<1e-9: continue
        x0,x1=max(int(min(sx[A],sx[B],sx[C])),0),min(int(max(sx[A],sx[B],sx[C]))+1,w-1); y0,y1=max(int(min(sy[A],sy[B],sy[C])),0),min(int(max(sy[A],sy[B],sy[C]))+1,h-1)
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px,py=x+.5,y+.5; p=((sx[B]-px)*(sy[C]-py)-(sx[C]-px)*(sy[B]-py))/ar; q=((sx[C]-px)*(sy[A]-py)-(sx[A]-px)*(sy[C]-py))/ar; r=1-p-q
                if p<0 or q<0 or r<0: continue
                k=p*iz[A]+q*iz[B]+r*iz[C]
                if k<=zb[y,x]: continue
                zb[y,x]=k; ids[y,x]=t
                if mode==0:
                    u=(p*iz[A]*uv[t,0,0]+q*iz[B]*uv[t,1,0]+r*iz[C]*uv[t,2,0])/k; v=(p*iz[A]*uv[t,0,1]+q*iz[B]*uv[t,1,1]+r*iz[C]*uv[t,2,1])/k
                    fx=min(max(u*W-.5,0),W-1.001); fy=min(max(v*H-.5,0),H-1.001); i,j=int(fx),int(fy); fx-=i; fy-=j
                    for c in range(3): out[y,x,c]=(img[j,i,c]*(1-fx)+img[j,i+1,c]*fx)*(1-fy)+(img[j+1,i,c]*(1-fx)+img[j+1,i+1,c]*fx)*fy
                else:
                    for c in range(3): out[y,x,c]=own[t,c]
if __name__=='__main__':
    poses=a.poses.split(','); raw=open(path,'rb').read(); meta,blob=s7m.unpack(raw); lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); T=np.asarray(lv['tris'],int); P0=np.asarray(lv['pos'],float)
    sheet=meta['sheet']; img=pages_of(meta,blob,'base')[...,:3].astype(np.float32); uv[:,1]=1-uv[:,1]; size=np.array(sheet['size'],float); of=piece_of(sheet,uv,T)
    lo0,hi0,area=grain(P0,T,uv,size); usual=np.ones(len(T))
    for k in set(of.tolist()):
        on=of==k; o=np.argsort(hi0[on]); cs=np.cumsum(area[on][o]); usual[on]=hi0[on][o][min(np.searchsorted(cs,cs[-1]/2),on.sum()-1)]
    COL=np.array([[90,90,90],[200,80,60],[70,150,220],[90,190,90],[230,190,60],[170,90,200],[90,200,200],[230,130,170]]+[[150,150,90]]*40,float)
    eye,at=[np.array([float(v) for v in s.split(',')]) for s in (a.eye,a.at)]; f=at-eye; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); up=np.cross(r,f); k=a.h/2/np.tan(np.radians(a.fov)/2)
    rows=[]
    for n,Q in zip(poses,posed(path,poses)):
        d=Q-eye; z=d@f; iz=np.where(z>0.05,1/np.maximum(z,0.05),-1); sx,sy=a.h/2+d@r*k*np.maximum(iz,0),a.h/2-d@up*k*np.maximum(iz,0); lo,hi,_=grain(Q,T,uv,size); row=[]
        bad=lo/usual; heat=np.stack([np.interp(bad,[0,.1,.33,.8],[255,255,220,120]),np.interp(bad,[0,.1,.33,.8],[255,220,40,120]),np.interp(bad,[0,.1,.33,.8],[255,200,40,120])],1); coarse=(hi<.45*usual); heat[coarse]=[60,80,230]
        N=np.cross(Q[T[:,1]]-Q[T[:,0]],Q[T[:,2]]-Q[T[:,0]]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); shade=(0.55+0.45*np.abs(N@f))[:,None]
        for m in a.modes.split(','):
            out=np.full((a.h,a.h,3),58,np.float32); zb=np.zeros((a.h,a.h)); ids=np.full((a.h,a.h),-1,np.int32)
            paint(sx,sy,iz,T,uv[T],img,(COL[of+1] if m=='piece' else heat)*shade,0 if m=='pic' else 1,out,zb,ids); row.append(out)
        rows.append(np.concatenate(row,1)); on=ids>=0; print(n,'dots seen',int(on.sum()),'drawn out to a third',round(100*float((bad[ids[on]]<.33).mean()),2),'% | pieces',{(sheet['pieces'][k]['texture'] if k>=0 else '-'):round(100*float((of[ids[on]]==k).mean()),1) for k in set(of[ids[on]].tolist())},'| mm a texel, the worst way, median',round(float(np.median(1000/np.maximum(lo[ids[on]],1e-6))),1),'best',round(float(np.median(1000/np.maximum(hi[ids[on]],1e-6))),1))
    Image.fromarray(np.clip(np.concatenate(rows,0),0,255).astype(np.uint8)).save(a.out)
