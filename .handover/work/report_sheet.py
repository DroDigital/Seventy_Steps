"""report_sheet.py <out.png> <light> <columns> <spec=Name> ...: old|new pairs, each named, cut about the creature."""
import sys, os
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/094454384426/scratchpad'; out,light,cols,*specs=sys.argv[1:]; cols=int(cols)
W,H=300,340; font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
def cell(side,spec):
    f=f'{S}/gal2/{side}/{spec.replace(":","-")}_{light}_front.png'
    if not os.path.exists(f): print('missing',f); return Image.new('RGB',(W,H),(60,0,0))
    im=Image.open(f).convert('RGB'); w,h=im.size; r=W/H; cw=int(h*r); x=(w-cw)//2
    return im.crop((x,0,x+cw,h)).resize((W,H),0 if h<=H else 1)
rows=-(-len(specs)//cols); pic=Image.new('RGB',(cols*(2*W+14)-10,rows*(H+30)),(18,18,18)); d=ImageDraw.Draw(pic)
for i,s in enumerate(specs):
    spec,name=s.split('='); x,y=(i%cols)*(2*W+14),(i//cols)*(H+30)
    d.text((x+4,y+5),name+':  before | now',font=font,fill=(225,215,190)); pic.paste(cell('old',spec),(x,y+26)); pic.paste(cell('new',spec),(x+W+2,y+26))
pic.save(out); print(pic.size)
