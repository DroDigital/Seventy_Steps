import numpy as np, sys
sys.path.insert(0,'.')
import splat
from PIL import Image
d=np.load('elder_points_a1.npz'); p,c=d['p'],d['c']
# the six leaves apart: by angle about the root in plan and by height
def show(name, m, R, h=520, k=None):
    q=(p[m]-p[m].mean(0))@R.T; a=splat.row(*[splat.draw(q,c[m],v,h) for v in ('front','back','left')]); Image.fromarray(a).save(f'../shots/{name}.png'); print(name, m.sum(), q.min(0), q.max(0))
az=np.degrees(np.arctan2(p[:,0],p[:,2])); r=np.hypot(p[:,0],p[:,2])
w=(r>0.50)&(p[:,1]>0.95)&(p[:,1]<2.2)
H,xe,ye=np.histogram2d(az[w],p[w,1],bins=[np.arange(-180,181,10),np.arange(0.95,2.2,0.1)])
print('az rows, y cols'); 
for i,row in enumerate(H): 
    if row.sum()>200: print(int(xe[i]), ' '.join(f'{int(v/100):4d}' for v in row))
