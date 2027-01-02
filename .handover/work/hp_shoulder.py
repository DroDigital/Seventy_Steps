import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures','/home/user/Seventy_Steps/tools/creatures/mends']
import numpy as np, wear_source, wear_sheet, wear_retouch as w, s7m
import high_priest_eldritch_wear as W, high_priest_eldritch_body as hill
# where on the original the worn shoulder patch is
m,b=s7m.unpack(open('/tmp/claude-0/s/094454384426/scratchpad/worn/high_priest_eldritch.s7m','rb').read())
L=s7m.lod(m,b,0); P=np.asarray(L['pos'],float); 
lo=P.min(0); print('box',lo,P.max(0))
k=(abs(P[:,0]-0.235)<0.03)&(abs(P[:,1]-0.60)<0.03)&(P[:,2]>0)
k2=(abs(P[:,0]-0.2)<0.03)&(abs(P[:,1]-0.5)<0.03)&(P[:,2]>0)
for kk in (k,k2):
    q=P[kk]; print(kk.sum(), q.mean(0)); r=W._raw(q); print('raw',np.percentile(r,[10,50,90],axis=0).round(3))
body=hill.hide(); print(hill.WORK, body.P.min(0),body.P.max(0))
