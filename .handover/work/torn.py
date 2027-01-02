"""python3 -I torn.py <file.s7m>…: triangles whose texture runs much farther than they do (a corner on another stretch), and how much of the skin they are"""
import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m
for path in sys.argv[1:]:
    meta,blob=s7m.unpack(open(path,'rb').read()); 
    if 'sheet' not in meta: continue
    b=bytes(blob); W,H=meta['sheet']['size']; box=np.array(meta['box']); line=path.split('/')[-1][:-4].ljust(24)
    for l in meta['lods']:
        q=np.frombuffer(b,'<i2',l['verts']*3,l['pos']).reshape(-1,3); P=box[:3]+(q+32768.0)/65535*(box[3:]-box[:3])
        uv=np.frombuffer(b,'<u2',l['verts']*2,l['uv']).reshape(-1,2)/65535.0*[W,H]; T=np.frombuffer(b,s7m.named(l['verts']),l['tris']*3,l['idx']).reshape(-1,3).astype(int)
        p,u=P[T],uv[T]; m=np.linalg.norm(p-p[:,[1,2,0]],axis=2); t=np.linalg.norm(u-u[:,[1,2,0]],axis=2)
        a=0.5*np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1); f=u[:,1]-u[:,0]; g=u[:,2]-u[:,0]; au=0.5*np.abs(f[:,0]*g[:,1]-f[:,1]*g[:,0])
        ok=a>1e-9; per=np.sqrt(np.median(au[ok]/a[ok])); far=(t-3.0*per*m).max(1)>max(16,0.0)
        wide=2*a/np.maximum(m.max(1),1e-9)
        big=far&(wide>0.004*max(meta['height']/1.8,1))
        line+=f' | {far.sum():5d}/{len(T)} {100*a[far].sum()/a.sum():6.3f}% wide {big.sum():4d}'
    print(line)
