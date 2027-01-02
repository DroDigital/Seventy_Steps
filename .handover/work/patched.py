"""python3 -I patched.py: for every dressed creature, how much of its body (level 0, area) is dressed in patches (painted by code) that are not eyes, and which originals of its name are not worn at all."""
import sys, os, glob, numpy as np
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R]
import s7m
every={os.path.basename(p) for p in glob.glob(R+'/build/*') if os.path.exists(p+'/body.npz')}
for f in sorted(glob.glob(S+'/worn/*.s7m')):
    a=os.path.basename(f)[:-4]; m,b=s7m.unpack(open(f,'rb').read()); sh=m['sheet']; W,H=sh['size']
    l0=m['lods'][0]; l=s7m.lod(m,b,0)
    uv=s7m.uvs(m,b,0) if hasattr(s7m,'uvs') else None
    worn={q['texture'] for q in sh['pieces']}
    base={max((e for e in every if w==e or w.startswith(e+'_')),key=len,default=w) for w in worn}
    mine={e for e in every if e==a or e.startswith(a+'_')}
    print(a,'not worn:',' '.join(sorted(mine-base)) or '-', '| patches', len(sh['patches']))
