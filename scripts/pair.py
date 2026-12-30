"""pair.py <out.png> <before dir> <after dir> name[:x,y,w,h] ...   before at the left, after at the right, one row to a name; an optional crop."""
import sys
from PIL import Image
out,b,a,*names=sys.argv[1:]
rows=[]
for n in names:
    name,_,crop=n.partition(':')
    ims=[Image.open(f'{d}/{name}.png').convert('RGB') for d in (b,a)]
    if crop:
        x,y,w,h=map(int,crop.split(','))
        ims=[im.crop((x,y,x+w,y+h)) for im in ims]
    rows.append(ims)
W=max(sum(im.width for im in r)+8 for r in rows); H=sum(max(im.height for im in r)+8 for r in rows)
s=Image.new('RGB',(W,H),(60,60,60)); y=0
for r in rows:
    x=0
    for im in r: s.paste(im,(x,y)); x+=im.width+8
    y+=max(im.height for im in r)+8
s.save(out); print(s.size)
