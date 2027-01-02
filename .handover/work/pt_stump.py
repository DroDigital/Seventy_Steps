"""Trial: the pit thing's stump taken from its own right knee. pt_stump.py <out.png> [key=value ...]"""
import sys, os
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[S+'/work',R,R+'/creatures']
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import curwen_pit_thing_body as made_by, curwen_pit_thing_well as well, see
from PIL import Image
V=dict(scale=0.62, r=0.088, back=0.03, tiltx=0.55, shrink=0.35, tip=0.0, roll=0.0, ease=0.03, sink=0.09, inn=0.55, rs=0.066)
for a in sys.argv[2:]:
    k,v=a.split('='); V[k]=float(v)
b=made_by.made(); raw=b.raw; T=b.T; UV=b.UV
A,B=np.array([-0.172,0.232,-0.02]),np.array([-0.186,0.212,0.147]); u=(B-A)/np.linalg.norm(B-A)
sm=lambda lo,hi,v:(lambda t:t*t*(3-2*t))(np.clip((v-lo)/(hi-lo),0,1))
near=(raw[:,0]<-0.04)&(raw[:,0]>-0.30)&(raw[:,1]<0.36)&(raw[:,2]>-0.08)
t=(raw-A)@u; d=np.linalg.norm(raw-A-t[:,None]*u,axis=1)
n=np.array([V['tiltx'],0,1.0]); n/=np.linalg.norm(n)
cut=(raw-[-0.172,0.2,V['back']])@n>0
plane=(raw-[-0.172,0.2,V['back']])@n
f1=np.minimum(V['r']-d,plane)
K0,K1=np.array([-0.172,0.185,0.075]),np.array([-0.155,0.045,0.028]); ku=K1-K0; kt=np.clip(((raw-K0)@ku)/(ku@ku),0,1)
f2=V['rs']-np.linalg.norm(raw-K0-kt[:,None]*ku,axis=1)
foot=(raw[:,1]<0.075)&(raw[:,0]>-0.26)&(raw[:,0]<-0.07)&(raw[:,2]>-0.06)
f=np.maximum(f1,f2); f=np.where(foot,0.05,f)
thigh=near&(f>0); shank=near&foot
keep=thigh|shank
tri=T[keep[T].all(1)]
one=np.unique(np.round(raw,6),axis=0,return_inverse=True)[1].ravel(); tw=one[tri]
g=coo_matrix((np.ones(len(tri)*2),(np.r_[tw[:,0],tw[:,1]],np.r_[tw[:,1],tw[:,2]])),shape=(one.max()+1,)*2)
_,lab=connected_components(g,directed=False); lab=lab[one]
tip=np.flatnonzero(keep)[np.argmin(np.linalg.norm(raw[keep]-B,axis=1))]
m=keep[T].all(1); m[m]&=lab[T[m][:,0]]==lab[tip]
tri=T[m]; uv=UV[m]
used=np.unique(tri); p=raw[used].copy(); re=np.full(len(raw),-1); re[used]=np.arange(len(used)); tri=re[tri]
S0=np.array([-0.168,0.155,0.075]); fe=np.clip(f[used]/V['ease'],0,1)
w=sm(0.0,1.0,np.clip((0.168-p[:,1])/0.05,0,1))
p=S0+(p-S0)*(1-(1-V['shrink'])*w)[:,None]
# place
a,e=(np.asarray(v,float) for v in well.STUMP); out=(e-a)/np.linalg.norm(e-a)
up=np.array([0,1.0,0]); up-=out*(up@out); up/=np.linalg.norm(up); rt=np.cross(up,out)
ro=np.radians(V['roll']); up,rt=up*np.cos(ro)+rt*np.sin(ro), rt*np.cos(ro)-up*np.sin(ro)
v=np.array([0,1.0,0]); v-=u*(v@u); v/=np.linalg.norm(v); s=np.cross(v,u)
k=made_by.K*V['scale']; q=p-B
P=e+out*V['tip']+k*((q@u)[:,None]*out+(q@v)[:,None]*up+(q@s)[:,None]*rt)
pull=(1-fe)**2*(p[:,1]>0.12)
ax=(P-e)@out; c0=e+ax[:,None]*out
P=c0+(P-c0)*(1-V['inn']*pull)[:,None]-out*(V['sink']*pull)[:,None]
print('triangles',len(tri),'reach out',round(float(((P-a)@out).max()),3),'behind',round(float(((P-a)@out).min()),3),'radius',round(float(np.linalg.norm((P-e)-((P-e)@out)[:,None]*out,axis=1).max()),3))
np.savez(S+'/work/pt_stump.npz',P=P,T=tri,UV=uv)
import wear_sheet
img=wear_sheet.original('curwen_pit_thing').astype(np.float32); img=np.concatenate([img,np.zeros((*img.shape[:2],1),np.float32)],-1)
Pb=np.concatenate([b.P,P]); Tb=np.concatenate([T,tri+len(b.P)]); UVb=np.concatenate([UV,uv])
Pb[:,1]-=made_by.RISE
ims=[see.shot(Pb,Tb,UVb,img,y,(-0.9,0.5,0.35,1.35),420,[],1.0,False) for y in (0,-35,-70,-110)]
c=np.array([*(P.mean(0)-[0,made_by.RISE,0])])
def near_shot(y):
    al=np.radians(y); x=c[0]*np.cos(al)-c[2]*np.sin(al)
    return see.shot(Pb,Tb,UVb,img,y,(x-0.35,x+0.35,c[1]-0.3,c[1]+0.3),420,[],1.0,False)
ims2=[near_shot(y) for y in (0,-35,-70,-110)]
W=max(sum(i.width+6 for i in r) for r in (ims,ims2)); o=Image.new('RGB',(W,860))
for j,r in enumerate((ims,ims2)):
    x=0
    for i in r: o.paste(i,(x,j*430)); x+=i.width+6
o.save(sys.argv[1]); print(o.size)
