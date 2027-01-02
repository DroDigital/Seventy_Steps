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
r=np.hypot(mid[:,0],mid[:,2])
# arms: in front, off the body
for z0 in (0.28,0.32,0.36):
    print('arms beyond z',z0)
    for k in comps((mid[:,2]>z0)&(mid[:,1]>1.0)&(mid[:,1]<1.62)&(np.abs(mid[:,0])<0.62)): 
        q=mid[k]; print('  ',len(k),q.min(0).round(3),q.max(0).round(3))
# body section about the arms' height
for y in (1.2,1.3,1.35,1.4,1.45,1.5,1.6,1.7,1.8,1.86):
    on=(np.abs(mid[:,1]-y)<0.01)&(np.abs(mid[:,0])<0.03)
    print('y',y,'z at the middle', np.percentile(mid[on][:,2],[0,3,50,97,100]).round(3), ' x half', np.percentile(np.abs(mid[(np.abs(mid[:,1]-y)<0.01)&(np.abs(mid[:,2]+0.05)<0.06)][:,0]),[50,90]).round(3))
f=lambda m:(m[:,1]>1.02)&(m[:,1]<1.62)&(m[:,2]>0.10)&(m[:,0]<0.0)&(m[:,0]>-0.62)
p,c=near.of('elder_thing_a1',f,600000)
save('e7_armR.png',splat.draw(p,c,'front',700,w=760,mid=(-0.3,1.32),k=0.62,dot=2),splat.draw(p,c,'top',700,w=760,mid=(-0.3,-0.42),k=0.62,dot=2))
f=lambda m:(m[:,1]>1.02)&(m[:,1]<1.62)&(m[:,2]>0.10)&(m[:,0]>0.0)&(m[:,0]<0.62)
p,c=near.of('elder_thing_a1',f,600000)
save('e7_armL.png',splat.draw(p,c,'front',700,w=760,mid=(0.3,1.32),k=0.62,dot=2),splat.draw(p,c,'top',700,w=760,mid=(0.3,-0.42),k=0.62,dot=2))
