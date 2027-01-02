"""python3 -I due.py: which creatures' dressed files are older than what they are made from (the tool, their own modules, the mends of the pictures they wear, their bare file)."""
import glob,os,sys,json
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R]
import s7m
T=lambda p: os.path.getmtime(p) if os.path.exists(p) else 0
import calendar
TOOL=calendar.timegm((2026,12,28,22,11,30))  # the tool's last change that a dressing must have
SWATCH=calendar.timegm((2026,12,28,15,54,30)); IN_PATCHES={'colossus_pyramids','ephraim_waite','gnoph_keh','innsmouth_hybrid','keziah_mason','whisperer'}  # swatches laid in patches were blurred before this
FRESH=set()
ids=[l.strip() for l in open(S+'/work/all_ids.txt') if l.strip()]
out=[]
for i in ids:
    w=f'{S}/worn/{i}.s7m'; t=T(w)
    if i in FRESH: t=max(t,TOOL+1)
    why=[]
    if t<TOOL: why.append('tool')
    if i in IN_PATCHES and t<SWATCH: why.append('swatches in patches')
    for p in glob.glob(f'{R}/creatures/{i}.py')+glob.glob(f'{R}/creatures/{i}_*.py'):
        n=os.path.basename(p)[:-3]
        if any(n!=j and n.startswith(j) and len(j)>len(i) for j in ids): continue
        if n.endswith('_clips'): continue
        if T(p)>t: why.append(n)
    try: meta,_=s7m.unpack(open(w,'rb').read()); pieces={q['texture'] for q in meta.get('sheet',{}).get('pieces',[])}
    except FileNotFoundError: pieces=set(); why.append('never')
    for q in glob.glob(f'{R}/mends/*.py'):
        n=os.path.basename(q)[:-3]
        if any(p==n or p.startswith(n+'_') for p in pieces) and T(q)>t: why.append('mend '+n)
    if T(f'{S}/bare/{i}.s7m')>t: why.append('bare')
    if why: out.append((i,why))
for i,w in out: print(i,'<-',', '.join(w))
print(len(out),'of',len(ids),'due')
open(S+'/work/due.txt','w').write('\n'.join(i for i,_ in out)+'\n')
