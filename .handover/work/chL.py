import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
p=w.Picture('charles_le_sorcier',np.asarray(wear_sheet.original('charles_le_sorcier'))[...,:3]); q,n=p.at; l=p.laid
zones={'face':l&(q[...,1]>.845)&(q[...,1]<.93)&(q[...,2]>.03)&(p.L>.5),'hands':l&(np.abs(q[...,0])>.33)&(q[...,1]<.64),'sleeve':l&(np.abs(q[...,0])>.15)&(np.abs(q[...,0])<.30)&(q[...,1]>.62),'skirt':l&(q[...,1]<.5)&(q[...,1]>.15),'beard':l&(np.abs(q[...,0])<.05)&(q[...,1]>.6)&(q[...,1]<.8)&(q[...,2]>.05)}
for k,z in zones.items(): print(k,z.sum(),np.percentile(p.L[z],[5,25,50,75,95,99]).round(3),p.ab[z].mean(0).round(3), 'rgb',(np.median(p.rgb()[z],0)).round(2))
