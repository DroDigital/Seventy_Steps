"""contact.py <out.png> <h> <views> <cols> <id>...: each creature old | new, unlit, in a grid"""
import subprocess, sys, os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
S='/tmp/claude-0/s/094454384426/scratchpad/'
out,h,views,cols,*ids=sys.argv[1:]; h=int(h); cols=int(cols)
skin=os.environ.get('SKIN','base'); lod=os.environ.get('LOD','0')
def one(i):
    p=f'{S}shots/c_{i}.png'
    r=subprocess.run([sys.executable,'-I',S+'work/view.py',p,os.environ.get('OLD',S+'bare')+f'/{i}.s7m',os.environ.get('NEW',S+'worn')+f'/{i}.s7m','--views',views,'--h',str(h),'--skin',skin,'--lod',lod],capture_output=True,text=True)
    return (i,p) if r.returncode==0 else (i,None)
with ThreadPoolExecutor(4) as ex: got=list(ex.map(one,ids))
cells=[]
for i,p in got:
    if not p: print('failed',i); continue
    im=Image.open(p).convert('RGB'); ImageDraw.Draw(im).text((4,4),i,fill=(255,255,0)); cells.append(im)
rows=[cells[k:k+cols] for k in range(0,len(cells),cols)]
W=max(sum(c.width for c in r) for r in rows); H=sum(max(c.height for c in r) for r in rows)
o=Image.new('RGB',(W,H),(30,30,30)); y=0
for r in rows:
    x=0
    for c in r: o.paste(c,(x,y)); x+=c.width
    y+=max(c.height for c in r)
o.save(S+'shots/'+out); print(o.size)
