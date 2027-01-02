import sys,cProfile,pstats,time,os
sys.path.insert(0,'$S/wt/surfaces/tools/surfaces')
import make
K=make.registry(); n=sys.argv[1]
t=time.time(); p=cProfile.Profile(); p.enable(); s=K[n].make(); p.disable(); print('make',time.time()-t)
from lib import pack; t=time.time(); pack.write('$S/surf/t2',n,s); print('write',time.time()-t)
pstats.Stats(p).sort_stats('tottime').print_stats(14)
