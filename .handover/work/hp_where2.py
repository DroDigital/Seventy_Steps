import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures','/home/user/Seventy_Steps/tools/creatures/mends']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
import mends.high_priest_eldritch as M
from PIL import Image
d=np.load('/tmp/claude-0/s/094454384426/scratchpad/work/hpw.npz'); p,piece,col,x,y=[d[k] for k in ('p','piece','col','x','y')]
raw=np.asarray(Image.open(wear_sheet.downloaded('high_priest_eldritch')).convert('RGB'))
pic=w.Picture('high_priest_eldritch',raw.copy()); q=pic.at[0]
Q=q.copy()
hue=np.degrees(np.arctan2(pic.ab[...,1],pic.ab[...,0])); st=pic.strength; L=pic.L
silk=w.ramp(74,80,hue)*w.ramp(.040,.055,st); fr=M._fringed(pic,silk)
for name,(a,b,r) in {'scribble-':(-.514,1.245,.05),'scribble+':(.514,1.245,.05),'blue-':(-.51,1.356,.05),'blue+':(.51,1.356,.05),'gash-':(-.43,1.08,.05),'orange':(-.135,1.273,.03),'shade+':(.41,.98,.05)}.items():
    k=(np.hypot(p[:,0]-a,p[:,1]-b)<r)&(p[:,2]>0)
    print(name,k.sum(),'pieces',np.unique(piece[k],return_counts=True))
    for i in (0,4):
        kk=k&(piece==i)
        if i==0 and kk.any():
            tx=(x[kk]-512).astype(int); ty=y[kk].astype(int)
            print('   q',np.percentile(q[ty,tx],[5,50,95],axis=0).round(3).tolist(),'fringe',fr[ty,tx].round(2).tolist()[:12],'L',L[ty,tx].round(2).tolist()[:12],'hue',hue[ty,tx].round(0).tolist()[:12])
