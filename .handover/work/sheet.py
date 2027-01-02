"""sheet.py <out.png> <scale> <views> <light> <id,id,...> <dir label>...: rows = creature x folder, columns = views; each cropped to its middle"""
import sys, os
from PIL import Image, ImageDraw
S='/tmp/claude-0/s/094454384426/scratchpad/shots/'
out, scale, views, light, ids, *dirs = sys.argv[1:]
scale=float(scale); rows=[]
for i in ids.split(','):
    for d in dirs:
        cells=[]
        for v in views.split(','):
            p=f'{S}{d}/{i}_{light}_{v}.png'
            if not os.path.exists(p): cells.append(Image.new('RGB',(400,400),(60,0,60))); continue
            im=Image.open(p).convert('RGB'); w,h=im.size
            k=h/576
            c=im.crop((int(w/2-h*.52),int(h*.02),int(w/2+h*.52),int(h*.98)))
            cells.append(c)
        W=sum(c.width for c in cells); H=max(c.height for c in cells)
        r=Image.new('RGB',(W,H)); x=0
        for c in cells: r.paste(c,(x,0)); x+=c.width
        ImageDraw.Draw(r).text((4,4),f'{i} {d}',fill=(255,255,0))
        rows.append(r)
W=max(r.width for r in rows); H=sum(r.height for r in rows)
o=Image.new('RGB',(W,H)); y=0
for r in rows: o.paste(r,(0,y)); y+=r.height
o=o.resize((int(W*scale),int(H*scale)),Image.LANCZOS if scale<1 else Image.NEAREST); o.save(S+out); print(o.size)
