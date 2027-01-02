import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear_source, wear_sheet, wear_retouch as w, wear
from PIL import Image
m,b=s7m.unpack(open('/tmp/claude-0/s/094454384426/scratchpad/worn/high_priest_eldritch.s7m','rb').read())
img=wear_sheet.Sheet.read(m,b).composed(None); L=wear.level(m,b,0,0.0); P,T,U=L['pos'],L['tris'],L['uv']; c=P[T].mean(1); H,W=img.shape[:2]
raw=np.asarray(Image.open(wear_sheet.downloaded('high_priest_eldritch')).convert('RGB')); mend=np.asarray(wear_sheet.original('high_priest_eldritch'))[...,:3]
pic=w.Picture('high_priest_eldritch',raw.copy())
bary=np.array([[a/12,bb/12,1-a/12-bb/12] for a in range(13) for bb in range(13-a)])
for i in np.flatnonzero((np.abs(c[:,0])<.9)&(c[:,2]>0)&(c[:,1]>.7)&(c[:,1]<1.9)):
    u=U[T[i]]; xy=np.stack([u[:,0]*W,(1-u[:,1])*H],1)
    if not(512<=xy[:,0].mean()<2560 and xy[:,1].mean()<2048): continue
    q=(bary@xy).astype(int); col=img[q[:,1],q[:,0],:3].astype(int); k=col[:,0]-col[:,2]>60
    if k.any():
        x,y=q[k][0]-[512,0]; print(i,c[i].round(3).tolist(),k.sum(),xy.round(0).tolist(),'at',(x,y),'raw',raw[y,x].tolist(),'mend',mend[y,x].tolist(),'laid',bool(pic.laid[y,x]),'q',pic.at[0][y,x].round(3).tolist(),'strength',round(float(pic.strength[y,x]),3))
