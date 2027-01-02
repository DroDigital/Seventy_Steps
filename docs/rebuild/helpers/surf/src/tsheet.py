import sys,os
from PIL import Image,ImageDraw
d,out,sz,cols=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); ids=sys.argv[5:]
W=Image.new('RGB',(cols*sz,((len(ids)+cols-1)//cols)*(sz+11)))
dr=ImageDraw.Draw(W)
for i,k in enumerate(ids):
    f=f'{d}/{k}.jpg'
    if not os.path.exists(f): continue
    im=Image.open(f).convert('RGB').resize((sz-2,sz-2),Image.LANCZOS); x,y=i%cols*sz,i//cols*(sz+11); W.paste(im,(x,y)); dr.text((x,y+sz-2),k[:26],fill=(255,255,255))
W.save(out,quality=88)
