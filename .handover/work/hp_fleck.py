import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear, wear_source, wear_sheet
m,b=s7m.unpack(open('/tmp/claude-0/s/094454384426/scratchpad/worn/high_priest_eldritch.s7m','rb').read())
sh=wear_sheet.Sheet.read(m,b); img=sh.composed(None)
L=wear.level(m,b,0,0.0); P,T,U=L['pos'],L['tris'],L['uv']
c=P[T].mean(1); k=np.flatnonzero((c[:,0]>-.5)&(c[:,0]<.02)&(c[:,1]>1.0)&(c[:,1]<1.5)&(c[:,2]>.0))
H,W=img.shape[:2]
for i in k:
    u=U[T[i]]; xy=np.stack([u[:,0]*W,(1-u[:,1])*H],1)
    lo,hi=np.floor(xy.min(0)).astype(int),np.ceil(xy.max(0)).astype(int)
    w=[(g['texture'],g['at']) for g in m['sheet']['pieces'] if g['at'][0]<=xy[:,0].mean()<g['at'][0]+(g['size'][0] if isinstance(g['size'],list) else g['size']) and g['at'][1]<=xy[:,1].mean()<g['at'][1]+(g['size'][1] if isinstance(g['size'],list) else g['size'])]
    bary=np.array([[a/8,bb/8,1-a/8-bb/8] for a in range(9) for bb in range(9-a)]); q=(bary@xy).astype(int); col=img[q[:,1].clip(0,H-1),q[:,0].clip(0,W-1),:3]
    print(i,c[i].round(3).tolist(),'n',P[T[i]].round(3).tolist() if (col[:,0].astype(int)-col[:,2]>60).any() else '',w[:1],xy.round(1).tolist() if (col[:,0].astype(int)-col[:,2]>60).any() else '',col.mean(0).round(0).tolist())
