import os,sys,time,importlib,cProfile,pstats
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[S+'/work',R,R+'/creatures']
import bpy, numpy as np, s7m, wear, wear_plain, wear_swatch
mod=importlib.import_module('brown_jenkin'); sk=mod.skeleton()
meta,blob=s7m.unpack(open(f'{S}/bare/brown_jenkin.s7m','rb').read()); lod=wear.level(meta,blob,0,np.zeros(3))
from paint_surface import Surface
t=time.time(); surf=Surface(lod,1024); print('surface',round(time.time()-t,1),surf.mask.mean(),surf.stretch()['texels_per_metre'])
import brown_jenkin_paint as bp
pr=cProfile.Profile(); pr.enable(); t=time.time(); wear_swatch.laid(surf,bp.FUR,bp.CAT,bp.lying,seed=3); print('laid',round(time.time()-t,1)); pr.disable()
pstats.Stats(pr).sort_stats('cumulative').print_stats(14)
