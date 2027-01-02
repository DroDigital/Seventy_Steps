import sys,cProfile,pstats
R=sys.argv[1]; sys.path[:0]=[R+'/tools/props',R+'/tools/creatures']
import bake,listing
from pathlib import Path
r=listing.records()[sys.argv[2]]
cProfile.run("bake.bake(r,'$S/raw',Path('$S/finish/out'))",'$S/finish/p.prof')
pstats.Stats('$S/finish/p.prof').sort_stats('cumtime').print_stats(28)
