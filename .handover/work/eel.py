import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
p=w.Picture('mother_hydra_neck',np.asarray(wear_sheet.original('mother_hydra_neck'))[...,:3]); q,n=p.at; l=p.laid; x=q[...,0]
print('box',q[l].min(0).round(2),q[l].max(0).round(2))
for a in np.arange(-3,3,.25):
    s=l&(x>=a)&(x<a+.25)
    if s.sum()>500: print(round(a,2),s.sum(),'L',np.percentile(p.L[s],[5,25,50,75,95]).round(2),'y',np.percentile(q[...,1][s],[2,50,98]).round(2),'ab',p.ab[s].mean(0).round(3))
