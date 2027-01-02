import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import wear_source, wear_sheet, wear_retouch as w, numpy as np
from PIL import Image
rgb=np.asarray(Image.open('/home/user/Seventy_Steps/tools/creatures/build/man_of_leng/original.jpg').convert('RGB')).astype(np.float32)[::2,::2]
p=w.Picture('man_of_leng',rgb)
if 'm' in sys.argv[1:]: w.MENDED['man_of_leng'](p)
q,n=p.at; L,ab=p.L,p.ab; on=np.linalg.norm(n,axis=-1)>.5
print('x y z',np.round(np.percentile(q[on],(0,100),axis=0),3).tolist())
def say(name,k):
    k=k&on; print(f'{name:10} n {k.sum():6d} L',np.round(np.percentile(L[k],(10,50,90)),2),'ab',np.round(np.median(ab[k],0),3),'chroma',np.round(np.percentile(np.hypot(*ab[k].T),(10,50,90)),3),'hue',int(np.degrees(np.arctan2(*np.median(ab[k],0)[::-1]))))
x,y,z=q[...,0],q[...,1],q[...,2]; f=n[...,2]>.2
say('brow',(abs(x)<.03)&(y>.905)&(y<.93)&f); say('nose',(abs(x)<.012)&(y>.875)&(y<.90)&f); say('cheek L',(x>.012)&(x<.04)&(y>.865)&(y<.89)&f); say('cheek R',(x<-.012)&(x>-.04)&(y>.865)&(y<.89)&f)
say('chin',(abs(x)<.015)&(y>.835)&(y<.852)&f); say('neck',(abs(x)<.03)&(y>.80)&(y<.828)&f); say('ears',(abs(x)>.042)&(y>.87)&(y<.92)&(abs(z)<.04))
say('turban',(y>.95)); say('arms',(abs(x)>.13)&(y>.5)&(y<.75)); say('arms f',(abs(x)>.13)&(y>.5)&(y<.75)&f); say('shins',(y<.2)&(y>.06))
