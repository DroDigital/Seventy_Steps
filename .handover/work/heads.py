"""python3 heads.py: contact sheets of every dressed head, ahead and a quarter round, new only, with its name: shots/heads_<n>.png"""
import glob, os
from PIL import Image, ImageDraw
S='/tmp/claude-0/s/094454384426/scratchpad'; H=330
files=sorted(glob.glob(S+'/packs/*_head.png')); per=15; C=5
for n in range(0,len(files),per):
    some=files[n:n+per]; im=Image.new('RGB',(C*(H+H//1),-(-len(some)//C)*H))
    for i,f in enumerate(some):
        a=Image.open(f).convert('RGB'); y=a.height; row=560
        c=a.crop((0,row+4,1120,2*row+4)).resize((2*H,H),Image.LANCZOS)
        ImageDraw.Draw(c).text((4,3),os.path.basename(f)[:-9],fill=(255,255,0)); im.paste(c,(i%C*2*H,i//C*H))
    im.save(f'{S}/shots/heads_{n//per}.png'); print(n//per,[os.path.basename(f)[:-9] for f in some])
