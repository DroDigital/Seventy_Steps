import sys; sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures')
import numpy as np, s7m
def L(n,l=0):
    m,b=s7m.unpack(open(f'/home/user/Seventy_Steps/public/wonders/{n}.s7m','rb').read()); d=s7m.lod(m,b,l); return d['pos']
for n in 'hypnos_head lamp_bearer lamp_sleeper flame_kerb stair_titan great_hand gate_oaks adrift_bed adrift_fourposter temple_front sleep_censer fire_bearer dreamer_king dreamer_lady dreamer_clerk fire_rift slumber_sphinx slumber_priest_nasht'.split():
    p=L(n); print(n, 'min',np.round(p.min(0),2),'max',np.round(p.max(0),2))
p=L('lamp_bearer'); h=p[:,1]
for y in np.arange(.5,1.15,.06):
    k=(h>y)&(h<y+.06); print('bearer',round(y,2),np.round(p[k].min(0),2),np.round(p[k].max(0),2))
p=L('fire_bearer'); h=p[:,1]
for y in np.arange(2.3,2.75,.07):
    k=(h>y)&(h<y+.07); print('fire',round(y,2),np.round(p[k].min(0),2),np.round(p[k].max(0),2))
p=L('flame_kerb'); r=np.hypot(p[:,0],p[:,2])
for y in np.arange(0,1.9,.2):
    k=(p[:,1]>y)&(p[:,1]<y+.2); print('kerb',round(y,2),np.round(r[k].min(),2) if k.any() else None,np.round(r[k].max(),2) if k.any() else None)
p=L('temple_front')
for y in np.arange(0,9,1.):
    k=(p[:,1]>y)&(p[:,1]<y+1)&(abs(p[:,0])<2.0); q=p[k]; print('front',y,'z at centre', np.round([q[abs(q[:,0])<.6][:,2].min(initial=9), q[abs(q[:,0])<.6][:,2].max(initial=-9)],2))
p=L('gate_oaks')
for y in np.arange(0,12,1.):
    k=(p[:,1]>y)&(p[:,1]<y+1); x=p[k,0]; l=x[x<0]; r=x[x>0]; print('oaks',y,'gap',round(l.max(),2),round(r.min(),2),'z',np.round([p[k,2].min(),p[k,2].max()],2))
p=L('sleep_censer'); 
for y in np.arange(0,1.5,.15):
    k=(p[:,1]>y)&(p[:,1]<y+.15); print('censer',round(y,2),np.round(p[k].min(0),2),np.round(p[k].max(0),2))
