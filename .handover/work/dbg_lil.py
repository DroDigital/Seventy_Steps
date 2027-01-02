import sys; sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures')
import numpy as np, wear_retouch as wr, wear_sheet
from PIL import Image
from scipy.spatial import cKDTree
import mends.lilith as ml
p=wr.Picture('lilith',np.asarray(Image.open(wear_sheet.downloaded('lilith')).convert('RGB')))
q,n=p.at
print('laid',p.laid.mean(), q.shape)
bos=p.ball((0.056,0.707,0.050),(0.066,0.046,0.075),0.35)
on=bos>0.004
place=ml._ribs(p)
to,way=place(q[on],n[on])
print('on',on.sum(),'to',to.min(0).round(4),to.max(0).round(4))
low,high=to.min(0)-0.01,to.max(0)+0.01
near=np.flatnonzero((((q>=low)&(q<=high)).all(-1)&p.laid).ravel())
print('near',len(near))
pts=q.reshape(-1,3)[near]
d,k=cKDTree(pts).query(to,workers=-1)
print('unique sources',len(np.unique(k)),'of',len(k),'far',np.percentile(d,[50,90,99]).round(5))
# how far apart neighbouring source points are
dd,_=cKDTree(pts).query(pts[::50],2); print('spacing',np.percentile(dd[:,1],[10,50,90]).round(6))
u=np.unique(np.round(pts,4),axis=0); print('distinct places to .0001',len(u))
L=p.L.ravel()[near]; print('L there',np.percentile(L,[1,50,99]).round(3))
