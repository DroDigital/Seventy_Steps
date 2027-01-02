"""python3 -I rc.py <models dir> <reclip's arguments>: reclip.py on models that lie elsewhere."""
import sys, runpy
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import capfit
capfit.MODELS = sys.argv.pop(1)
sys.argv[0] = '/home/user/Seventy_Steps/tools/creatures/reclip.py'
runpy.run_path(sys.argv[0], run_name='__main__')
