"""laidlow.py <s7m|dir ...>: of what is laid anew, how much has less than 1/1.5, 1/2, 1/3 of the grain it is due, the worst way"""
import sys,os,glob; S='/tmp/claude-0/s/094454384426/scratchpad'; paths=sys.argv[1:]; sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear, posesee as V
fs=[]
for p in paths: fs+=sorted(glob.glob(p+'/*.s7m')) if os.path.isdir(p) else [p]
for p in fs:
    meta,blob=s7m.unpack(open(p,'rb').read())
    if not meta['lods'] or 'sheet' not in meta: continue
    k=[i for i,q in enumerate(meta['sheet']['pieces']) if q['texture'].endswith('_laid')]
    if not k: continue
    lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); uv[:,1]=1-uv[:,1]; T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); size=np.array(meta['sheet']['size'],float); of=V.piece_of(meta['sheet'],uv,T); lo,hi,a=V.grain(P,T,uv,size); m=np.isin(of,k)&(a>0); lo,hi,a=lo[m],hi[m],a[m]; o=np.argsort(hi); per=np.sqrt((lo*hi*a).sum()/a.sum()); A=a.sum()
    print(f"{os.path.basename(p)[:-4]:24s} {per:4.0f}/m; less than 1/1.5 {100*a[lo<per/1.5].sum()/A:5.1f} % in {int((lo<per/1.5).sum()):5d}, 1/2 {100*a[lo<per/2].sum()/A:5.1f} %, 1/3 {100*a[lo<per/3].sum()/A:5.1f} % in {int((lo<per/3).sum()):5d} of {len(a)}; more than 2x {100*a[hi>per*2].sum()/A:5.1f} %",flush=True)
