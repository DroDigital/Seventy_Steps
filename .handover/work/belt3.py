import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, io
from PIL import Image
from source import BUILD, Source
from mend import Page, mended
from wear_retouch import lab
b=Source(BUILD/'investigator.glb'); p=Page(b.P,b.T,b.UV,b.tex); now=np.asarray(Image.open(io.BytesIO(mended('investigator',b.P,b.T,b.UV,b.tex,b.picture))).convert('RGB')).astype(np.float32)
y=p.at[...,1]
for n,m in (('belt back',p.on&(y>0.613)&(y<0.628)&(np.abs(p.at[...,0])<0.08)&(p.way[...,2]<-0.5)),('belt front right',p.on&(y>0.612)&(y<0.626)&(p.at[...,0]<-0.02)&(p.at[...,0]>-0.09)&(p.way[...,2]>0.5)),('boot back',p.on&(y<0.10)&(p.way[...,2]<-0.5)),('boot front',p.on&(y<0.10)&(p.way[...,2]>0.5)),('coat back',p.on&(y>0.66)&(y<0.75)&(p.way[...,2]<-0.5))):
    for t,c in (('was',p.rgb),('now',now)):
        q=np.percentile(c[m],[10,50,90],axis=0); print(n,t,np.round(q).astype(int).tolist(),'lab',np.round(np.median(lab(c[m]),axis=0),3))
