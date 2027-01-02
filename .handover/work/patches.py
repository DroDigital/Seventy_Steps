import sys, os; R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R]
import s7m, numpy as np
S='/tmp/claude-0/s/094454384426/scratchpad/worn/'
rows=[]
for f in sorted(os.listdir(S)):
    if not f.endswith('.s7m'): continue
    meta, blob = s7m.unpack(open(S+f,'rb').read()); b=bytes(blob)
    if 'sheet' not in meta: continue
    lit=code=0; faint=strong=0
    for p in meta['sheet']['patches']:
        pal=np.frombuffer(b,np.uint8,p['colours']*4,p['palette']).reshape(-1,4); n=p['size'][0]*p['size'][1]
        a=pal[np.frombuffer(b,np.uint8,n,p['texels']),3]
        if (a>5).any(): lit+=n; faint+=int(((a>5)&(a<150)).sum()); strong+=int((a>=150).sum())
        else: code+=n
    W,H=meta['sheet']['size']
    rows.append((lit,f[:-4],code,faint,strong,W*H,list(meta['skins'])))
for lit,n,code,faint,strong,whole,skins in sorted(rows,reverse=True)[:34]:
    print(f'{n:26s} lit patches {lit/1e3:8.0f}k (faint {faint/1e3:7.0f}k, bright {strong/1e3:6.0f}k)  code\'s {code/1e3:7.0f}k  of a sheet of {whole/1e6:5.1f}M  skins {skins}')
