"""restand.py <out dir> <asset> …: the small stand-in page of dressed bodies reckoned anew (wear.py stand_in) and put where the old one lies in the file; all else stays byte for byte. Written only if the model was not changed meanwhile."""
import sys, os, hashlib
sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures'); sys.path.insert(1,'/tmp/claude-0/s/094454384426/scratchpad/work')
import numpy as np, s7m, wear_source, wear, wear_cast
from view import pages_of
S='/tmp/claude-0/s/094454384426/scratchpad/'
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
for a in sys.argv[2:]:
    f=S+f'worn/{a}.s7m'; st=os.stat(f).st_mtime_ns; m,b=s7m.unpack(open(f,'rb').read()); b=bytearray(b)
    levels=[(wear.level(m,bytes(b),k,0.0),None) for k in range(len(m['lods']))]
    on=wear.skin_of(levels,m['sheet']['size']); said=[]
    for p in m['pages']:
        if p['name'] in ('coat','veils'): continue
        whole=np.asarray(pages_of(m,bytes(b),p['name'])).astype(np.float32)
        assert whole.shape[:2]==on.shape,(whole.shape,on.shape)
        pal,tex=wear.stand_in(whole,on); pal,tex=s7m.unspelt(pal,tex)
        n=p['colours']
        if len(pal)>n:  # (its lit marks cut finer than they were: the nearest of the entries there is room for)
            d=((pal[n:,None].astype(int)-pal[None,:n].astype(int))**2).sum(2).argmin(1); tex=np.where(tex>=n,d[np.clip(tex.astype(int)-n,0,None)],tex).astype(np.uint8); pal=pal[:n]
        pal=np.concatenate([pal,np.repeat(pal[-1:],n-len(pal),0)])
        b[p['palette']:p['palette']+4*n]=pal.tobytes(); b[p['texels']:p['texels']+p['size']**2]=np.asarray(tex,np.uint8).tobytes(); said.append(f'{p["name"]} {n}')
    if 'selfHit' in m: m['selfHit']={**m['selfHit'],'digest':hashlib.sha256(bytes(b)).hexdigest()[:16]}
    o=s7m.Blob(); o.parts=[bytes(b)]; o.size=len(b); data=s7m.pack(m,o)
    if os.stat(f).st_mtime_ns!=st: print(a,'changed meanwhile: left'); continue
    t=f'{out}/{a}.s7m'; open(t+'.new','wb').write(data); os.replace(t+'.new',t); print(a,'; '.join(said),flush=True)
