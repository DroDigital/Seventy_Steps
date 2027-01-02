import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image
S='../shots/'
def save(name,*ims): Image.fromarray(splat.row(*ims)).save(S+name)
a2='elder_thing'
f=lambda m:(m[:,1]>1.74)&(m[:,1]<2.02)&(np.abs(m[:,0])<0.12)&(m[:,2]>0.0)
p,c=near.of(a2,f,500000); m=(0,1.88)
print('spout',p.min(0),p.max(0))
save('e4_spout.png',splat.draw(p,c,'front',700,w=600,mid=m,k=0.32,dot=2),splat.draw(p,c,'left',700,w=600,mid=(-0.10,1.88),k=0.32,dot=2),splat.draw(p,c,'three',700,w=600,mid=None,k=0.36,dot=2))
f=lambda m:(m[:,1]<0.42)&(m[:,2]<-0.10)&(np.abs(m[:,0])<0.26)
p,c=near.of(a2,f,700000)
save('e4_leg.png',splat.draw(p,c,'top',760,w=520,mid=None,k=0.95,dot=2),splat.draw(p,c,'left',500,w=900,mid=None,k=0.60,dot=2))
