"""pt_see.py <out.png>: the pit thing's third limb as the tools make it: fine above, as worn (few triangles, its colours asked by place) below."""
import sys
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[S+'/work',R,R+'/creatures']
import numpy as np, time
import curwen_pit_thing_body as made_by, curwen_pit_thing_stump as st, see, wear_sheet
from PIL import Image
t=time.time(); b=made_by.made(); L=st.limb(); m=st.mesh()
print('fine',len(L.T),'worn',len(m['tris']),'points',len(m['points']),round(time.time()-t,1),'s; bones',{x:m['bones'].count(x) for x in set(m['bones'])})
img=wear_sheet.original('curwen_pit_thing').astype(np.float32); img=np.concatenate([img,np.zeros((*img.shape[:2],1),np.float32)],-1)
# worn: each corner's place on the fine limb's picture (nearest triangle)
q=m['points'][m['tris']]; c=q.mean(1)
up=np.array([0,made_by.RISE,0]); rows=[]
from scipy.spatial import cKDTree
import tripo
mid=L.P[L.T].mean(1); near=cKDTree(mid).query(c)[1]
uv=np.stack([np.einsum('nk,nkd->nd',tripo._closest(q[:,k],L.P[L.T[near]]),L.UV[near]) for k in range(3)],1)
for P,T,UV in ((L.P,L.T,L.UV),(m['points'],m['tris'],uv)):
    Pb=np.concatenate([b.P,P])-up; Tb=np.concatenate([b.T,T+len(b.P)]); UVb=np.concatenate([b.UV,UV]); g=L.P.mean(0)-up; ims=[]
    for y in (0,-35,-70,-110):
        al=np.radians(y); x=g[0]*np.cos(al)-g[2]*np.sin(al)
        ims.append(see.shot(Pb,Tb,UVb,img,y,(x-0.33,x+0.33,g[1]-0.28,g[1]+0.28),420,[],1.0,False))
    rows.append(ims)
W=sum(i.width+6 for i in rows[0]); o=Image.new('RGB',(W,852))
for j,r in enumerate(rows):
    x=0
    for i in r: o.paste(i,(x,j*426)); x+=i.width+6
o.save(sys.argv[1]); print(o.size, round(time.time()-t,1),'s')
