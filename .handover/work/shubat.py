import runpy
g=runpy.run_path('/tmp/claude-0/s/094454384426/scratchpad/work/shubblade.py'); import numpy as np
P,T,c,l,cen,bt,names,L,U,t=(g[k] for k in ('P','T','c','l','cen','bt','names','L','U','t'))
print('body',P.min(0).round(1),P.max(0).round(1))
for x,y in ((-10.9,6.5),(10.1,6.7)):
    z=np.flatnonzero((np.abs(P[T][...,0]-x).min(1)<.5)&(np.abs(P[T][...,1]-y).min(1)<.4)); print('near',x,y)
    for i in z: print(' ',i,P[T[i]].round(2).tolist(),'L',l[i].round(2),names[bt[i]],'nrm',L['nrm'][T[i]][0].tolist(),'part',L['part'][T[i][0]],'comp',(c==c[i]).sum())
