import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image
S='../shots/'
f=lambda m:(m[:,1]>1.10)&(m[:,1]<1.92)&(np.abs(m[:,0])<0.30)&(np.abs(m[:,2])<0.42)
p,c=near.of('elder_thing_a1',f,900000)
Image.fromarray(splat.row(*[splat.draw(p,c,v,700,w=500,mid=m,k=0.84,dot=2) for v,m in (('front',(0,1.51)),('back',(0,1.51)),('left',(0,1.51)),('right',(0,1.51)))])).save(S+'e9_neck.png')
