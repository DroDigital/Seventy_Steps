"""sheet12.py <out.png> <dir> <cols> <w> name ...   pictures side by side, each `w` wide."""
import sys
from PIL import Image
out,d,cols,w,*names=sys.argv[1:]
cols,w=int(cols),int(w)
ims=[Image.open(f'{d}/{n}.png').convert('RGB') for n in names]
ims=[im.resize((w,round(im.height*w/im.width)),Image.LANCZOS) for im in ims]
h=max(im.height for im in ims); rows=(len(ims)+cols-1)//cols
s=Image.new('RGB',(cols*(w+6),rows*(h+6)),(70,70,70))
for i,im in enumerate(ims): s.paste(im,((i%cols)*(w+6),(i//cols)*(h+6)))
s.save(out); print(s.size)
