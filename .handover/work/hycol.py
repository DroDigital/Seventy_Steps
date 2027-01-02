import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import wear_source, numpy as np, s7m, wear
import hypnos_body as made
from scipy.spatial import cKDTree
S='/tmp/claude-0/s/094454384426/scratchpad/'
meta,blob=s7m.unpack(open(S+'bare/hypnos.s7m','rb').read()); L=wear.level(meta,blob,0,0.0)
P,T=L['pos'],L['tris']; mid=P[T].mean(1); nn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-12
h=made.head(); H=h.P; y=H[:,1]
print('head piece y',H.min(0).round(3),H.max(0).round(3))
for lo in np.arange(1.52,1.76,0.02):
    k=(y>=lo)&(y<lo+0.02); m=(mid[:,1]>=lo)&(mid[:,1]<lo+0.02)&(np.abs(mid[:,0])<0.2)
    c=H[k].mean(0) if k.any() else np.zeros(3)
    c=np.array([H[k][:,0].min()+H[k][:,0].max(),0,H[k][:,2].min()+H[k][:,2].max()])/2 if k.any() else c
    r=np.hypot(*(H[k]-c)[:,[0,2]].T) if k.any() else np.zeros(1)
    d=(mid[m]-c)[:,[0,2]]; R=np.hypot(*d.T); inw=(nn[m][:,[0,2]]*d).sum(1)<0
    print(round(lo,2),'axis',c.round(3)[[0,2]],'neck r %.3f..%.3f'%(r.min(),r.max()),'| model in-facing',inw.sum(),np.percentile(R[inw],[0,50,100]).round(3) if inw.any() else '','out-facing',(~inw).sum(),np.percentile(R[~inw],[0,10,50,90,100]).round(3) if (~inw).any() else '')
