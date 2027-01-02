import runpy, sys
g=runpy.run_path('/tmp/claude-0/s/094454384426/scratchpad/work/shubblade.py'); import numpy as np
P,T,s,names,l,cen,bt=(g[k] for k in ('P','T','s','names','l','cen','bt'))
# the axis of a rope: its bones' middles in order, smoothed
ids=np.zeros(len(T),bool)
for r in range(4):
    bones=[i for i,n in enumerate(names) if n.startswith(f'rope{r}_')]; mid=np.array([np.median(P[T[(bt==i)&s]].reshape(-1,3),0) for i in bones if ((bt==i)&s).any()])
    z=np.flatnonzero(s&np.isin(bt,bones)); far=P[T[z]]
    def dist(p):
        d=np.full(p.shape[:-1],9e9); w=np.zeros(p.shape[:-1])
        for k in range(len(mid)-1):
            a,b=mid[k],mid[k+1]; t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1); e=np.linalg.norm(p-(a+t[...,None]*(b-a)),axis=-1); w=np.where(e<d,k+t,w); d=np.minimum(d,e)
        return d,w
    d,w=dist(far); top=d.max(1); at=w.mean(1); base=np.array([np.median(d[np.abs(at-x)<.6]) for x in at]); k=top>2.1*base
    print('rope',r,len(z),'spikes',k.sum(),[(int(z[i]),round(float(at[i]),1),cen[z[i]].round(1).tolist(),round(float(l[z[i]]),2),round(float(top[i]),2),round(float(base[i]),2)) for i in np.flatnonzero(k)][:14]); ids[z[k]]=True
np.save('/tmp/claude-0/s/094454384426/scratchpad/work/shubspikes.npy',np.flatnonzero(ids))
