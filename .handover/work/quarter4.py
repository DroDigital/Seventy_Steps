"""Shub-Niggurath's ropes and mouths once the mass is turned right: the rope's own middle line and the mouths' frames worked out anew for each turn. quarter4.py <rope|mouth> <turn>"""
import os, sys
kind,k=sys.argv[1],int(sys.argv[2]); sys.argv=['x','none']
exec(open('/tmp/claude-0/s/094454384426/scratchpad/work/quarter2.py').read().split("if sys.argv[1]=='yeb'")[0])
import tripo
was=tripo.Body.__init__
def init(self,creature,height):
    was(self,creature,height)
    if creature=='shub_niggurath_'+kind: self.P=turned(self.P,k)
tripo.Body.__init__=init
import shub_niggurath_pieces as pc, shub_niggurath_rig as rig, importlib
if kind=='rope':
    P=pc.piece('rope')[0]; at=np.linspace(0,1,26); mid=np.array([np.median(P[np.abs(P[:,1]-a)<0.03][:,[0,2]],axis=0) for a in at]); w=np.array([.25,.5,.25])
    for _ in range(3): mid[1:-1]=np.stack([np.convolve(mid[:,i],w,'valid') for i in (0,1)],1)
    pc.rope_axis=lambda y: np.stack([np.interp(y,at,mid[:,i]) for i in (0,1)],-1)
m=importlib.import_module('shub_niggurath'); H,ss=shells('shub_niggurath',getattr(m,'SHIFT',(0,0,0)))
P,h=raw(pc.FROM[kind],300000); P=turned(P/h,k); out=[]
for i in range(rig.ROPES if kind=='rope' else len(rig.MOUTHS)):
    t=cKDTree((rig.rope_place if kind=='rope' else rig.mouth_place)(i,pc._faced(kind,P))); want=780 if kind=='rope' else 640
    out.append(min((round(float(np.median(t.query(q)[0]))/H,4),round(float(np.percentile(t.query(q)[0],90))/H,4)) for q in ss if len(q)==want))
print(kind,'turned',k*90,out,flush=True)
