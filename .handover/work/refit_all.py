"""python3 -I refit_all.py [--write] [id ...]: every dressed model of worn/ with a normal for each point that had none (s7m.faced) and its shadow's outline found anew (wear_cast.outline); nothing else of it changes."""
import sys,glob,os,time,hashlib,numpy as np
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures'); import s7m, wear_cast, wear
write='--write' in sys.argv; ids=[a for a in sys.argv[1:] if not a.startswith('--')] or sorted(os.path.basename(f)[:-4] for f in glob.glob(S+'/worn/*.s7m'))
WIDE={'pos':6,'nrm':4,'uv':4,'ao':1,'bi':4,'bw':4,'part':1}
t0=time.time(); changed=[]
for n in ids:
    f=f'{S}/worn/{n}.s7m'; stamp=os.stat(f).st_mtime_ns; raw=open(f,'rb').read(); m,b=s7m.unpack(raw); b=bytearray(b)
    blind=0
    for k,l in enumerate(m['lods']):
        q=np.frombuffer(bytes(b[l['nrm']:l['nrm']+4*l['verts']]),np.int8).reshape(-1,4)
        L=s7m.lod(m,b,k); new=s7m.faced(q[:,:3]/127.0,L['pos'],L['tris']); bad=np.linalg.norm(q[:,:3]/127.0,axis=1)<0.5
        if bad.any():
            blind+=int(bad.sum()); w=q.copy(); w[bad,:3]=np.clip(np.round(new[bad]*127),-127,127); b[l['nrm']:l['nrm']+4*l['verts']]=w.tobytes()
    m0,b0=s7m.unpack(open(f'{S}/bare/{n}.s7m','rb').read())
    casts=[wear_cast.outline(m0,b0,m,b,k) for k in range(len(m['lods']))]
    was=[np.frombuffer(bytes(b),s7m.named(l['verts']),l['cast']['tris']*3,l['cast']['idx']).reshape(-1,3) for l in m['lods']]
    other=sum(int((c.shape!=w.shape) or (c!=w).any(1).sum()) for c,w in zip(casts,was))
    pts=[(len(np.unique(w)),len(np.unique(c))) for c,w in zip(casts,was)]
    if not blind and not other: continue
    changed.append(n); print(n.ljust(26),'blind corners',str(blind).rjust(4),'| shadow triangles other',other,'points',pts,flush=True)
    if not write: continue
    if all(c.shape==w.shape for c,w in zip(casts,was)):
        for c,l in zip(casts,m['lods']):
            d=c.astype(s7m.named(l['verts'])).tobytes(); b[l['cast']['idx']:l['cast']['idx']+len(d)]=d
        m2,data=m,None; blob=bytes(b)
    else:
        by=min(l[key] for l in m['lods'] for key in WIDE); bare={**wear_cast._moved(m,-by)}; bare['lods']=[{k:v for k,v in l.items() if k!='cast'} for l in bare['lods']]
        m2,o=wear_cast.outlined(m0,b0,bare,bytes(b[by:])); blob=o.bytes()
    if 'selfHit' in m2: m2={**m2,'selfHit':{**m2['selfHit'],'digest':hashlib.sha256(blob).hexdigest()[:16]}}
    o=s7m.Blob(); o.parts=[blob]; o.size=len(blob); data=s7m.pack(m2,o)
    assert os.stat(f).st_mtime_ns==stamp,n
    open(f+'.new','wb').write(data); os.utime(f+'.new',ns=(stamp+10**9,stamp+10**9)); os.replace(f+'.new',f)  # (a second later: the saver takes it, and the photographs of it still count)
print(len(changed),'of',len(ids),f'in {time.time()-t0:.0f} s')
