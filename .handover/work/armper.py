import sys,pickle; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']; S='/tmp/claude-0/s/094454384426/scratchpad'
import numpy as np, s7m, wear, wear_anew as A
k=pickle.load(open(S+'/work/relay/gug_laid.pkl','rb')); tri,_=A.raster(np.concatenate(k['places'][::-1]),k['size']); on=tri>=0; n=int(on.sum()); src=np.zeros(n,int); uv=np.zeros((n,2)); per=np.zeros(n); it=iter(k['kept'])
for i in range(0,n,A.AT_ONCE):
    m,s,u,p=next(it); off=np.flatnonzero(s<0); s,u,p=s.copy(),u.copy(),p.copy()
    if len(off): _,s2,u2,p2=next(it); s[off],u[off],p[off]=s2,u2,p2
    src[i:i+m],uv[i:i+m],per[i:i+m]=s,u,p
print('sources',len(k['pieces']),k['pieces'][:8],'per',k['per'],'texels',n)
# real density of the original under the laid picture, both ways, from uv's own slopes
U=np.full((*on.shape,2),np.nan); U[on]=uv*2048; P=np.full(on.shape,np.nan); P[on]=per*2048; SR=np.full(on.shape,-1); SR[on]=src
dx=np.linalg.norm(U[:-1,1:]-U[:-1,:-1],axis=2); dy=np.linalg.norm(U[1:,:-1]-U[:-1,:-1],axis=2); ok=(dx<8)&(dy<8)&(SR[:-1,:-1]>=0)
a=U[:-1,1:]-U[:-1,:-1]; b=U[1:,:-1]-U[:-1,:-1]; G11,G22,G12=(a**2).sum(2),(b**2).sum(2),(a*b).sum(2); mid,dif=(G11+G22)/2,np.sqrt(((G11-G22)/2)**2+G12**2); lo,hi=np.sqrt(np.maximum(mid-dif,0))*k['per'],np.sqrt(mid+dif)*k['per']
meta,blob=s7m.unpack(open(S+'/trial_gug2/gug.s7m','rb').read()); 
for j in np.unique(src): 
    m=ok&(SR[:-1,:-1]==j)
    if m.sum()>3000: print(j,k['pieces'][j],int(m.sum()),'said per',round(float(np.nanmedian(P[:-1,:-1][m]))),'real texels/m: worst way',np.nanpercentile(lo[m],[10,50,90]).round(),'best way',np.nanpercentile(hi[m],[10,50,90]).round())
