# what a mended picture holds just past its islands' edges, before and after: how far the padding's colour lies from the nearest texel of the body
import sys, json, io
sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
import mend
from wear_retouch import lab
from source import BUILD, Source
name=sys.argv[1]
cast=json.loads(open('/home/user/Seventy_Steps/tools/people/sources.json').read())['cast']
cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast[name]['selected']}.glb")
p=mend.Page(b.P,b.T,b.UV,b.tex)
was=np.asarray(Image.open(f'/home/user/Seventy_Steps/public/people/textures/{name}.jpg').convert('RGB'),np.float32)
now=np.asarray(Image.open(io.BytesIO(mend.mended(name,b.P,b.T,b.UV,b.tex,b.picture))).convert('RGB'),np.float32)
far,near=distance_transform_edt(~p.body,return_indices=True)
ch=np.abs(now-b.tex).max(-1)>1
ring=(far>0)&(far<=10)&ch[near[0],near[1]]&p.body[near[0],near[1]]
def off(t):
    ok=lab(t.reshape(-1,3)).reshape(t.shape); g=np.stack([gaussian_filter(np.where(p.body,ok[...,c],0),2)/np.maximum(gaussian_filter(p.body.astype(np.float32),2),1e-3) for c in range(3)],-1)
    return np.linalg.norm(ok[ring]-g[near[0][ring],near[1][ring]],axis=1)
print(name,'texels within 10 px past the edge beside a mended place',ring.sum(),'mean difference before',off(was).mean().round(3),'after',off(now).mean().round(3),'| shipped picture vs new on the body: changed',(np.abs(was-now).max(-1)[p.body]>6).mean().round(4))
o=io.BytesIO(); 
