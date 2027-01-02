import sys
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=[S+'/work']
from slid import *
for name in sys.argv[1:]:
    mod, body = body_of(name)
    for s in body.laid.sources:
        src = getattr(s,'source',s)
        if not hasattr(src,'tri'): continue
        a=0.5*np.linalg.norm(np.cross(src.tri[:,1]-src.tri[:,0],src.tri[:,2]-src.tri[:,0]),axis=1)
        A=np.bincount(src.island,a,src.count); d=body.laid.dots
        w=np.sqrt(A)*d
        o=np.argsort(-A)
        edges=[0,5,10,20,40,80,160,10**9]
        h=[f'{lo}-{hi if hi<10**8 else ""}: {((w>=lo)&(w<hi)).sum()} ({100*A[(w>=lo)&(w<hi)].sum()/A.sum():.1f}%)' for lo,hi in zip(edges,edges[1:])]
        print(name, s.sheet, 'islands', src.count, 'dots/m', round(d), 'by width in dots:', '; '.join(h))
