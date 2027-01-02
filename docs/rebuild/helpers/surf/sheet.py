import sys,glob
from PIL import Image,ImageDraw
D=sys.argv[1];out=sys.argv[2];ks=sys.argv[3:]
c=12;s=140
W=Image.new('RGB',(c*s,((len(ks)+c-1)//c)*(s+10)));d=ImageDraw.Draw(W)
for i,k in enumerate(ks):
    f=sorted(glob.glob(f'{D}/{k}/colour.*'))
    if not f: print('none',k);continue
    im=Image.open(f[0]).convert('RGB');im=im.resize((s-2,s-2),Image.LANCZOS)
    W.paste(im,(i%c*s,i//c*(s+10)+10));d.text((i%c*s,i//c*(s+10)),k[:23],fill=(255,255,0))
W.save(out,quality=85)
