import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
a=Image.open('/home/user/Seventy_Steps/public/people/textures/nathaniel.jpg').convert('RGB'); t=np.asarray(a).astype(float)/255
l=t@[.299,.587,.114]; hi=np.sqrt(gaussian_filter((l-gaussian_filter(l,3))**2,8)); lo=gaussian_filter(l,8)
flat=(hi<0.012)&(lo>0.15)&(lo<0.36)&(np.abs(t.max(2)-t.min(2))<0.06)
v=np.concatenate([np.asarray(a.resize((1024,1024))), np.stack([np.clip(hi*8,0,1)*255]*3,-1).astype(np.uint8)[::2,::2], ],1)
v[:,:1024][flat[::2,::2]]=[255,0,0]
Image.fromarray(v).save('/tmp/claude-0/s/094454384426/scratchpad/shots/nat_tex.png'); print(flat.mean())
