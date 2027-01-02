import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend
S='/tmp/claude-0/s/094454384426/scratchpad'; z=np.load(S+'/work/inv_src.npz'); p=mend.Page(z['P'],z['T'],z['UV'],z['tex'])
at,rgb,way=p.at[p.body],p.rgb[p.body],p.way[p.body]; a=np.degrees(np.arctan2(at[:,0],at[:,2]-.006)); r=np.hypot(at[:,0],at[:,2]-.006)
up=(at[:,1]>.92)&(at[:,1]<.975)&(np.abs(way[:,1])<.45)&((way[:,0]*at[:,0]+way[:,2]*(at[:,2]-.006))>0)
for c in range(-180,180,30):
    s=up&(np.abs((a-c+180)%360-180)<4); 
    h=np.histogram2d(r[s],at[s][:,1],bins=[np.arange(.04,.11,.005),np.arange(.92,.976,.005)])[0].astype(int)
    print(c,'radius x height .92..'); print('\n'.join(f'{.04+.005*i:.3f} '+' '.join(f'{v:4d}' for v in row) for i,row in enumerate(h) if row.sum()>20))
o=mend.lab(rgb); L=o[:,0]; h=(at[:,1]>.872)&(at[:,1]<.93)&(at[:,2]<-.03)
q=p.rgb.copy(); mend.head(p); o2=mend.lab(p.rgb[p.body]); t=o2[:,1]/np.maximum(o2[:,0],.02); bad=h&(t>.085); print('hair still red',bad.sum(),'of',h.sum()); i=np.flatnonzero(bad)[:12]; print(np.c_[at[i],L[i],o[i,1]/np.maximum(L[i],.02),t[i]].round(3)); print(q[p.body][i], p.rgb[p.body][i])
