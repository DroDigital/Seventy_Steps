import os,json
from PIL import Image,ImageDraw
D='$S/dl/surfaces/'
src=json.load(open('$S/wt/surfaces/tools/surfaces/sources.json'))
ns=list(src); s=180; c=11
for part in range(2):
    sub=ns[part*112:(part+1)*112]
    W=Image.new('RGB',(c*s,(len(sub)+c-1)//c*(s+12))); d=ImageDraw.Draw(W)
    for i,n in enumerate(sub):
        f=D+n+'/colour.jpg'; x,y=i%c*s,i//c*(s+12)
        if os.path.exists(f):
            im=Image.open(f); im.draft('RGB',(512,512)); im=im.convert('RGB').resize((s-2,s-2),Image.LANCZOS); W.paste(im,(x,y))
        d.text((x,y+s-2),n[:24]+' '+str(src[n]['metres']),fill=(255,255,255))
    W.save(f'$S/surf/flat{part}.jpg',quality=85)
