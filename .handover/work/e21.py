import sys, numpy as np
R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures','.']
import elder_thing_whole as w
from elder_thing_pieces import PIECES, HIGH
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
P,T=PIECES.mesh('arm',0); P=np.asarray(P)*HIGH; T=np.asarray(T)
e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); d=np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1)
g=coo_matrix((d,(e[:,0],e[:,1])),shape=(len(P),)*2).tocsr()
root=int(np.argmin(np.linalg.norm(P-w.ARM_ROOT,axis=1)))
far=dijkstra(g,directed=False,indices=root); far[~np.isfinite(far)]=0
left=np.ones(len(P),bool); tips=[]
while len(tips)<8:
    i=int(np.argmax(np.where(left,far,-1)));
    if far[i]<0.15: break
    near=np.linalg.norm(P-P[i],axis=1)<0.075
    ring=np.linalg.norm(P-P[i],axis=1); back=P[(ring>0.05)&(ring<0.075)].mean(0)
    way=P[i]-back; tips.append(i); print(np.round(P[i],3),'far',round(float(far[i]),3),'way',np.round(way/np.linalg.norm(way),2),'along',np.round(w._arm_out(P[i:i+1]/HIGH)[1],3))
    # (everything whose way from the root passes near this tip goes)
    own=dijkstra(g,directed=False,indices=i); left&=own>0.13
