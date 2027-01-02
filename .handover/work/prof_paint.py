import os,sys,time,importlib,cProfile,pstats
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[S+'/work',R,R+'/creatures']
import bpy, numpy as np, s7m, wear, wear_plain, paint
name=sys.argv[1]; side=int(sys.argv[2])
mod=importlib.import_module(name); sk=mod.skeleton()
meta,blob=s7m.unpack(open(f'{S}/bare/{name}.s7m','rb').read()); lod=wear.level(meta,blob,0,np.asarray(getattr(mod,'SHIFT',(0.,0.,0.)),float))
from paint_surface import Surface
t=time.time(); surf=Surface(lod,side); print('surface',round(time.time()-t,1))
p=importlib.import_module(name+'_paint'); k=paint.Kit(name,surf)
pr=cProfile.Profile(); pr.enable(); t=time.time(); p.paint(surf,k,'base',mod,sk); print('paint',round(time.time()-t,1)); pr.disable()
pstats.Stats(pr).sort_stats('cumulative').print_stats(22)
