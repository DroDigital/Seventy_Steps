"""oneshell.py <id> <shell>...: how one shell of a creature is cut, pass by pass"""
import sys, time
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, importlib, s7m, wear, wear_bodies, wear_fit, wear_laid
from wear_fit import Worn, seen_as
from wear_source import Laid
from wear_sheet import original
S='/tmp/claude-0/s/094454384426/scratchpad/'
name,*names=sys.argv[1:]
mod=importlib.import_module(name); sk=mod.skeleton()
m,b=s7m.unpack(open(f'{S}bare/{name}.s7m','rb').read())
whole=sk.whole() if hasattr(sk,'whole') else mod.whole()
print(len(whole.shells),[s.name for s in whole.shells][:60])
lod=wear.level(m,b,0,np.zeros(3))
mid=lod['pos'][lod['tris']].mean(1); near=whole.of[whole.tree.query(lod['pos'])[1]][lod['tris']]; of=np.where(near[:,1]==near[:,2],near[:,1],near[:,0]); print(np.ptp(lod['pos'],0),np.ptp(whole.P,0),lod['pos'].min(0),whole.P.min(0),np.bincount(of,minlength=len(whole.shells)))
pieces={n:n for n in wear_bodies.TABLE[name].__closure__[0].cell_contents}
for n in names:
    k=whole.names.index(n)
    class One: shells=[whole.shells[k]]
    src=wear_laid.of_whole(One,list(pieces),say=True)
    laid=Laid(src,mod.HEIGHT,0.018,True)
    used,idx=np.unique(lod['tris'][of==k],return_inverse=True); sub={**{q:lod[q][used] for q in ('pos','nrm','uv','ao','bi','bw','part')},'tris':idx.reshape(-1,3)}
    tex=[seen_as(original(s.sheet)) for s in laid.sources]
    for passes in (1,2,3):
        t=time.time(); w=Worn(sub,laid,tex,0.0024,passes)
        area=0.5*np.linalg.norm(np.cross(w.pos[:,1]-w.pos[:,0],w.pos[:,2]-w.pos[:,0]),axis=1)
        print(n,'passes',passes,len(sub['tris']),'->',len(w.tri),'off',round(w.off,4),'dots/m',round(laid.dots,1),'area',round(area.sum(),2),'secs',round(time.time()-t,1),flush=True)
