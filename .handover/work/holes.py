import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/tmp/claude-0/s/094454384426/scratchpad/work']
import numpy as np
from view import model
f,k=sys.argv[1],int(sys.argv[2]); meta,blob,l=model(f,k); P,T=l['pos'],l['tris']; box=np.array(meta['box']); step=(box[3:]-box[:3]).max()/65535
key=np.round(P/(step*1.01)).astype(np.int64); _,first,of=np.unique(key,axis=0,return_index=True,return_inverse=True); of=of.reshape(-1); F=of[T]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); u,n=np.unique(e,axis=0,return_counts=True)
for a,b in u[n==1]: print(a,b,'%.3f mm long'%(np.linalg.norm(P[first[a]]-P[first[b]])*1e3),np.round(P[first[a]],5),np.round(P[first[b]],5))
