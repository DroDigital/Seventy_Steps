# which places on the worn High Priest's forearms (behind) are black, and what picture and texel they wear
import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, s7m, wear, wear_sheet
S='/tmp/claude-0/s/094454384426/scratchpad/'
meta,blob=s7m.unpack(open(S+'worn/high_priest_eldritch.s7m','rb').read()); L=wear.level(meta,blob,0,0.0)
sh=wear_sheet.Sheet.read(meta,blob); im=sh.composed(None)[...,:3].astype(float); H,W=im.shape[:2]
P,T,UV=L['pos'],L['tris'],L['uv']; r=np.random.default_rng(1)
print('size',W,H,[ (p['texture'],p['at'],p['size']) for p in meta['sheet']['pieces']], 'patches',len(meta['sheet']['patches']))
t=P[T]; a=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1); n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])/(a[:,None]+1e-12)
mid=t.mean(1); arm=(np.abs(mid[:,0])>0.16)&(mid[:,1]>0.5)&(mid[:,1]<1.6)
idx=np.flatnonzero(arm); who=r.choice(idx,400000,p=a[idx]/a[idx].sum()); b=r.dirichlet((1,1,1),len(who))
p=(t[who]*b[...,None]).sum(1); uv=(UV[T[who]]*b[...,None]).sum(1); x=np.clip((uv[:,0]*W).astype(int),0,W-1); y=np.clip(((1-uv[:,1])*H).astype(int),0,H-1)
lum=im[y,x]@[.2126,.7152,.0722]; dark=(lum<70)&((x>=512)|(y<3352))&(y<2048)
print('dark share',dark.mean())
q=np.round(p[dark]/0.02).astype(int); u,c=np.unique(q,axis=0,return_counts=True)
for i in np.argsort(-c)[:40]:
    k=dark&(np.abs(p-u[i]*0.02)<0.011).all(1); j=np.flatnonzero(k)[:400]
    print((u[i]*0.02).round(2),c[i],'n',n[who[j]].mean(0).round(2),'x',x[j].min(),x[j].max(),'y',y[j].min(),y[j].max(),'col',im[y[j],x[j]].mean(0).round(0),'tris',len(set(who[j])))
