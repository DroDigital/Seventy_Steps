"""bleed.py [asset …]: how much of each dressed body (each of its pages) is darker in the small copies of its sheet (an eighth, a sixteenth: what is seen of it past 14 m) and in its small page than it is in the sheet,
since black lies between the islands. Lines: asset:page, share of surface much darker at 1/8, 1/16, in the small page; the light lost in the mean."""
import sys, os, glob
sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures'); sys.path.insert(0,'/tmp/claude-0/s/094454384426/scratchpad/work')
import numpy as np, s7m
import see
from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/'
rng=np.random.default_rng(1)
L=np.array([.299,.587,.114])
def small(m,b,name):
    p=[q for q in m['pages'] if q['name']==name][0]; n=p['size']
    pal=np.frombuffer(b,np.uint8,p['colours']*4,p['palette']).reshape(-1,4)
    return pal[np.frombuffer(b,np.uint8,n*n,p['texels']).reshape(n,n)][:,:,:3].astype(np.float32)
def at(img,uv):
    h,w=img.shape[:2]
    return img[np.clip(((1-uv[:,1])*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)]
for a in sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(S+'worn/*.s7m')):
    m,b=s7m.unpack(open(os.environ.get('FROM',S+'worn')+f'/{a}.s7m','rb').read())
    for name in [p['name'] for p in m['pages'] if p['name']!='coat']:
        try: P,T,UV,img,*_=see.thing(os.environ.get('FROM',S+'worn')+f'/{a}.s7m:{name}')
        except Exception as e: print(a,name,'?',repr(e)[:80]); continue
        ar=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)
        t=rng.choice(len(T),40000,p=ar/ar.sum()); r=np.sqrt(rng.random(40000)); s=rng.random(40000)
        uv=UV[t,0]*(1-r)[:,None]+UV[t,1]*(r*(1-s))[:,None]+UV[t,2]*(r*s)[:,None]
        g=img[...,:3]@L; h,w=g.shape
        box=lambda k:np.asarray(Image.fromarray(g[:h//k*k,:w//k*k]).resize((w//k,h//k),Image.BOX))
        near=at(box(2),uv); q=[at(box(k),uv) for k in (8,16)]+[at(small(m,b,name)@L,uv)]
        dark=[100*np.mean((x<0.6*near)&(near>24)) for x in q]; lost=[100*(1-x.mean()/near.mean()) for x in q]
        black=100*np.mean(g<6)
        print(f'{a}:{name:10s} darker {dark[0]:5.1f} {dark[1]:5.1f} {dark[2]:5.1f} %  lost {lost[0]:5.1f} {lost[1]:5.1f} {lost[2]:5.1f} %  black of the sheet {black:4.1f} %',flush=True)
