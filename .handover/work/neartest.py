import sys,time; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, types, s7m, wear, wear_source as W
S='/tmp/claude-0/s/094454384426/scratchpad'; meta,blob=s7m.unpack(open(S+'/bare/gug.s7m','rb').read()); lv=wear.level(meta,blob,0,0.0); P=np.asarray(lv['pos'],float); T=np.asarray(lv['tris']); r=np.random.default_rng(1)
def cloud(on,n): t=T[on]; i=r.integers(0,len(t),n); s=r.dirichlet(np.ones(3),n); return np.einsum('nk,nkd->nd',s,P[t[i]])
m=P[T].mean(1); head=m[:,1]>4.6; arm=np.abs(m[:,0])>1.6; L=W.Laid.__new__(W.Laid); L.sources=[types.SimpleNamespace(rough=W._Rough(cloud(~head&~arm,20000))),types.SimpleNamespace(rough=W._Rough(cloud(head,20000))),types.SimpleNamespace(rough=W._Rough(cloud(arm,20000)))]
q=cloud(np.ones(len(T),bool),30000)
t=time.time(); ro=L.roughly(q); sl=np.array([2*s.rough.apart for s in L.sources]); old=ro-sl<=ro.min(1,keepdims=True); t1=time.time(); new=L._near(q); t2=time.time(); print('same',bool((old==new).all()),'old',round(t1-t,1),'s new',round(t2-t1,2),'s; asked',new.mean(0))
for name,c in (('head',cloud(head,20000)),('hand',cloud(arm&(m[:,1]<1.6),20000)),('tooth',cloud(head,3000)*.02+[0,5.2,.6])):
    g=W._Rough(c); t=time.time(); a=g(q); t1=time.time(); b=g(q,.5); t2=time.time(); d=g(q,2.0); t3=time.time(); print(name,'exact',round(t1-t,2),'within .5',round(t2-t1,2),'within 2',round(t3-t2,2),'worst',(b/np.maximum(a,1e-9)).max())
