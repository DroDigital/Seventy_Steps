import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import bpy
import numpy as np
from mend import Page, closed, LIGHT
import source
b=source.Source(source.BUILD/'kuranes_b.glb')
p=Page(b.P,b.T,b.UV,b.tex); was=p.rgb.copy(); closed(p)
for x,y in [(X,2048-Y) for X,Y in ((1073,85),(1061,74),(442,1337),(502,1337),(1701,155),(436,1335),(453,1333),(450,1332))]:
    print((x,y),'on',p.on[y,x],'at',np.round(p.at[y,x],3),'faces',np.round(p.way[y,x],2),'light %.0f -> %.0f'%(was[y,x]@LIGHT,p.rgb[y,x]@LIGHT))
# what of the picture lies on his back's lower half and is dark
on=p.on&(p.at[...,1]>.10)&(p.at[...,1]<.63)&(p.at[...,2]<0.02)&(np.abs(p.at[...,0])<.11); L=p.rgb@LIGHT
d=on&(L<80); print('dark on the back',d.sum(),'of',on.sum())
q=np.argwhere(d); r=np.random.default_rng(0).choice(len(q),12)
for y,x in q[r]: print((x,y),'at',np.round(p.at[y,x],3),'faces',np.round(p.way[y,x],2),'light %.0f -> %.0f'%(was[y,x]@LIGHT,L[y,x]))
