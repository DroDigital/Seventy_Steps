import sys,os
S='$S'
sys.path.insert(0,S+'/assets')
import numpy as np
from PIL import Image, ImageDraw
import store_look as L
def one(i):
    P,C,N=L.points(L.load(f'{S}/raw/{i}/whole_plain.glb'),False,np.random.default_rng(1),700000)
    im=L.draw(P,C,N,L.TR,L.TU,L.TQ,200); ImageDraw.Draw(im).text((3,2),i,fill=(255,230,120)); return im
if __name__=='__main__':
    from multiprocessing import Pool
    ids=sorted(d for d in os.listdir(S+'/raw') if os.path.exists(f'{S}/raw/{d}/whole_plain.glb') and not d.startswith(('group','relic','outcrop','row_')))
    w=11; im=Image.new('RGB',(200*w,200*-(-len(ids)//w)))
    with Pool(2) as p:
        for k,t in enumerate(p.imap(one,ids)): im.paste(t,(k%w*200,k//w*200))
    im.save(sys.argv[1]); print(len(ids),im.size)
