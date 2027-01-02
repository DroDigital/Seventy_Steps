import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import wear_source, numpy as np, zoog_body as zb
from scipy.spatial import cKDTree
b=zb.made(); s,q=zb.shaped(); mid=b.P[b.T].mean(1)
d=cKDTree(s).query(mid)[0]; kept=d<0.004
g=cKDTree(mid[kept]).query(s)[0]; bare=(g>0.006)
print('orig tris',len(mid),'dropped',(~kept).sum(),'skin pts',len(s),'bare',bare.sum())
B=s[bare]; 
for lo,hi in ((0.0,0.05),(0.05,0.08),(0.08,0.11),(0.11,0.14),(0.14,0.17),(0.17,0.2),(0.2,0.5)):
    m=(B[:,1]>=lo)&(B[:,1]<hi)
    if m.any(): print(lo,hi,m.sum(),B[m].min(0).round(3),B[m].max(0).round(3))
# the back's profile on the middle
for y in np.arange(0.04,0.34,0.02):
    m=(np.abs(s[:,1]-y)<0.004)&(np.abs(s[:,0])<0.01); k=(np.abs(mid[:,1]-y)<0.004)&(np.abs(mid[:,0])<0.01)
    print(round(y,2),'skin z',s[m][:,2].min().round(3) if m.any() else None,'orig z',mid[k][:,2].min().round(3) if k.any() else None)
D=mid[~kept]; print('dropped box',D.min(0).round(3),D.max(0).round(3))
