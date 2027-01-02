"""how bright is the investigator from behind, old against new: the coat's back, by places told in the play and the back view"""
import numpy as np, glob, os
from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/shots/'
def lum(a): return a@[.299,.587,.114]
for l in ('moon','lantern'):
    for who in ('player','companion'):
        for v,boxes in (('back',{'back':(290,95,345,140),'skirt':(290,185,350,255),'satchel':(290,165,340,190),'hat':(290,30,345,50)}),('play',{'coat':(308,165,336,235)}),('q34',{'skirt':(262,190,320,265),'sleeve':(298,90,330,160)}),('bust',{'all':(200,140,420,300)})):
            fo,fn=(f'{S}inv3_{s}/{who}_{l}_{v}.png' for s in ('old','new'))
            if not (os.path.exists(fo) and os.path.exists(fn)): continue
            a,b=(np.asarray(Image.open(f).convert('RGB')).astype(float) for f in (fo,fn))
            k=a.shape[1]/640
            out=[]
            for n,(x0,y0,x1,y1) in boxes.items():
                p,q=(lum(i[int(y0*k):int(y1*k),int(x0*k):int(x1*k)]) for i in (a,b))
                out.append(f'{n} mean {p.mean():.0f}->{q.mean():.0f} 90% {np.percentile(p,90):.0f}->{np.percentile(q,90):.0f} sd {p.std():.0f}->{q.std():.0f}')
            print(l,who,v,a.shape[:2],' | '.join(out))
