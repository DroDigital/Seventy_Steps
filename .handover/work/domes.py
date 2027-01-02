import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, azathoth_rig as r
def unit(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
def deg(l): return round(float(np.degrees(np.arctan2(l[0],l[2])))%360), round(float(np.degrees(np.arcsin(l[1]))))
c=[]
for k,(at,R,n,on) in enumerate(r.DOMES):
    M=r.standing(n); out=unit([n[0],0,n[2]])
    row=[k]
    for a in (0.0,0.5,1.0,2.0):
        w=unit(np.array([0,1,0])+a*out); row.append(deg(w@np.linalg.inv(M)))
    row.append(('face out',deg(out@np.linalg.inv(M)))); print(row)
print('world directions (x,y,z) of a light at az,el in each dome\'s frame')
for el in (50,62,72):
    for az in range(0,360,30):
        l=np.array([np.sin(np.radians(az))*np.cos(np.radians(el)),np.sin(np.radians(el)),np.cos(np.radians(az))*np.cos(np.radians(el))])
        print(el,az,[tuple(round(float(x),2) for x in l@r.standing(d[2])) for d in r.DOMES])
