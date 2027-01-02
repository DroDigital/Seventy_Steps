"""python3 -I restgrain.py <dir> [asset ...]: at rest, per piece of each body: its share of the skin, how large a texel is the best and the worst way in pixels of the game at the nearest (median), and how much of the skin
has texels of over 1.5 and 3 pixels the worst way and twice as fine the other (a streak), or over 1.5 both ways (coarse)."""
import sys, os, json, glob
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear
d=sys.argv[1]; names=sys.argv[2:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(d+'/*.s7m')); rows=[]
for a in names:
    meta,blob=s7m.unpack(open(f'{d}/{a}.s7m','rb').read())
    if not meta.get('sheet'): continue
    lv=wear.level(meta,blob,0,0.0); P=np.asarray(lv['pos'],float); T=np.asarray(lv['tris'],int); uv=np.asarray(lv["uv"],float).copy(); uv[:,1]=1-uv[:,1]; W,H=meta['sheet']['size']; h=meta['height']

    pix=max(0.0072, 0.0036*max(2.0, 1.0*h*0.9))   # a pixel at 2 m, or from as far as the body is tall
    e=np.stack([P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]],2); f=np.stack([uv[T[:,1]]-uv[T[:,0]],uv[T[:,2]]-uv[T[:,0]]],2)*np.array([W,H])[None,:,None]
    det=f[:,0,0]*f[:,1,1]-f[:,0,1]*f[:,1,0]; ok=np.abs(det)>1e-6; inv=np.zeros_like(f); inv[:,0,0]=f[:,1,1]; inv[:,1,1]=f[:,0,0]; inv[:,0,1]=-f[:,0,1]; inv[:,1,0]=-f[:,1,0]; inv/=np.where(ok,det,1)[:,None,None]
    J=e@inv; G=np.einsum('tki,tkj->tij',J,J); tr=G[:,0,0]+G[:,1,1]; dt=np.sqrt(np.maximum((G[:,0,0]-G[:,1,1])**2/4+G[:,0,1]**2,0)); hi=np.sqrt(tr/2+dt)/pix; lo=np.sqrt(np.maximum(tr/2-dt,0))/pix; hi[~ok]=99; lo[~ok]=99
    A=np.linalg.norm(np.cross(e[:,:,0],e[:,:,1]),axis=1); A/=A.sum(); m=uv[T].mean(1)*[W,H]; of=np.full(len(T),-1)
    for k,p in enumerate(meta['sheet']['pieces']):
        x,y=p['at']; w,hh=p['size']; of[(m[:,0]>=x)&(m[:,0]<x+w)&(m[:,1]>=y)&(m[:,1]<y+hh)]=k
    streak=(hi>1.5)&(hi>2*lo); bad=(hi>3)&(hi>2*lo); coarse=(lo>1.5)
    rows.append((100*A[streak].sum(),a,h,100*A[bad].sum(),100*A[coarse].sum(),[(p['texture'],round(100*A[of==k].sum(),1),round(float(np.median(lo[of==k])),2) if (of==k).any() else 0,round(float(np.median(hi[of==k])),2) if (of==k).any() else 0,round(100*A[(of==k)&streak].sum(),1),round(100*A[(of==k)&coarse].sum(),1)) for k,p in enumerate(meta['sheet']['pieces'])]))
for r in sorted(rows,reverse=True): print('%-24s %5.1f m streak %5.1f bad %5.1f coarse %5.1f | '%(r[1],r[2],r[0],r[3],r[4])+'; '.join('%s %.0f%% %.2f/%.2f s%.1f c%.1f'%p for p in sorted(r[5],key=lambda p:-(p[4]+p[5]))[:4]))
