"""the gnoph-keh's generated body, posed as a clip's frames have it, in its own picture: gk_pose.py out.png <clip>:<f>,<f> yaw@pitch,... cx,cy,cz,half [h] [weights: over a bone,bone]
A row a frame, a column a view. With a last argument 'w:<bone>[+<bone>]' it paints that weight instead (blue 0, red 1)."""
import sys, os, time
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [R, R + '/creatures', S + '/work']
import numpy as np, bpy  # noqa
from PIL import Image, ImageDraw
import gnoph_keh as mod, gnoph_keh_body as m, wear_sheet, keykit
from faithful import draw
t0 = time.time(); b = m.made(); sk = mod.skeleton()
import hashlib; key = hashlib.md5(open(m.__file__, 'rb').read() + repr(mod.J).encode()).hexdigest()[:12]; kept = f'{S}/work/gk_w_{key}.npy'
if os.path.exists(kept): w = np.load(kept)
else:
    w = sk.dense().astype(np.float32); np.save(kept, w)
order = np.argsort(-w, 1)[:, :4]; top = np.take_along_axis(w, order, 1); top[top < 0.02] = 0; top /= top.sum(1, keepdims=True)
print('weights', round(time.time() - t0, 1), 's')
im = wear_sheet.original('gnoph_keh')[..., :3]
clips = {}
rows = []
want = [a for a in sys.argv[2].split('/')]
views = [(float(a), float(c)) for a, c in (v.split('@') for v in sys.argv[3].split(','))]; cx, cy, cz, half = [float(v) for v in sys.argv[4].split(',')]
h = int(sys.argv[5]) if len(sys.argv) > 5 else 500; sc = h / (2 * half)
paint = None
UV = b.UV
if len(sys.argv) > 6 and sys.argv[6].startswith('w:'):
    v = w[:, [sk.index(n) for n in sys.argv[6][2:].split('+')]].sum(1)
    ramp = np.stack([np.linspace(40, 255, 256), 120 - np.abs(np.linspace(-120, 120, 256)), np.linspace(255, 40, 256)], 1).astype(np.uint8)
    im = np.repeat(ramp[None], 8, 0); UV = np.stack([v[b.T] * 0.99 + 0.002, np.full(b.T.shape, 0.5)], 2)
allclips = {c.name: c for c in mod.clips(sk)}
for one in want:
    name, _, fs = one.partition(':')
    rot, pos, notes = keykit.solve_clip(mod, sk, allclips[name])
    for f in [int(x) for x in fs.split(',')]:
        mats = sk.skin_matrices({n: rot[f, j] for j, n in enumerate(sk.names)}, {n: pos[f, j] for j, n in enumerate(sk.names)}, None)
        p = sk.skin(b.P, order, top, mats); row = []
        for yaw, pitch in views:
            a, e = np.radians(yaw), np.radians(pitch); ahead = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]); right = np.array([np.cos(a), 0, -np.sin(a)]); up = np.cross(ahead, right)
            q = p - [cx, cy, cz]; X, Y, Z = q @ right * sc + h / 2, h / 2 - q @ up * sc, q @ ahead
            col, zb, wh = np.full((h, h, 3), 60, np.float32), np.full((h, h), -1e9), np.full((h, h), -1, np.int64)
            draw(X[b.T], Y[b.T], Z[b.T], UV, im, col, zb, wh, 0, 0, 0)
            pic = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(pic)
            d.text((4, 4), f'{name} {f}', fill=(255, 255, 0)); row.append(np.asarray(pic))
        rows.append(np.concatenate(row, 1))
Image.fromarray(np.concatenate(rows, 0)).save(sys.argv[1]); print('done', round(time.time() - t0, 1), 's')
