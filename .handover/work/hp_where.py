import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures','/home/user/Seventy_Steps/tools/creatures/mends']
import numpy as np, wear_source, wear_sheet, wear, s7m
m,b=s7m.unpack(open('/tmp/claude-0/s/094454384426/scratchpad/worn/high_priest_eldritch.s7m','rb').read())
L=wear.level(m,b,0,0.0); P=np.asarray(L['pos'],float); uv=np.asarray(L['uv'],float); T=np.asarray(L['tris']).reshape(-1,3)
sh=m['sheet']; W_,H_=sh['size']; print('sheet',sh['size'],[(p['texture'],p['at'],p['size']) for p in sh['pieces']])
img=wear_sheet.Sheet.read(m,b).composed(m['skins'][0] if isinstance(m['skins'],list) else list(m['skins'])[0])
img=np.asarray(img)[...,:3].astype(float); print(img.shape)
c=uv[T].mean(1); p=P[T].mean(1)
x=c[:,0]*W_; y=(1-c[:,1])*H_
piece=np.full(len(T),-1)
for i,q in enumerate(sh['pieces']):
    k=(x>=q['at'][0])&(x<q['at'][0]+q['size'][0])&(y>=q['at'][1])&(y<q['at'][1]+q['size'][1]); piece[k]=i
col=img[np.clip(y.astype(int),0,H_-1),np.clip(x.astype(int),0,W_-1)]
H=P[:,1].max()-P[:,1].min(); print('box',P.min(0),P.max(0))
spots={'scribble L':((0.27,0.0),)}
# by place: front of each shoulder
for name,(x0,x1,y0,y1) in {'shoulder +':(.28,.50,1.15,1.55),'shoulder -':(-.50,-.28,1.15,1.55),'armpit -':(-.50,-.28,.85,1.2),'breast -':(-.2,-.02,.95,1.35)}.items():
    k=(p[:,0]>x0)&(p[:,0]<x1)&(p[:,1]>y0)&(p[:,1]<y1)&(p[:,2]>0)
    print(name,k.sum(),{sh['pieces'][i]['texture'] if i>=0 else 'patch':int((piece[k]==i).sum()) for i in np.unique(piece[k])}, 'dark',(col[k].mean(1)<110).sum())
np.savez('/tmp/claude-0/s/094454384426/scratchpad/work/hpw.npz',p=p,piece=piece,col=col,x=x,y=y)
