import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_retouch as r, wear_sheet
from scipy.ndimage import label, gaussian_filter, binary_dilation
from PIL import Image
im=np.asarray(Image.open(wear_sheet.downloaded('gnoph_keh')).convert('RGB'))
p=r.Picture('gnoph_keh', im); q,n=p.at; print(im.shape, 'one high box', q[p.laid].min(0), q[p.laid].max(0))
# round black holes with a light rim
dark=(p.L<0.22)&p.laid; lab,k=label(dark); 
from scipy.ndimage import find_objects
out=[]
for i,s in enumerate(find_objects(lab),1):
    m=lab[s]==i; a=m.sum()
    if not 250<a<20000: continue
    h,w=m.shape; big=tuple(slice(max(0,c.start-8),c.stop+8) for c in s); mm=lab[big]==i; rim=binary_dilation(mm,iterations=6)&~binary_dilation(mm,iterations=3)&p.laid[big]
    if rim.sum()<50: continue
    fill=a/(h*w); light=p.L[big][rim].mean()
    if light>0.42 and fill>0.55 and 0.55<h/w<1.8: out.append((a,s[0].start,s[1].start,h,w,round(float(fill),2),round(float(light),2),np.round(q[s][m].mean(0),3),np.round(n[s][m].mean(0),2)))
for o in sorted(out,key=lambda o:-o[0])[:16]: print(*o)
