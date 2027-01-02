"""Close pictures of the drawn body: e22.py <out> (from e20.npz)"""
import sys, numpy as np
sys.path.insert(0,'.')
import splat
from PIL import Image
d=np.load('e20.npz'); P,C,N=d['P'],d['C'],d['N']
def rot(P,a): c,s=np.cos(a),np.sin(a); return np.stack([P[:,0]*c-P[:,2]*s,P[:,1],P[:,0]*s+P[:,2]*c],1)
def shot(a,mid,k,h=620,w=620):
    Q=rot(P,a); M=rot(N,a); on=(np.abs(Q[:,0]-mid[0])<k*0.55*w/h)&(np.abs(Q[:,1]-mid[1])<k*0.55)
    dot=3 if k<0.9 else 2
    return splat.draw(Q[on],C[on],'front',h,w=w,mid=mid,k=k,dot=dot)
a=np.radians(36)
r1=splat.row(shot(0,(0,2.12),0.75),shot(a,(0,2.12),0.75),shot(np.radians(18),(0.15,0.55),0.70))
r2=splat.row(shot(0,(0.2,0.12),0.55),shot(np.radians(-60),(0.75,1.35),0.85),shot(np.radians(-54),(0.7,1.55),1.0))
Image.fromarray(np.concatenate([r1,r2])).save(sys.argv[1])
