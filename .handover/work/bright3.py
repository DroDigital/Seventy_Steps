"""python3 bright.py [--views front,q34b,back] [spec ...]: how light the photographed creatures are, new against old: the middle, the bright tenth and the brightest hundredth of the light on them, by moon and by lantern.
The body is told from the ground by where the two pictures differ (closed over)."""
import sys, os, subprocess, numpy as np
from PIL import Image
from scipy import ndimage as nd
S='/tmp/claude-0/s/094454384426/scratchpad'; a=sys.argv[1:]
views='front,q34b,back'
NEW=S+'/gal2/new'
if a and a[0]=='--views': views=a[1]; a=a[2:]
if a and a[0]=='--new': NEW=a[1]; a=a[2:]
LOOSE='--loose' in a; a=[x for x in a if x!='--loose']
if not a: a=subprocess.run(['python3',S+'/work/ready.py'],capture_output=True,text=True).stdout.split('\n')[0].split(': ',1)[1].split()
rows=[]
for s in a:
    n=s.replace(':','-'); out=[]
    for light in ('moon','lantern'):
        o_,n_=[],[]
        for v in views.split(','):
            fo,fn=((lambda p: p if os.path.exists(p) else p.replace('/gal2/','/gal/'))(f'{S}/gal2/old/{n}_{light}_{v}.png'),f'{NEW}/{n}_{light}_{v}.png')
            if not (os.path.exists(fo) and os.path.exists(fn)): continue
            O,N=(np.asarray(Image.open(f).convert('RGB'),float) for f in (fo,fn))
            if O.shape!=N.shape: continue
            fb=fn.replace('.png','.bare.png')
            B=np.asarray(Image.open(fb).convert('RGB'),float) if os.path.exists(fb) and os.path.getmtime(fb)>=os.path.getmtime(fn) else O
            if B is O and not LOOSE: continue
            d=nd.uniform_filter((np.abs(B-N).max(2)>8).astype(float),7)>0.35
            m=nd.binary_closing(d,iterations=6); lab,k=nd.label(m)
            if not k: continue
            size=nd.sum(m,lab,range(1,k+1)); m=lab==1+int(np.argmax(size)); m=nd.binary_fill_holes(m)
            w=[.299,.587,.114]; o_.append((O@w)[m]); n_.append((N@w)[m])
        if not o_: out+=[np.nan]*8; continue
        o_,n_=np.concatenate(o_),np.concatenate(n_)
        po,pn=np.percentile(o_,[50,90,99]),np.percentile(n_,[50,90,99])
        out+=[*po,*pn,o_.std(),n_.std()]
    rows.append((s,out))
R=np.array([r for _,r in rows])
print(f"{'':26}{'moon: old 50/90/99':>20} {'new':>12} {'sd':>8}   {'lantern: old':>14} {'new':>12} {'sd':>8}")
for s,r in rows:
    f=lambda i: f"{r[i]:3.0f} {r[i+1]:3.0f} {r[i+2]:3.0f}"
    print(f"{s:26}{f(0):>20} {f(3):>12} {r[6]:3.0f} {r[7]:3.0f}   {f(8):>14} {f(11):>12} {r[14]:3.0f} {r[15]:3.0f}")
q=lambda i,j: np.nanmedian(R[:,j]/np.maximum(R[:,i],1))
print('new / old, the median creature: moon  50 %.2f  90 %.2f  99 %.2f  sd %.2f | lantern  50 %.2f  90 %.2f  99 %.2f  sd %.2f'%(q(0,3),q(1,4),q(2,5),q(6,7),q(8,11),q(9,12),q(10,13),q(14,15)))
