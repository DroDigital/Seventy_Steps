import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from source import BUILD, Source
from mend import Page
from wear_retouch import lab
b=Source(BUILD/'investigator.glb'); p=Page(b.P,b.T,b.UV,b.tex)
def unroll(rgb,p,lo,hi,out,k=1400,wide=0.16):
    at=p.at; m=p.on&(at[...,1]>lo)&(at[...,1]<hi)&(np.abs(at[...,0])<wide)
    q=at[m]; cx,cz=0.0,np.median(q[:,2]); r=np.hypot(q[:,0]-cx,q[:,2]-cz); a=np.arctan2(q[:,0]-cx,q[:,2]-cz)
    out_facing=(p.way[m][:,0]*np.sin(a)+p.way[m][:,2]*np.cos(a))>0.2
    q,a,r,c=q[out_facing],a[out_facing],r[out_facing],rgb[m][out_facing]
    # the outermost at each place
    W=int(2*np.pi*0.11*k); H=int((hi-lo)*k); g=np.stack(np.meshgrid((np.arange(W)+.5)/W*2*np.pi-np.pi,hi-(np.arange(H)+.5)/k),-1).reshape(-1,2)
    t=cKDTree(np.column_stack([a*0.11,q[:,1]])); d,i=t.query(np.column_stack([g[:,0]*0.11,g[:,1]]),k=8,workers=-1)
    j=i[np.arange(len(i)),np.argmax(np.where(d<0.0025,r[i],0),1)]
    return c[j].reshape(H,W,3)
a=unroll(p.rgb,p,0.575,0.665,None)
Image.fromarray(np.clip(a*2.2,0,255).astype(np.uint8)).resize((a.shape[1]*2,a.shape[0]*4),Image.NEAREST).save('/tmp/claude-0/s/094454384426/scratchpad/shots/belt_un.png'); print(a.shape)
