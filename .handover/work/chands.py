import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
p=w.Picture('charles_le_sorcier',np.asarray(wear_sheet.original('charles_le_sorcier'))[...,:3]); q,n=p.at; l=p.laid
pale=l&(p.L>.6)&(q[...,1]<.8); x=q[pale]; print('pale parts',x.min(0).round(3),x.max(0).round(3)); print(np.percentile(x[x[:,0]>0],[1,50,99],0).round(3)); print(np.percentile(x[x[:,0]<0],[1,50,99],0).round(3))
br=l&(p.hue(48,55)>.5)&(p.strength>.05)&(p.L<.55)&(q[...,1]<.8); y=q[br]; print('brown',br.sum(),np.percentile(y,[2,50,98],0).round(3), p.L[br].mean(), p.strength[br].mean())
for s in (1,-1):
    z=y[y[:,0]*s>0]; print(s,len(z),np.percentile(z,[2,25,50,75,98],0).round(3).tolist())
