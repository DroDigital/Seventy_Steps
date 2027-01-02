import sys, cProfile, pstats, runpy
sys.argv = sys.argv[1:]
import os
sys.path.insert(0, os.path.dirname(sys.argv[0]))
p = cProfile.Profile()
try:
    p.enable(); runpy.run_path(sys.argv[0], run_name='__main__')
except SystemExit as e:
    print(e)
finally:
    p.disable(); pstats.Stats(p).sort_stats('cumulative').print_stats(45)
