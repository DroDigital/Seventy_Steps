"""the gown's light round her, by bearing and height, before and after its mend"""
import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import wear_source, wear_sheet, wear_retouch as w, numpy as np
from PIL import Image
rgb=np.asarray(Image.open('/home/user/Seventy_Steps/tools/creatures/build/great_ones/original.jpg').convert('RGB')).astype(np.float32)[::2,::2]
p=w.Picture('great_ones',rgb); q,n=p.at; on=np.linalg.norm(n,axis=-1)>.5
def table(t):
    print(t); r=np.degrees(np.arctan2(q[...,0],q[...,2]))
    for y in (.65,.5,.35,.2,.05):
        row=[]
        for a in range(-180,180,45):
            k=on&(abs(q[...,1]-y)<.06)&(abs((r-a+180)%360-180)<22.5); row.append(f'{np.median(p.L[k]):.2f}' if k.sum()>50 else ' -- ')
        print(y,row)
table('before (bearing -180..135; + her left)'); w.MENDED['great_ones'](p); table('after')
