"""restsheets.py <out dir> [ids]: every dressed body at rest from six sides, lit so that one sees (its median light to 105), and below how fine the picture is there (grey as its usual, red half, white a quarter): what is smeared."""
import sys,os; S='/tmp/claude-0/s/094454384426/scratchpad'; out,*names=sys.argv[1:]; names=names or [l.strip() for l in open(S+'/work/ez_all.txt')][::-1]
sys.argv=['seenfine.py','x','gug','']; sys.path[:0]=[S+'/work']; os.environ.setdefault('TEX','/home/user/Seventy_Steps/public/creatures/textures')
import numpy as np; from PIL import Image, ImageDraw; import seenfine as F
for a in names:
    if os.path.exists(f'{out}/{a}_rest.jpg'): continue
    try: R=list(F.looks(f'{S}/worn/{a}.s7m',['rest:0'],(0,60,120,180,240,300),760))
    except Exception as e: print(a,'FAILED',e,flush=True); continue
    fs=np.concatenate([f[on] for _,_,_,on,f,_ in R]); top=max(np.percentile(fs,70),1e-3); L=np.concatenate([o[on].mean(1) for _,_,o,on,_,_ in R]); gain=float(np.clip(105/max(np.median(L),1),.9,3)); cells=[]
    for _,yaw,o,on,f,_ in R:
        g=f/top; h=np.stack([np.interp(g,[.2,.45,.75],[255,220,120]),np.interp(g,[.2,.45,.75],[255,40,120]),np.interp(g,[.2,.45,.75],[255,40,120])],2); h[~on]=58; b=np.clip(o*gain,0,255); b[~on]=58; cells.append(np.concatenate([b,h],0))
    im=Image.fromarray(np.concatenate(cells,1).astype(np.uint8)); ImageDraw.Draw(im).text((8,6),f'{a}  light x{gain:.1f}  seen from 0 60 120 180 240 300',fill=(255,230,90)); im.save(f'{out}/{a}_rest.jpg',quality=90)
    print(a,f'gain {gain:.2f}','under .5:',round(100*float((fs/top<.5).mean()),1),'% under .35:',round(100*float((fs/top<.35).mean()),1),flush=True)
