"""Working copies in tools/creatures/build/<id> older than an original that the creature wears (their maker read the original as it was before it was brought in anew)."""
import os, re, sys, time
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
sys.path[:0] = [R]
import s7m
B = R + '/build'
body = {d: os.path.getmtime(f'{B}/{d}/body.npz') for d in os.listdir(B) if os.path.exists(f'{B}/{d}/body.npz')}
fmt = lambda t: time.strftime('%d_%H:%M:%S', time.gmtime(t))
bad = 0
for f in sorted(os.listdir(S + '/worn')):
    if not f.endswith('.s7m'): continue
    name = f[:-4]
    meta, _ = s7m.unpack(open(f'{S}/worn/{f}', 'rb').read())
    if 'sheet' not in meta: continue
    worn = {re.sub(r'_\d+$', '', p['texture']) for p in meta['sheet']['pieces']}
    kin = {k for k in body if k in worn or k == name or k.startswith(name + '_')}
    for d in {name, *kin, *(x for x in os.listdir(B) if x.startswith(name + '_'))}:
        if not os.path.isdir(f'{B}/{d}'): continue
        for g in sorted(os.listdir(f'{B}/{d}')):
            if g == 'body.npz' or not g.endswith(('.npz', '.npy', '.pkl')) or g.startswith('worn_from'): continue
            t = os.path.getmtime(f'{B}/{d}/{g}')
            late = sorted((k, fmt(body[k])) for k in kin if body[k] > t)
            if late: bad += 1; print(name, '|', d + '/' + g, fmt(t), '|', ' '.join(f'{k}@{v}' for k, v in late)[:260])
print(bad)
