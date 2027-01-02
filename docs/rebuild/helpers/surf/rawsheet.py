import sys,os,glob
from PIL import Image,ImageDraw
d='$S/dl/surfaces/'
out,c,W=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); names=sys.argv[4:]
im=Image.new('RGB',(W*c,-(-len(names)//W)*(c+11)),(20,20,20)); dr=ImageDraw.Draw(im)
for i,n in enumerate(names):
    x,y=i%W*c,i//W*(c+11); k,_,which=n.partition(':'); f=sorted(glob.glob(d+k+'/'+(which or 'colour')+'.*'))
    if not f: dr.text((x+1,y),'NONE '+n,fill=(255,80,80)); continue
    a=Image.open(f[0]); w=min(a.size); t=a.convert('RGB').crop((0,0,w,w)).resize((c,c),Image.LANCZOS); im.paste(t,(x,y+11)); dr.text((x+1,y),n[-int(c/6):],fill=(255,255,120))
im.save(out,quality=88)
