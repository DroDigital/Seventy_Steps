"""python3 due_swatch.py: dressed bodies whose painter lays matter cut from another piece's picture, where that piece's mend is newer than the dressing"""
import os, re, glob
R = '/home/user/Seventy_Steps/tools/creatures'; S = '/tmp/claude-0/s/094454384426/scratchpad'
pieces = {d for d in os.listdir(R + '/build') if os.path.isdir(f'{R}/build/{d}')}
mend_of = {}
for f in glob.glob(R + '/mends/*.py'):
    t = open(f).read()
    k = t.find('MENDED')
    for p in set(re.findall(r"'([a-z0-9_]+)'\s*:", t[k:] if k >= 0 else '')) | {n for n in re.findall(r"MENDED\['([a-z0-9_]+)'\]", t)}: mend_of.setdefault(p, f)
out = set()
for m in sorted(glob.glob(S + '/worn/*.s7m')):
    a = os.path.basename(m)[:-4]; at = os.path.getmtime(m)
    for f in glob.glob(f'{R}/creatures/{a}_*.py') + glob.glob(f'{R}/mends/{a}.py') + glob.glob(f'{R}/creatures/{a}.py'):
        if not re.match(rf'{a}(_paint|_wear|_body|_held)?\.py$', os.path.basename(f)): continue
        t = open(f).read()
        for p in set(re.findall(r"'([a-z0-9_]+)'", t)) & pieces:
            if p in mend_of and p != a and os.path.getmtime(mend_of[p]) > at: out.add((a, os.path.basename(f), p, os.path.basename(mend_of[p])))
for o in sorted(out): print(*o)
