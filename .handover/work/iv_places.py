"""iv_places.py <thing ...>: his colours by place (Oklab lightness: 10 %, median, 90 %; tint a,b over L; how far the light strays from that about it), each body by its own surface"""
import sys,io; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend; from PIL import Image; from wear_retouch import lab; from scipy.spatial import cKDTree
S='/tmp/claude-0/s/094454384426/scratchpad'
exec(open(S+'/work/inv_parts.py').read().split('\nfor n,(f,t)')[0])
rng=np.random.default_rng(1)
def pts(t,n=260000):
    if t in('gen','mend'):
        z=np.load(S+'/work/inv_src.npz'); P,T,UV,im=z['P'],z['T'],z['UV'],z['tex']
        if t=='mend': im=np.asarray(Image.open(io.BytesIO(mend.mended('investigator',P,T,UV,im,None))).convert('RGB'))
    else:
        f,tx={'old':('/home/user/before_copy/public/people/investigator.s7m',None),'new':('/home/user/Seventy_Steps/public/people/investigator.s7m','/home/user/Seventy_Steps/public/people/textures')}.get(t,(t+'/investigator.s7m',t+'/textures'))
        m,l,im=load(f,tx); P,T,UV=l['pos'],l['tris'],l['uv'][l['tris']]
    P=P/P[:,1].max(); P=P-(P.min(0)+P.max(0))/2*(1,0,1); c=P[T]; n_=np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]); A=np.linalg.norm(n_,axis=1); k=rng.choice(len(T),n,p=A/A.sum()); r=np.sqrt(rng.random((n,1))); s=rng.random((n,1)); b=np.hstack([1-r,r*(1-s),r*s])
    q=np.einsum('nk,nkd->nd',b,c[k]); uv=np.einsum('nk,nkd->nd',b,UV[k]); h,w=im.shape[:2]; col=im[np.clip(((1-uv[:,1])*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1),:3]
    return q,(n_/np.maximum(A[:,None],1e-12))[k],lab(col.astype(float))
R={'coat back':lambda q,n:(q[:,1]>.66)&(q[:,1]<.82)&(n[:,2]<-.6)&(abs(q[:,0])<.09),'coat front':lambda q,n:(q[:,1]>.66)&(q[:,1]<.80)&(n[:,2]>.5)&(abs(q[:,0])<.10),'sleeves':lambda q,n:(abs(q[:,0])>.16)&(abs(q[:,0])<.28),
 'skirt back':lambda q,n:(q[:,1]>.38)&(q[:,1]<.55)&(n[:,2]<-.6),'skirt front':lambda q,n:(q[:,1]>.38)&(q[:,1]<.55)&(n[:,2]>.6),'collar back':lambda q,n:(q[:,1]>.835)&(q[:,1]<.862)&(n[:,2]<-.4)&(abs(q[:,0])<.06),
 'hat':lambda q,n:(q[:,1]>.952),'trousers':lambda q,n:(q[:,1]>.14)&(q[:,1]<.225),'boots':lambda q,n:(q[:,1]>.02)&(q[:,1]<.12)&(n[:,1]>-.3),'boots back':lambda q,n:(q[:,1]>.02)&(q[:,1]<.12)&(n[:,2]<-.5),
 'cheeks':lambda q,n:(q[:,1]>.866)&(q[:,1]<.905)&(q[:,2]>.02)&(abs(n[:,0])>.3)&(n[:,2]>.0),'nose, brow':lambda q,n:(q[:,1]>.872)&(q[:,1]<.915)&(n[:,2]>.7)&(q[:,2]>.04),'chin':lambda q,n:(q[:,1]>.852)&(q[:,1]<.872)&(q[:,2]>.03)&(n[:,2]>.2)}
for t in sys.argv[1:]:
    q,n,o=pts(t); print('==',t); tree=cKDTree(q)
    for k,f in R.items():
        m=f(q,n); L=o[m,0]; cool=(o[m,1]/np.maximum(L,.05)); 
        if k.startswith(('coat','skirt','sleeve','collar')): g=cool<.03; L,oo=L[g],o[m][g]
        else: oo=o[m]
        i=np.flatnonzero(m); i=rng.choice(i,min(900,len(i)),replace=False); near=tree.query_ball_point(q[i],.02); d=[o[j,0]-o[v,0].mean() for j,v in zip(i,near)]
        print(f'{k:12s} L {np.percentile(L,10):.3f} {np.median(L):.3f} {np.percentile(L,90):.3f}  tint {np.median(oo[:,1]/np.maximum(oo[:,0],.05)):+.3f} {np.median(oo[:,2]/np.maximum(oo[:,0],.05)):+.3f}  strays {np.std(d):.3f}')
