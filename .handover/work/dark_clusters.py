"""python3 -I dark_clusters.py <piece> <light under which it counts as dark, Oklab> [h of the picture]: the dark places of an original as connected patches: size, middle, box (the body one high)."""
import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_sheet
from wear_retouch import lab, source_of
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
piece, dark = sys.argv[1], float(sys.argv[2])
d=np.load(f'/home/user/Seventy_Steps/tools/creatures/build/{source_of(piece)}/body.npz'); P=d['P'].astype(float); P=P/P[:,1].max(); T=d['T'].astype(int); UV=d['UV'].astype(float); UV=UV if UV.ndim==3 else UV[T]
img=np.asarray(wear_sheet.original(piece)); H,W=img.shape[:2]
m=UV.mean(1); c=lab(img[np.clip(((1-m[:,1])*H).astype(int),0,H-1),np.clip((m[:,0]*W).astype(int),0,W-1)][...,:3])[:,0]
_,inv=np.unique(np.round(P*20000).astype(int),axis=0,return_inverse=True); inv=inv.ravel(); K=inv[T]
on=np.flatnonzero(c<dark); area=0.5*np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)
n=inv.max()+1; k=K[on]; _,of=connected_components(coo_matrix((np.ones(2*len(k)),(np.r_[k[:,0],k[:,1]],np.r_[k[:,1],k[:,2]])),shape=(n,n)),directed=False)
w=of[k[:,0]]; u,i=np.unique(w,return_inverse=True); s=np.bincount(i,area[on]); o=np.argsort(-s)
print(piece,'dark share',round(area[on].sum()/area.sum(),4), 'body',P.min(0).round(2),P.max(0).round(2))
mid=P[T].mean(1)
for j in o[:16]:
    t=on[i==j]; q=mid[t]; print(round(s[j]/area.sum()*100,3),'%','mean L',round(float(np.average(c[t],weights=area[t])),2),'middle',np.average(q,axis=0,weights=area[t]).round(3).tolist(),'box',q.min(0).round(2).tolist(),q.max(0).round(2).tolist())
