import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures','/home/user/Seventy_Steps/tools/creatures/mends']
import wear_source, wear_retouch as w, numpy as np
from PIL import Image
import glob
f='/home/user/Seventy_Steps/tools/creatures/build/textures/tsathoggua.jpg'
import wear_sheet
im=wear_sheet.original('tsathoggua') if hasattr(wear_sheet,'original') else None
im=np.asarray(im)[...,:3]
p=w.Picture('tsathoggua',im)
q,n=p.at
b=(p.L>0.62)&(q[...,1]>0.6)&(q[...,2]>0.1)
from scipy.cluster.vq import kmeans2
Q=q[b]; print(len(Q), im.shape)
H,e=np.histogramdd(Q[:,:2],bins=[np.arange(-0.4,0.41,0.02),np.arange(0.6,1.0,0.02)])
for i,j in np.argwhere(H>60): print(round(e[0][i],2),round(e[1][j],2),int(H[i,j]),[round(float(v),3) for v in Q[(np.abs(Q[:,0]-e[0][i]-.01)<.01)&(np.abs(Q[:,1]-e[1][j]-.01)<.01)].mean(0)])
