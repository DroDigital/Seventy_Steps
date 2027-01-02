"""Shub-Niggurath's ropes and mouths, each laid at its own place and held against its own shell, at the four turns"""
import os, sys
sys.argv=['x','none']
exec(open('/tmp/claude-0/s/094454384426/scratchpad/work/quarter2.py').read().split("if sys.argv[1]=='yeb'")[0])
import shub_niggurath_pieces as pc, shub_niggurath_rig as rig, importlib
m=importlib.import_module('shub_niggurath'); H,ss=shells('shub_niggurath',getattr(m,'SHIFT',(0,0,0)))
for kind,places in (('rope',[lambda p,k=k:rig.rope_place(k,p) for k in range(rig.ROPES)]),('mouth',[lambda p,k=k:rig.mouth_place(k,p) for k in range(3)]),('rope',[lambda p,k=k:rig.root_place(k,p) for k in range(3)])):
    P,h=raw(pc.FROM[kind],400000); P=P/h
    for i,place in enumerate(places):
        mids=np.array([q.mean(0) for q in ss]); out=[]
        for k in range(4):
            L=place(pc._faced(kind,turned(P,k))); j=int(np.argmin(np.linalg.norm(mids-(L.min(0)+L.max(0))/2,axis=1)-1e-9*np.array([len(q) for q in ss]))) if k==0 else j
            if k==0:
                t=cKDTree(L); j=int(np.argmin([np.median(t.query(q[::3])[0]) for q in ss]))
            d=cKDTree(L).query(ss[j])[0]/H; out.append((round(float(np.median(d)),4),round(float(np.percentile(d,90)),4)))
        print(kind,i,'shell of',len(ss[j]),out)
