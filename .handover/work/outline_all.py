"""python3 -I outline_all.py [--write] [id ...]: gives the dressed models in worn/ that have none yet their outline (wear_cast.py); says what it comes to. --write: in place."""
import sys,glob,os,time,numpy as np
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures'); import s7m; from wear_cast import outlined
write='--write' in sys.argv; ids=[a for a in sys.argv[1:] if not a.startswith('--')] or sorted(os.path.basename(f)[:-4] for f in glob.glob(S+'/worn/*.s7m'))
def area(P,T):
    a=P[T]; return np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1).sum()/2
sums=np.zeros(4); more=0; t0=time.time()
for n in ids:
    f=f'{S}/worn/{n}.s7m'; stamp=os.stat(f).st_mtime_ns; raw=open(f,'rb').read(); m,b=s7m.unpack(raw)
    if 'cast' in m['lods'][0]: continue
    m0,b0=s7m.unpack(open(f'{S}/bare/{n}.s7m','rb').read())
    m2,b2=outlined(m0,b0,m,b); m2['selfHit']={**m2['selfHit'],'digest':__import__('hashlib').sha256(b2.bytes()).hexdigest()[:16]} if 'selfHit' in m2 else None; data=s7m.pack(m2,b2); m3,b3=s7m.unpack(data)
    for k in range(len(m3['lods'])):
        l,l0=m3['lods'][k],s7m.lod(m3,b3,k); cast=np.frombuffer(bytes(b3),s7m.named(l['verts']),l['cast']['tris']*3,l['cast']['idx']).reshape(-1,3).astype(int)
        a,c=area(l0['pos'],l0['tris']),area(l0['pos'],cast)
        if abs(a/c-1)>2e-3: print(f'{n} level {k}: the skin has {a:.4f} m2, its outline {c:.4f}')
        sums+=[l['verts'],len(np.unique(cast)),l['tris'],len(cast)]
    # nothing else may have changed
    for key in ('pos','nrm','uv','ao','bi','bw','part','idx'):
        wide={'pos':6,'nrm':4,'uv':4,'ao':1,'bi':4,'bw':4,'part':1}
        for k in range(len(m['lods'])):
            l,q=m['lods'][k],m3['lods'][k]; size=l['verts']*wide[key] if key in wide else l['tris']*3*(4 if l['verts']>=65536 else 2)
            assert bytes(b[l[key]:l[key]+size])==bytes(b3[q[key]:q[key]+size]),(n,key,k)
    for c,d in zip(m['clips'],m3['clips']):
        for t,u in zip(c['tracks'],d['tracks']): assert bytes(b[t['times']:t['times']+2*t['keys']])==bytes(b3[u['times']:u['times']+2*u['keys']]),n
    more+=len(data)-len(raw)
    if write and os.stat(f).st_mtime_ns==stamp:
        open(f+'.new','wb').write(data); os.replace(f+'.new',f)
print(f'{len(ids)} looked at in {time.time()-t0:.0f} s; points {sums[0]:.0f} -> {sums[1]:.0f}, triangles {sums[2]:.0f} -> {sums[3]:.0f}; {more/1e6:.1f} MB more')
