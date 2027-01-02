"""turn.py <quarter turns> <name>...: an unpacked piece turned about the upright (+x to +z), and the manifest with it"""
import io, os, re, sys, zipfile
import numpy as np
S = '/tmp/claude-0/s/094454384426/scratchpad/work/'
B = '/home/user/Seventy_Steps/tools/creatures/build/'
order = ['x', 'y', '-x', '-y']  # (each a quarter turn on from the last)
def save(path, arrays):
    with zipfile.ZipFile(path + '.part', 'w', zipfile.ZIP_DEFLATED, compresslevel=1) as z:
        for k, v in arrays.items():
            b = io.BytesIO(); np.lib.format.write_array(b, np.asanyarray(v), allow_pickle=False); z.writestr(k + '.npy', b.getvalue())
    os.replace(path + '.part', path)
k = int(sys.argv[1]) % 4
for name in sys.argv[2:]:
    path = f'{B}{name}/body.npz'; d = np.load(path); a = {n: d[n] for n in d.files}
    P = a['P']
    for _ in range(k): P = np.stack([-P[:, 2], P[:, 1], P[:, 0]], 1)
    a['P'] = P; save(path, a)
    m = open(S + 'manifest.txt').read()
    was = re.search(rf'^{name} (\S+) (\S+)$', m, re.M)
    now = order[(order.index(was[2]) + k) % 4] if was and was[2] in order else '?'
    m = re.sub(rf'^{name} (\S+) (\S+)$', rf'{name} \1 {now}', m, flags=re.M)
    open(S + 'manifest.txt', 'w').write(m)
    print(name, was and was[2], '->', now)
