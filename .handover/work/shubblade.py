import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear_source, wear_sheet, wear, wear_retouch as w
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
S='/tmp/claude-0/s/094454384426/scratchpad/'
m,b=s7m.unpack(open(S+'worn/shub_niggurath.s7m','rb').read()); img=wear_sheet.Sheet.read(m,b).composed(None); H,W=img.shape[:2]
names=[q['name'] for q in m['bones']]; own=np.array([n.startswith(('rope','root')) for n in names])
L=wear.level(m,b,0,0.0); P,T,U=L['pos'],L['tris'],L['uv']; wt=(own[L['bi']]*L['bw']).sum(1)/L['bw'].sum(1)
k=np.unique(np.round(P/0.004).astype(int),axis=0,return_inverse=True)[1].ravel(); t=k[T]; n=k.max()+1
g=coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(n,n)); c=connected_components(g,False)[1][t[:,0]]
u=U[T].mean(1); col=img[((1-u[:,1])*H).astype(int).clip(0,H-1),(u[:,0]*W).astype(int).clip(0,W-1),:3].astype(float); l=w.lab(col)[...,0]
s=wt[T].min(1)>.5
print('rope triangles',s.sum(),'components',len(np.unique(c[s])))
for q in np.unique(c[s]):
    z=(c==q)&s; r=P[T[z]].reshape(-1,3); bn=names[int(np.bincount(L['bi'][T[z]].ravel(),weights=L['bw'][T[z]].ravel()).argmax())]
    if z.sum()<400: print(q,z.sum(),'size',(r.max(0)-r.min(0)).round(2),'mid',r.mean(0).round(2),'L',l[z].mean().round(2),bn)
print('--- spikes')
sel=np.unique(T[s]); d=L['bi'][np.arange(len(P)),L['bw'].argmax(1)]
cen=P[T].mean(1); out=np.zeros(len(T),bool); bt=np.array([np.bincount(L['bi'][t].ravel(),weights=L['bw'][t].ravel(),minlength=len(names)).argmax() for t in T])
for q in np.unique(bt[s]):
    z=np.flatnonzero((bt==q)&s); p=P[T[z]].reshape(-1,3); a=np.median(p,0); r=np.linalg.norm(p-a,axis=1); rr=np.linalg.norm(cen[z]-a,axis=1); far=rr>np.percentile(rr,50)*1.9
    for i in z[far]: out[i]=True
    if far.any(): print(names[q],len(z),'far',far.sum(),'L',l[z[far]].mean().round(2),'median L',np.median(l[z]).round(2),'at',cen[z[far]].mean(0).round(2), 'tri', z[far][:6].tolist())
np.save(S+'work/shubspikes.npy',np.flatnonzero(out))
