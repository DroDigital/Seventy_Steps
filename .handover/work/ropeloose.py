import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
from PIL import Image
p=w.Picture('shub_niggurath_rope',np.asarray(Image.open(wear_sheet.downloaded('shub_niggurath_rope')).convert('RGB')))
q,n=p.at; l=p.laid; y=q[...,1][l]; print('y',y.min(),y.max(),'x',q[...,0][l].min(),q[...,0][l].max())
for a in np.arange(y.min(),y.max(),.05):
    s=l&(q[...,1]>=a)&(q[...,1]<a+.05); x=q[...,[0,2]][s]; c=np.median(x,0); r=np.linalg.norm(x-c,axis=1); print(round(a,2),s.sum(),'axis',c.round(3),'r',np.percentile(r,[25,50,75,90,97,100]).round(3), 'L far',p.L[s][r>np.percentile(r,60)*1.35].mean().round(2),'L near',p.L[s][r<np.percentile(r,60)].mean().round(2))
