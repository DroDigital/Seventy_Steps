"""padsee.py <out.png> <id@eye@at@fov> ...: pairs: as it is | flat filling marked red. Rest pose."""
import sys,os; S='/tmp/claude-0/s/094454384426/scratchpad'; out,*specs=sys.argv[1:]; D=os.environ.get('MD',S+'/worn'); sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear, posesee as V
from PIL import Image
from view import pages_of
rows=[]
for sp in specs:
    name,eye,at,fov=sp.split('@'); meta,blob=s7m.unpack(open(f'{D}/{name}.s7m','rb').read()); lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); uv[:,1]=1-uv[:,1]; T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); img=pages_of(meta,blob,'base')[...,:3].astype(np.float32); share=(lambda z: (z['r']>2)*1.0)(np.load(f'{S}/judge/{name}_drawn.npz')) if os.environ.get('MARK')=='drawn' else np.load(f'{S}/judge/{name}_pad.npz')['share']
    eye,at=[np.array([float(v) for v in s.split(',')]) for s in (eye,at)]; h=int(os.environ.get("H",560)); f=at-eye; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); up=np.cross(r,f); k=h/2/np.tan(np.radians(float(fov))/2); d=P-eye; z=d@f; iz=np.where(z>.05,1/np.maximum(z,.05),-1); sx,sy=h/2+d@r*k*np.maximum(iz,0),h/2-d@up*k*np.maximum(iz,0)
    o=np.zeros((h,h,3),np.float32); ids=np.full((h,h),-1,np.int32); V.paint(sx,sy,iz,T,uv[T],img,np.ones((len(T),3)),0,o,np.zeros((h,h)),ids); g=float(os.environ.get('GAIN',1.5)); o=np.clip(o*g,0,255); m=o.copy(); hit=(ids>=0)&(share[np.maximum(ids,0)]>.25); m[hit]=m[hit]*.4+np.array([255,0,0])*.6; rows.append(np.concatenate([o,m],1))
n=int(os.environ.get('COLS',2)); rows+= [np.zeros_like(rows[0])]*(-len(rows)%n)
Image.fromarray(np.concatenate([np.concatenate(rows[i:i+n],1) for i in range(0,len(rows),n)],0).astype(np.uint8)).save(out)
