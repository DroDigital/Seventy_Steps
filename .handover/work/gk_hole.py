import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_retouch as r, wear_sheet
from PIL import Image
im=np.asarray(Image.open(wear_sheet.downloaded('gnoph_keh')).convert('RGB'))
p=r.Picture('gnoph_keh', im); q,n=p.at
# the left upper arm in metres: about (0.50, 1.25, -0.1); one high = turned back 7.5 about y, /1.85
def high(m):
    m=np.asarray(m,float)+[0,0,-0.04]; a=np.radians(-7.5); return np.array([m[0]*np.cos(a)+m[2]*np.sin(a), m[1], -m[0]*np.sin(a)+m[2]*np.cos(a)])/1.85
print('shoulder', high((0.40,1.45,-0.03)), 'elbow', high((0.60,1.10,-0.33)))
c=high((0.50,1.27,-0.10)); d=np.linalg.norm(q-c,axis=-1)
on=(d<0.12)&p.laid&(p.L<0.12)
from scipy.ndimage import label
lab,k=label(on); sizes=np.bincount(lab.ravel())[1:]
for i in np.argsort(-sizes)[:8]:
    m=lab==i+1; yy,xx=np.nonzero(m); print(sizes[i], 'px', yy.min(),yy.max(),xx.min(),xx.max(), 'at', np.round(q[m].mean(0),3), 'way', np.round(n[m].mean(0),2), 'light', round(float(p.L[m].mean()),3))
