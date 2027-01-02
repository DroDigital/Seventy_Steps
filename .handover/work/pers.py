import sys, numpy as np
R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures']
import bpy, importlib
import wear_bodies
for n in sys.argv[1:]:
    mod=importlib.import_module(n); b=wear_bodies.of(n,mod,mod.skeleton())
    print(n, 'height', mod.HEIGHT)
    for k,s in enumerate(b.laid.sources):
        print('  ',k,s.sheet,type(s).__name__,'texels/m',round(s.per*2048), 'grown', round(getattr(s,'grown',0),3), 'raw per', round(getattr(s,'source',s).per*2048), 'turn',s.turn)
