import sys, os
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S+'/work/numba')
sys.path[:0]=[R, R+'/creatures', S+'/work']
import numpy as np, bpy  # noqa
import deep_one_eldritch_shape as shape
b=shape.made()[0]; was=shape.made()[4][0]
P,T,UV=b.P,b.T,b.UV
print('points',len(P),'tris',len(T),'box',P.min(0).round(3),P.max(0).round(3))
a=P[T]; ar=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)/2
uv=UV.reshape(-1,3,2)*2048; e1=uv[:,1]-uv[:,0]; e2=uv[:,2]-uv[:,0]; ta=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0])/2
dens=np.sqrt(ta/np.maximum(ar,1e-12)); print('texels/m median by area', np.round(np.median(np.repeat(dens, np.maximum(1,(ar/ar.mean()).astype(int)))),0))
# largest singular stretch: metres per texel along the worst way
J=np.linalg.pinv(np.stack([e1,e2],1)+0.0) # texel->bary
M=np.einsum('nij,njk->nik',J,np.stack([a[:,1]-a[:,0],a[:,2]-a[:,0]],1)); s=np.linalg.svd(M,compute_uv=False); worst=s[:,0]*1000  # mm a texel
mid=a.mean(1); w=was[T].mean(1)
n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-12
trunk=(np.abs(w[:,0])<0.32)&(w[:,1]>0.95)&(w[:,1]<1.60)
bad=trunk&(worst>9)
print('median worst mm/texel on the trunk',np.median(worst[trunk]).round(2),'bad share by area',(ar[bad].sum()/ar[trunk].sum()).round(3))
for name,sd in (('left',1),('right',-1)):
    m=bad&(np.sign(mid[:,0])==sd)
    print(name,'area cm2',(ar[m].sum()*1e4).round(0),'now box',np.percentile(mid[m],[2,50,98],axis=0).round(3).tolist(),'was',np.percentile(w[m],[2,50,98],axis=0).round(3).tolist())
np.savez(S+'/work/de_where.npz',P=P,T=T,UV=UV,was=was,worst=worst,mid=mid,n=n,ar=ar,trunk=trunk)
