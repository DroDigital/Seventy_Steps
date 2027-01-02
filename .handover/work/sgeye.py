import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures','/home/user/Seventy_Steps/tools/creatures/mends']
import wear_source, wear_retouch as w, numpy as np, wear_sheet
from scipy import ndimage as nd
from PIL import Image
im=np.asarray(wear_sheet.original('shoggoth'))[...,:3]; p=w.Picture('shoggoth',im); q,n=p.at; print(im.shape)
on=(p.L>0.36)&p.laid&(q[...,2]<-0.1)&(np.abs(q[...,1]-0.5)<0.09); lab,k=nd.label(nd.binary_opening(on,iterations=2)); size=nd.sum(np.ones_like(lab),lab,range(1,k+1)); o=nd.find_objects(lab)
for i in np.argsort(-size)[:14]:
    m=lab==i+1; a,b=o[i]; h,wd=a.stop-a.start,b.stop-b.start
    print(int(size[i]),'box',b.start,a.start,wd,h,'fills %.2f'%(size[i]/(h*wd)),'at',q[m].mean(0).round(3),'faces',n[m].mean(0).round(2),'L %.2f'%p.L[m].mean())
i=np.argsort(-size)[0]; a,b=o[i]; r=50
T=[]
for i in np.argsort(-size)[:6]:
    a,b=o[i]; cy,cx=(a.start+a.stop)//2,(b.start+b.stop)//2; T.append(Image.fromarray(im[max(0,cy-r):cy+r,max(0,cx-r):cx+r]).resize((330,330),0))
O=Image.new('RGB',(1000,665)); [O.paste(t,(k%3*334,k//3*334)) for k,t in enumerate(T)]; O.save('/tmp/claude-0/s/094454384426/scratchpad/shots/sg3.png')
