import numpy as np, sys
sys.path.insert(0,'.')
import splat
from PIL import Image
d=np.load('elder_points_a1.npz'); p,c=d['p'],d['c']
print(p.shape, p.min(0), p.max(0))
star=(p[:,1]>1.60)&(np.abs(p[:,0])<0.42)
q,k=p[star],c[star]
print('star z', np.percentile(q[:,2],[1,10,50,90,99]))
a=splat.row(*[splat.draw(q,k,v,640,w=640,mid=m,k=0.86,dot=1) for v,m in (('front',(0,1.98)),('back',(0,1.98)),('left',(-0.2,1.98)))])
Image.fromarray(a).save('../shots/e1_star.png')
# wings: x>0.3
for side,s in (('L',1),('R',-1)):
    w=(p[:,0]*s>0.36)&(p[:,1]>0.95)&(p[:,1]<2.2)
    print(side,w.sum(), p[w].min(0), p[w].max(0))
w=(np.abs(p[:,0])>0.30)&(p[:,1]>0.95)&(p[:,1]<2.2)
q,k=p[w],c[w]
b=splat.row(*[splat.draw(q,k,v,560,w=1100 if v in('front','back') else 700,mid=(0,1.55) if v!='top' else (0,0),k=1.3 if v!='top' else 1.3,dot=1) for v in ('front','back')])
Image.fromarray(b).save('../shots/e1_wings.png')
t=splat.draw(q,k,'top',700,w=1200,mid=(0,0),k=1.45,dot=1); Image.fromarray(t).save('../shots/e1_wtop.png')
