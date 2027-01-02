import runpy
g=runpy.run_path('/tmp/claude-0/s/094454384426/scratchpad/work/shubblade.py'); import numpy as np
P,T,c,l,cen,bt,names,L=(g[k] for k in ('P','T','c','l','cen','bt','names','L'))
for q in np.unique(c):
    z=c==q
    if z.sum()<=60 and l[z].mean()>.75: r=P[T[z]].reshape(-1,3); print('white',q,z.sum(),'size',(r.max(0)-r.min(0)).round(2),'mid',r.mean(0).round(2),'L',l[z].mean().round(2),names[np.bincount(bt[z]).argmax()],'part',np.unique(L['part'][T[z]]))
