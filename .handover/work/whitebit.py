import sys,os; S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
path,tex,pose=sys.argv[1:4]; os.environ['TEX']=tex
sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']
import numpy as np,s7m,wear
from view import pages_of
from posesee import posed
meta,blob=s7m.unpack(open(path,'rb').read()); lv=wear.level(meta,blob,0,0.0); T=np.asarray(lv['tris'],int); uv=lv['uv'].astype(float)
img=pages_of(meta,blob,'base')[...,:3]; H,W=img.shape[:2]; c=uv[T].mean(1); col=img[np.clip(((1-c[:,1])*H).astype(int),0,H-1),np.clip((c[:,0]*W).astype(int),0,W-1)].astype(float)
Q=posed(path,[pose])[0]; P=np.asarray(lv['pos'],float); m=Q[T].mean(1); r=P[T].mean(1)
e=lambda P: np.linalg.norm(P[T]-P[np.roll(T,1,1)],axis=2).max(1)
out=(e(Q)/np.maximum(e(P),1e-4)); pick=np.argsort(-np.where(col.min(1)>150,e(Q),0))[:12]
for t in pick: print(t,'colour',col[t].round(),'rest',r[t].round(2),'posed',m[t].round(2),'long',e(P)[t].round(3),e(Q)[t].round(3),'bones',[(meta['bones'][int(b)]['name'],int(w)) for b,w in zip(lv['bi'][T[t,0]],lv['bw'][T[t,0]]) if w], 'uv',c[t].round(3))
