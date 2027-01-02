import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; path=sys.argv[1]; bar=float(sys.argv[2]); sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear, posesee as V
from scipy.spatial import cKDTree
from scipy.sparse.csgraph import connected_components
meta,blob=s7m.unpack(open(path,'rb').read()); lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); uv[:,1]=1-uv[:,1]; T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); sheet=meta['sheet']; size=np.array(sheet['size'],float); of=V.piece_of(sheet,uv,T); lo,hi,area=V.grain(P,T,uv,size)
for k in np.unique(of):
    m=np.flatnonzero((of==k)&(lo<bar)); 
    if not len(m): continue
    q=P[T[m]].mean(1); d=cKDTree(q).sparse_distance_matrix(cKDTree(q),.3).tocsr(); n,c=connected_components(d,False); A=np.bincount(c,area[m]); o=np.argsort(A)[::-1][:9]
    print(sheet['pieces'][k]['texture'],'below',bar,':',round(100*A.sum()/area.sum(),2),'% of skin in',n,'places;',[(round(float(A[i])*1e4),'cm2 at',q[c==i].mean(0).round(1).tolist(),'worst/best',round(np.median(lo[m][c==i])),round(np.median(hi[m][c==i]))) for i in o])
