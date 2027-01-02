"""collapsed.py <s7m|dir ...>: triangles of the nearest level whose place on the picture is (nearly) a line or a dot: one colour, or streaks"""
import sys,os,glob; S='/tmp/claude-0/s/094454384426/scratchpad'; paths=sys.argv[1:]; say=int(os.environ.get('SAY',0)); sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear, posesee as V
fs=[]
for p in paths: fs+=sorted(glob.glob(p+'/*.s7m')) if os.path.isdir(p) else [p]
for p in fs:
    meta,blob=s7m.unpack(open(p,'rb').read())
    if not meta['lods'] or 'sheet' not in meta: continue
    lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); uv[:,1]=1-uv[:,1]; T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); size=np.array(meta['sheet']['size'],float); of=V.piece_of(meta['sheet'],uv,T); lo,hi,a=V.grain(P,T,uv,size)
    e=np.linalg.norm(P[T]-P[np.roll(T,1,1)],axis=2).max(1); mid=np.median(lo[a>0]); bad=(lo<.12*mid)&(a>(0.004*meta['height'])**2); H=meta['height']
    print(f"{os.path.basename(p)[:-4]:24s} {bad.sum():4d} of {len(T)}, {100*a[bad].sum()/a.sum():.2f} % of its skin; largest {1e4*a[bad].max() if bad.any() else 0:.0f} cm2",flush=True)
    for t in np.argsort(-a*bad)[:say]: q=meta['sheet']['pieces'][of[t]]; print('   ',t,q['texture'],P[T[t]].mean(0).round(2).tolist(),'cm2',round(1e4*a[t],1),'lo',round(lo[t],1),'hi',round(hi[t]),'on piece',(uv[T[t]]*size-np.array(q['at'])).round(1).tolist())
