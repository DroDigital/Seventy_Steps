import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend; from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad'; z=np.load(S+'/work/inv_src.npz'); p=mend.Page(z['P'],z['T'],z['UV'],z['tex'])
at,rgb,way=p.at[p.body],p.rgb[p.body],p.way[p.body]
def top(lo,hi,out,ax=(0,2),r=.14,sel=None,c=None):
    s=(at[:,1]>lo)&(at[:,1]<hi)
    if sel is not None: s&=sel
    im=np.zeros((900,900,3),np.uint8)+60; q=at[s][:,ax]; 
    i=((q[:,1]+r)/(2*r)*900).astype(int); j=((q[:,0]+r)/(2*r)*900).astype(int); k=(i>=0)&(i<900)&(j>=0)&(j<900)
    im[899-i[k],j[k]]=np.clip(rgb[s][k]*1.8,0,255); return im
a=np.hstack([top(.236,.250,''),top(.250,.262,''),top(.128,.140,'')]); Image.fromarray(a).save(S+'/shots/iv_top.png')
# the hat's band: how light and how far out at each height, all round
o=mend.lab(rgb); L=o[:,0]
print('hat: height, median L, outermost, by 2 mm')
for y in np.arange(.905,.965,.003):
    s=(at[:,1]>y)&(at[:,1]<y+.003); r=np.hypot(at[s][:,0],at[s][:,2]-.02); print(round(y,3),s.sum(),np.median(L[s]).round(3),np.percentile(r,[5,50,95]).round(4))
h=(at[:,1]>.86)&(at[:,1]<.925)&(np.abs(at[:,0])<.07); t=o[:,1:]/np.maximum(L,.03)[:,None]
print('head dark and red:'); 
for lo,hi in ((0,.15),(.15,.25),(.25,.35),(.35,.5),(.5,.9)):
    s=h&(L>=lo)&(L<hi); print(lo,hi,s.sum(),np.percentile(t[s][:,0],[10,50,90]).round(3),np.percentile(t[s][:,1],[10,50,90]).round(3))
s=h&(L<.30)&(t[:,0]>.09)
def side(sel,ax,lo0,hi0,lo1,hi1):
    im=np.zeros((700,900,3),np.uint8)+60; q=at[sel][:,ax]; i=((q[:,1]-lo1)/(hi1-lo1)*700).astype(int); j=((q[:,0]-lo0)/(hi0-lo0)*900).astype(int); k=(i>=0)&(i<700)&(j>=0)&(j<900); im[699-i[k],j[k]]=np.clip(rgb[sel][k]*2,0,255); return im
Image.fromarray(np.hstack([side(s&(at[:,0]>0),(2,1),-.09,.11,.84,.95),side(s,(0,1),-.1,.1,.84,.95)])).save(S+'/shots/iv_hair.png')
