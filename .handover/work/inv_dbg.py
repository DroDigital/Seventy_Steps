# what each level of his gear has for a place on the page (is a texel of the near body the far one's?)
import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/player/body']
import numpy as np, build
L=build.lods()[0]
for n in ('strap','satchel','holster'):
    i=build.PIECES.index(n)
    for k in range(3):
        l=L[k]; t=l['tris'][l['part'][l['tris'][:,0]]==i]; uv=l['uv'][t]; print(n,k,len(t),'uv',uv.reshape(-1,2).min(0).round(3),uv.reshape(-1,2).max(0).round(3),'inn',np.percentile(l['at'][t][...,1],[5,50,95]).round(4))
