import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend; from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad'; z=np.load(S+'/work/inv_src.npz'); p=mend.Page(z['P'],z['T'],z['UV'],z['tex'],None) if 0 else None
import inspect; print(inspect.signature(mend.Page.__init__)); print(inspect.getsource(mend.mended))
