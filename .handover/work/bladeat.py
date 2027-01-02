import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
from PIL import Image
import shub_niggurath_pieces as pieces, shub_niggurath_whole as whole
p=w.Picture('shub_niggurath_rope',np.asarray(Image.open(wear_sheet.downloaded('shub_niggurath_rope')).convert('RGB')))
q=p.at[0][p.laid].astype(float); i=np.random.default_rng(1).choice(len(q),60000,False); q=q[i]; L=p.L[p.laid][i]
targets=[(-11.5,7.0,6.0),(-11.43,7.05,6.04),(-11.63,7.14,6.15),(-11.1,6.66,5.7)]
for k,(_,kind,place,_2) in enumerate(whole.laid()):
    if kind not in ('rope','root'): continue
    from wear_laid import original
    try: r=np.asarray(place(pieces._faced('rope',q*getattr(original(pieces.FROM['rope']),'height',1.0))))
    except Exception as e: print(kind,repr(e)[:200]); continue
    out=[]
    for t in targets:
        d=np.linalg.norm(r-np.array(t),axis=1); j=d.argmin(); out.append((round(float(d[j]),2),q[j].round(3).tolist(),round(float(L[j]),2)))
    if out[0][0]<1.5: print(k,kind,out)
