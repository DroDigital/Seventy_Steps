"""python -I cut.py <whole_plain.glb> <out.glb> <lowest share of the height kept>: a thing's top, to be looked at large."""
import sys, struct, json
import numpy as np
S='$S/wt/finish/tools/props'
sys.path.insert(0,S)
from glb import Glb
src=open('$S/bin/split_row.py').read().replace('sys.exit(main())','')
exec(compile(src,'split_row','exec'))
g=Glb(sys.argv[1]); m=g.meshes()[0]; p=m['pos']
lo=p[:,1].min()+float(sys.argv[3])*np.ptp(p[:,1])
t=m['tris'][(p[m['tris']][:,:,1]>lo).all(1)]
u,b=np.unique(t.reshape(-1),return_inverse=True)
write(sys.argv[2],[dict(name='w',pos=p[u],nrm=m['nrm'][u],uv=m['uv'][u],tris=b.reshape(-1,3))],g.pictures())
# the breadths along it
for s in (.1,.3,.5,.7,.95):
    y=p[:,1].min()+s*np.ptp(p[:,1]); q=p[abs(p[:,1]-y)<.02]
    print(s,np.ptp(q,axis=0).round(4), q.mean(0).round(4))
