import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image
S='../shots/'
def save(name,*ims): Image.fromarray(splat.row(*ims)).save(S+name)
P,T,UV,tex=near.body('elder_thing_a1')
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
mid=P[T].mean(1)
_,at=np.unique(np.round(P,5),axis=0,return_inverse=True); at=at.ravel(); t=at[T]; n=at.max()+1
def comps(on,least=2000):
    tt=t[on]
    g=coo_matrix((np.ones(len(tt)*2,np.int8),(np.concatenate([tt[:,0],tt[:,1]]),np.concatenate([tt[:,1],tt[:,2]]))),shape=(n,n))
    lab=connected_components(g,directed=False)[1][tt[:,0]]
    u,c=np.unique(lab,return_counts=True); o=np.argsort(-c)
    w=np.flatnonzero(on)
    return [w[lab==u[k]] for k in o if c[k]>=least]
ims=[]
for side in (1,-1):
  for x0 in (0.44,):
    for k in comps((mid[:,0]*side>x0)&(mid[:,1]>0.9)&(mid[:,1]<2.2),8000):
        q=mid[k].astype(float); a=np.linalg.norm(np.cross(P[T[k,1]]-P[T[k,0]],P[T[k,2]]-P[T[k,0]]),axis=1)
        o=(q*a[:,None]).sum(0)/a.sum(); w=q-o; C=(w*a[:,None]).T@w/a.sum(); e,V=np.linalg.eigh(C)
        far=q[np.argmax(np.linalg.norm(q-[0.28*side,1.42,0],axis=1))]
        st=q[np.abs(q[:,0]*side-x0)<0.012]
        thick=np.percentile(np.abs(w@V[:,0]),[50,90,99])
        print(side,len(k),'mid',o.round(3),'spread',np.sqrt(e).round(3),'normal',V[:,0].round(2),'long',V[:,2].round(2),'tip',far.round(3),'stem',st.mean(0).round(3),np.ptp(st,0).round(3),'off plane',thick.round(3))
        ok=np.zeros(len(T),bool); ok[k]=True
        # draw flat on
        r=np.random.default_rng(1).choice(len(k),200000,p=a/a.sum()); 
        u=near.np.random.default_rng(2).random((200000,2)); u=np.where(u.sum(1,keepdims=True)>1,1-u,u); tt=T[k[r]]
        p=P[tt[:,0]]*(1-u.sum(1,keepdims=True))+P[tt[:,1]]*u[:,:1]+P[tt[:,2]]*u[:,1:]
        cv=UV.reshape(-1,3,2)[k[r]]; uv=cv[:,0]*(1-u.sum(1,keepdims=True))+cv[:,1]*u[:,:1]+cv[:,2]*u[:,1:]
        h,wd=tex.shape[:2]; c=tex[np.clip(((1-uv[:,1])*h).astype(int),0,h-1),np.clip((uv[:,0]*wd).astype(int),0,wd-1),:3]
        L=V[:,2]*np.sign((far-o)@V[:,2]); Nn=V[:,0]; M=np.cross(Nn,L); R=np.stack([L,M,Nn],1)
        g=(p-o)@R
        ims.append(np.concatenate([splat.draw(g,c,'front',300,w=480,mid=(0,0),k=0.62,dot=2),splat.draw(g,c,'back',300,w=480,mid=(0,0),k=0.62,dot=2)],0))
rows=[splat.row(*ims[i:i+4]) for i in range(0,len(ims),4)]
wmax=max(r.shape[1] for r in rows); Image.fromarray(np.concatenate([np.pad(r,((0,6),(0,wmax-r.shape[1]),(0,0))) for r in rows],0)).save(S+'e8_leaves.png')
# the top arm of the star: its middle by height, by its outline
for y in np.arange(1.95,2.381,0.04):
    on=(np.abs(mid[:,1]-y)<0.006)&(np.abs(mid[:,0]-0.0)<0.16)
    q=mid[on]
    print(f'{y:.2f} x {q[:,0].min():+.3f} {q[:,0].max():+.3f}  z {q[:,2].min():+.3f} {q[:,2].max():+.3f}')
