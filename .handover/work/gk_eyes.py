import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_retouch as r, wear_sheet
from PIL import Image
im=np.asarray(Image.open(wear_sheet.downloaded('gnoph_keh')).convert('RGB')); p=r.Picture('gnoph_keh', im); q,n=p.at
def look(name, c, w, hue=None):
    on=p.laid&(np.abs(q[...,0]-c[0])<w)&(np.abs(q[...,1]-c[1])<w)&(q[...,2]>0.15)&(n[...,2]>0.0)
    print(name, on.sum(), 'z', np.round(np.percentile(q[on][:,2],[1,25,50,75,99]),4))
    if hue is not None:
        m=on&(p.hue(*hue)>0.5); print('   of that hue', m.sum(), 'at', np.round(q[m].mean(0),4), 'spread', np.round(q[m].std(0),4), 'L', round(float(p.L[m].mean()),3), 'rgb', im[m].mean(0).round())
    dark=on&(p.L<0.2); print('   dark', dark.sum(), 'at', np.round(q[dark].mean(0),4), 'way', np.round(n[dark].mean(0),2))
look('right eye', (-0.018,0.8016), 0.016, (235,40))
look('left eye', (0.089,0.800), 0.016, (235,40))
c=np.array([0.0963,0.900,0.2008]); d=np.abs(q-c)/[0.05,0.065,0.07]; on=p.laid&(d.max(-1)<1)
cream=on&(p.hue(85,30)>0.5)&(p.strength>0.02); print('ear: on', on.sum(), 'cream', cream.sum(), im[cream].mean(0).round(), 'box', np.round(q[cream].min(0),3), np.round(q[cream].max(0),3), 'strength', np.round(np.percentile(p.strength[on],[10,50,90]),3))
grey=on&~cream; print('   fur beside', im[grey].mean(0).round(), 'L', round(float(p.L[grey].mean()),2), 'cream L', round(float(p.L[cream].mean()),2), 'fur strength', np.round(np.median(p.strength[grey]),3))
h=np.array([0.305,0.679,-0.080]); on=p.laid&(np.linalg.norm(q-h,axis=-1)<0.03); print('hole ball', on.sum(), 'dark', (on&(p.L<0.3)).sum())
