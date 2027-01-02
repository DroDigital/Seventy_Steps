import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
d=np.load('/tmp/claude-0/s/094454384426/scratchpad/work/hpw.npz'); p,piece,col,x,y=[d[k] for k in ('p','piece','col','x','y')]
m=np.asarray(wear_sheet.original('high_priest_eldritch'))[...,:3]
q=w.Picture('high_priest_eldritch',m.copy()).at[0]; lay=w.Picture('high_priest_eldritch',m.copy()).laid
from collections import Counter
for name,(a,b,r) in {'scribble-':(-.525,1.23,.06),'white-':(-.467,1.115,.05),'orange':(-.14,1.268,.035),'scribble+':(.525,1.23,.06)}.items():
    k=(np.hypot(p[:,0]-a,p[:,1]-b)<r)&(p[:,2]>0)
    print(name,k.sum(),Counter(piece[k].tolist()))
    for i in np.flatnonzero(k)[:60]:
        if piece[i]==0:
            tx,ty=int(x[i]-512),int(y[i]); print('  ',p[i].round(2).tolist(),'sheet',np.round(col[i]).astype(int).tolist(),'mend',m[ty,tx].tolist(),'q',q[ty,tx].round(3).tolist(),bool(lay[ty,tx]))
        else: print('  ',p[i].round(2).tolist(),'piece',piece[i],np.round(col[i]).astype(int).tolist())
