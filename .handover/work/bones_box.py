"""python3 -I bones_box.py <asset> <bone>: where the things on a bone lie: the box of them in metres and in shares of the height"""
import sys
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path[:0]=[S+'/work','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from view import model
m,b,l=model(f'{S}/worn/{sys.argv[1]}.s7m',0)
n=[x['name'] for x in m['bones']]
for bone in sys.argv[2:]:
    i=n.index(bone); w=(l['bw']*(l['bi']==i)).sum(1)>0.5*l['bw'].sum(1)
    p=l['pos'][w]; print(bone, w.sum(), np.round(p.min(0),3), np.round(p.max(0),3), 'shares', np.round(p.min(0)/m['height'],3), np.round(p.max(0)/m['height'],3))
