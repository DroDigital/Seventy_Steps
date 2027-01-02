import sys, numpy as np
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import wear_source, wear_sheet, wear_retouch as w
def pic(piece, mended):
    im=np.asarray(wear_sheet.original(piece) if mended else __import__('PIL.Image').Image.open(wear_sheet.downloaded(piece)))[...,:3]
    return w.Picture(piece, im)
for m in (False, True):
    p=pic('great_ones', m); q,n=p.at; y=q[...,1]
    import importlib; g=importlib.import_module('mends.great_ones')
    b=p.laid & (y>0.640)&(y<0.674)&(g._bare(p)<0.1)&(np.abs(q[...,0])<0.12)
    L=p.L[b]; ab=p.ab[b]; print('girdle', 'mended' if m else 'orig', b.sum(), 'L', np.percentile(L,[5,25,50,75,95]).round(2), 'strength', np.percentile(p.strength[b],[5,25,50,75,95]).round(3), 'ab', np.median(ab,0).round(3))
    for s,t in (('front',n[...,2]>0.5),('back',n[...,2]<-0.5)):
        c=b&t; print('  ',s,np.median(p.L[c]).round(3),np.median(p.ab[c],0).round(3))
    for lo in np.arange(0.615,0.70,0.005):
        c=p.laid&(y>=lo)&(y<lo+0.005)&(g._bare(p)<0.1)&(n[...,2]>0.3); print('  y',round(float(lo),3),p.L[c].mean().round(2),p.strength[c].mean().round(3)) if not m else None
p=pic('great_ones_sash', True); b=p.laid; print('sash L',np.percentile(p.L[b],[5,25,50,75,95]).round(2),np.median(p.ab[b],0).round(3), p.rgb()[b].mean(0) if hasattr(p.rgb(),'mean') else '')
print('GOLD', w.lab(np.array(g.GOLD,np.float32)))
