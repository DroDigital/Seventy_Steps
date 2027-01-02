import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
from PIL import Image
from scipy import ndimage as nd
p=w.Picture('shub_niggurath_rope',np.asarray(Image.open(wear_sheet.downloaded('shub_niggurath_rope')).convert('RGB')))
l=p.laid; lab,n=nd.label(l); print('islands',n); ix=np.arange(1,n+1)
size=nd.sum(l,lab,ix); L=nd.mean(p.L,lab,ix); sd=nd.standard_deviation(p.L,lab,ix); a=nd.mean(p.ab[...,0],lab,ix); b=nd.mean(p.ab[...,1],lab,ix)
q=p.at[0]; y=nd.mean(q[...,1],lab,ix)
for i in np.argsort(-size)[:70]: print(i+1,int(size[i]),'L',L[i].round(2),'sd',sd[i].round(3),'a',(a[i]*100).round(2),'b',(b[i]*100).round(2),'y',y[i].round(2))
