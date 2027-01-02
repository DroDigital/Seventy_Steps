import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
p=w.Picture('shub_niggurath_rope',np.asarray(wear_sheet.original('shub_niggurath_rope'))[...,:3]); print('mended L',np.percentile(p.L[p.laid],[10,25,50,75,90,95,99]).round(3))
q=p.at[0]
for m,r in (((0.005,0.594,0.023),.02),((-0.022,0.604,-0.010),.016)):
    z=p.laid&(np.linalg.norm(q-np.array(m),axis=-1)<r); print('stub',z.sum(),np.percentile(p.L[z],[10,50,90]).round(2))
