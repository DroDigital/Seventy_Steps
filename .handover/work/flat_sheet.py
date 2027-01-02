import glob,sys,os
from PIL import Image, ImageDraw
d,out,a,b=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
f=sorted(glob.glob(d+'/*.png'),reverse=True)[a:b]; c=8; im=Image.new('RGB',(c*203,((len(f)+c-1)//c)*203))
for i,p in enumerate(f):
    t=Image.open(p).resize((200,200)); ImageDraw.Draw(t).text((3,3),os.path.basename(p)[:-4],fill=(255,255,0)); im.paste(t,(i%c*203,i//c*203))
im.save(out); print(len(glob.glob(d+'/*.png')),im.size)
