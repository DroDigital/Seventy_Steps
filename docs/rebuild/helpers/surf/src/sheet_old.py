import sys,glob,os
from PIL import Image,ImageDraw
fs=sorted(glob.glob(sys.argv[1]+'/*.png'))
c=10;s=190
W=Image.new('RGB',(c*s,(len(fs)+c-1)//c*(s+14)))
d=ImageDraw.Draw(W)
for i,f in enumerate(fs):
    im=Image.open(f).convert('RGB').resize((s-2,s-2),Image.LANCZOS)
    x,y=i%c*s,i//c*(s+14)
    W.paste(im,(x,y)); d.text((x,y+s-2),os.path.basename(f)[:-4],fill=(255,255,255))
W.save(sys.argv[2])
