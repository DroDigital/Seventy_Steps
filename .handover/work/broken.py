import sys,glob,os
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m, wear
S='/tmp/claude-0/s/094454384426/scratchpad/'
for f in sys.argv[1:]:
    m,b=s7m.unpack(open(f,'rb').read())
    for k in range(3 if len(sys.argv)<8 else 1):
        L=wear.level(m,b,k,0.0)
        P,N,T,UV=(np.asarray(L[q]) for q in ('pos','nrm','tris','uv'))
        ln=np.linalg.norm(N,axis=1)
        fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); l=np.linalg.norm(fn,axis=1)
        e=UV[T]; d1,d2=e[:,1]-e[:,0],e[:,2]-e[:,0]; ua=np.abs(d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0])/2
        mid=np.linalg.norm(N[T].mean(1),axis=1)
        dots=np.einsum('ij,ij->i',fn/np.maximum(l,1e-20)[:,None],N[T].mean(1))
        bad=(ln[T].min(1)<0.5)
        print(os.path.basename(f),k,T.shape,'N',ln.min().round(3),ln.max().round(3),'short',bad.sum(),'means nothing',(mid<0.3).sum(),'zero uv',((ua<1e-12)&(l>1e-6)).sum(),'turned',(dots<-0.3).sum(), [a['at'] for a in m['anchors'] if 'eye' in a['name'].lower()][:3] if k==0 else '')
        for w,n in ((bad,'short'),(mid<0.3,'nothing'),(dots<-0.3,'turned')):
            for i in np.where(w)[0][:4]: print('    ',n,P[T[i]].mean(0).round(3).tolist(),'area',(l[i]/2).round(6))
