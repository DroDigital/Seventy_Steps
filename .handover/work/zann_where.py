import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/mends']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
p=w.Picture('zann_man',np.asarray(wear_sheet.original('zann_man'))[...,:3]); q=p.at[0]
hue=np.degrees(np.arctan2(p.ab[...,1],p.ab[...,0])); k=p.laid&(p.L>.5)&(p.strength>.03)&(hue<75)&(hue>-20)
for nm,c in (('up +x',(q[...,0]>.13)&(q[...,1]>.6)),('low -x',(q[...,0]<-.15)&(q[...,1]<.6)),('up -x',(q[...,0]<-.13)&(q[...,1]>.6)),('low +x',(q[...,0]>.15)&(q[...,1]<.6)&(q[...,1]>.34))):
    a=k&c; print(nm,a.sum()); 
    if a.sum(): print(np.percentile(q[a],[2,25,50,75,98],axis=0).round(3).tolist(), np.percentile(hue[a],[5,50,95]).round())
