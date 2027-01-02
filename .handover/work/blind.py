"""blind.py <s7m files>: corners whose normal is nothing (drawn white or black: a light reckoned from nothing), and how large the triangles are that touch them"""
import sys,glob,os
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m, wear
tot=0
for f in sys.argv[1:]:
    m,b=s7m.unpack(open(f,'rb').read())
    row=[]
    for k in range(len(m['lods'])):
        L=wear.level(m,b,k,0.0)
        P,N,T=(np.asarray(L[q]) for q in ('pos','nrm','tris'))
        ln=np.linalg.norm(N,axis=1); bad=ln<0.5; t=bad[T].any(1)
        a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)/2
        row.append((int(bad.sum()),int(t.sum()),float(np.sqrt(a[t].max())*100) if t.any() else 0))
    tot+=sum(r[0] for r in row)
    if any(r[0] for r in row): print(os.path.basename(f).ljust(30),'  '.join(f'{r[0]:4d} corners {r[1]:4d} tris, largest {r[2]:5.1f} cm' for r in row))
print('corners in all',tot)
