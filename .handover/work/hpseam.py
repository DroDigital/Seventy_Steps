# the black line on the bare arms seen from behind: draw the body's own places that are dark and face back, with the piece each wears
import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, s7m, wear, wear_sheet
S='/tmp/claude-0/s/094454384426/scratchpad/'
meta,blob=s7m.unpack(open(S+'worn/high_priest_eldritch.s7m','rb').read()); L=wear.level(meta,blob,0,0.0)
im=wear_sheet.Sheet.read(meta,blob).composed(None)[...,:3].astype(float); H,W=im.shape[:2]
P,T,UV=L['pos'],L['tris'],L['uv']; t=P[T]; c=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); a=np.linalg.norm(c,axis=1); n=c/(a[:,None]+1e-12)
mid=t.mean(1); ax=np.abs(mid[:,0])
print('height',P[:,1].max(), 'x',P[:,0].min(),P[:,0].max())
r=np.random.default_rng(1)
arm=(ax>0.45)&(mid[:,1]>0.5)&(mid[:,1]<1.6)&(n[:,2]<0.1)
idx=np.flatnonzero(arm); who=r.choice(idx,900000,p=a[idx]/a[idx].sum()); b=r.dirichlet((1,1,1),len(who))
p=(t[who]*b[...,None]).sum(1); uv=(UV[T[who]]*b[...,None]).sum(1); x=np.clip((uv[:,0]*W).astype(int),0,W-1); y=np.clip(((1-uv[:,1])*H).astype(int),0,H-1)
lum=im[y,x]@[.2126,.7152,.0722]
for lim in (25,45):
    d=lum<lim; print('under',lim,d.sum())
    q=np.round(p[d]/0.03).astype(int); u,k=np.unique(q,axis=0,return_counts=True)
    for i in np.argsort(-k)[:12]:
        w=np.flatnonzero(d&(np.abs(p-u[i]*0.03)<0.016).all(1)); print('  ',(u[i]*0.03).round(2),k[i],'tris',sorted(set(who[w]))[:6],'x',x[w].min(),x[w].max(),'y',y[w].min(),y[w].max(),im[y[w],x[w]].mean(0).round(0), 'areas mm2',(a[sorted(set(who[w]))]*5e5).round(1)[:6])
print('--- flesh only')
fl=(y<2048)&(x>=512)|((x<512)&(y<3352))
back=(n[who][:,2]<0.0)&(p[:,1]>0.75)&(p[:,1]<1.25)
d=(lum<60)&fl&back; print(d.sum())
q=np.round(p[d]/0.02).astype(int); u,k=np.unique(q,axis=0,return_counts=True)
for i in np.argsort(-k)[:16]:
    w=np.flatnonzero(d&(np.abs(p-u[i]*0.02)<0.011).all(1)); print('  ',(u[i]*0.02).round(2),k[i],'tris',sorted(set(who[w].tolist()))[:6],'x',x[w].min(),x[w].max(),'y',y[w].min(),y[w].max(),im[y[w],x[w]].mean(0).round(0), 'areas mm2',(a[sorted(set(who[w].tolist()))]*5e5).round(1)[:6])
