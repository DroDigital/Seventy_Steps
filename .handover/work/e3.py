import numpy as np, sys
sys.path.insert(0,'.')
import splat
from PIL import Image
S='../shots/'
d=np.load('elder_points.npz'); p,c=d['p'],d['c']
az=np.degrees(np.arctan2(p[:,0],p[:,2])); r=np.hypot(p[:,0],p[:,2])
# a2 back, and its feet from above front/back, and the tongue
b=(np.abs(np.abs(az)-180)<62)&(p[:,1]<1.75)&(r<0.62)
Image.fromarray(splat.row(splat.draw(p[b],c[b],'back',760,w=520,mid=(0,0.9),k=1.65,dot=2), splat.draw(p[b],c[b],'left',760,w=520,mid=(0.2,0.9),k=1.65,dot=2))).save(S+'e3_back.png')
f=(p[:,1]<0.34)
Image.fromarray(splat.draw(p[f],c[f],'top',900,w=900,mid=(0,0),k=1.95,dot=2)).save(S+'e3_feet.png')
g=(p[:,1]<0.40)&(np.abs(p[:,0])<0.30)
Image.fromarray(splat.draw(p[g],c[g],'left',300,w=1100,mid=(0,0.2),k=0.5,dot=2)).save(S+'e3_feet_side.png')
h=(p[:,1]>1.70)&(np.abs(p[:,0])<0.36)
Image.fromarray(splat.row(splat.draw(p[h],c[h],'front',620,w=640,mid=(0,2.02),k=0.75,dot=2),splat.draw(p[h],c[h],'left',620,w=460,mid=(-0.1,2.02),k=0.75,dot=2))).save(S+'e3_face.png')
d=np.load('elder_points_a1.npz'); p,c=d['p'],d['c']
r=np.hypot(p[:,0],p[:,2])
a=(p[:,1]>0.95)&(p[:,1]<1.75)&(p[:,2]>0.02)&(np.abs(p[:,0])<0.62)
Image.fromarray(splat.row(splat.draw(p[a],c[a],'front',760,w=1000,mid=(0,1.35),k=0.9,dot=2),splat.draw(p[a],c[a],'left',760,w=700,mid=(-0.4,1.35),k=0.9,dot=2))).save(S+'e3_arms.png')
Image.fromarray(splat.row(splat.draw(p[a],c[a],'top',760,w=1000,mid=(0,-0.35),k=0.9,dot=2))).save(S+'e3_arms_top.png')
