"""standin.py <asset> <out.png>: the small page a dressed body holds, beside the same from its sheet."""
import sys
sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures'); sys.path.insert(0,'/tmp/claude-0/s/094454384426/scratchpad/work')
import numpy as np, s7m
from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/'
m,b=s7m.unpack(open(S+f'worn/{sys.argv[1]}.s7m','rb').read())
print({k:(v if not isinstance(v,(list,dict)) else type(v).__name__+str(len(v))) for k,v in m['pages'][0].items()}, len(m['pages']))
print(m['pages'][0])
P=m['pages']; buf=b
def page(p):
    n=p['size']; pal=np.frombuffer(buf,np.uint8,p['colours']*4,p['palette']).reshape(-1,4); t=np.frombuffer(buf,np.uint8,n*n,p['texels']).reshape(n,n)
    return pal[t]
im=[Image.fromarray(page(p)[:,:,:3]).resize((1024,1024),0) for p in P]
o=Image.new('RGB',(1030*len(im),1024)); [o.paste(i,(k*1030,0)) for k,i in enumerate(im)]; o.save(sys.argv[2]); print(o.size)
d=page(P[0]).astype(int); print('black', (d[:,:,:3].max(2)<12).mean())
