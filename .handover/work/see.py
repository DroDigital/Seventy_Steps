"""python3 -I see.py <out.png> [--views front,q,left,back,right,ql or degrees] [--box x0,x1,y0,y1] [--h 700] [--cols 6] [--night] [--marks] <thing> [<thing> ...]

Unlit pictures of bodies, side by side: a row a thing, a view a column. Seconds. As the game sees them: from ahead ('front', 0 degrees) the creature's own LEFT (+x)
is on the picture's RIGHT; 'left' looks at its left side, 'q' is a quarter round toward its left, 'ql' toward its right.
A thing is
  orig:<piece>          a generator's own body in the picture that came with it (tools/creatures/build/<piece>)
  mend:<piece>          the same body in that picture as mends/<creature>.py mends it now (nothing is written: the quickest way to try a mend)
  <asset>[:<skin>]      the dressed creature, $S/worn/<asset>.s7m, with the pictures now in public/creatures/textures (so a mend that was written by
                        `wear_retouch.py <piece>` shows on it at once, without dressing it again)
  old:<asset>[:<skin>]  the creature as the game had it before (the baked page)
  <path>.s7m[:<skin>]   any other model file
--box: what of it is shown, as shares of its height: x across the picture (its left positive in the front view), y up; without it the whole body.
--night: what the game's light would leave of it in the dark: all but what is lit of itself goes nearly black. --marks: its eye anchors as small crosses."""
import os, sys
os.environ.setdefault('NUMBA_CACHE_DIR', '/tmp/claude-0/s/094454384426/scratchpad/work/numba')
S = '/tmp/claude-0/s/094454384426/scratchpad'
R = '/home/user/Seventy_Steps/tools/creatures'
sys.path[:0] = [S + '/work', R, R + '/creatures']
import argparse
import numpy as np
from numba import njit
from PIL import Image, ImageDraw

YAW = {'front': 0, 'q': 38, 'left': 90, 'back': 180, 'right': -90, 'ql': -38}

@njit(cache=True)
def fill(sx, sy, z, tris, uv, img, out, zb):
    H, W, C = img.shape; h, w = zb.shape
    for t in range(len(tris)):
        a, b, d = tris[t, 0], tris[t, 1], tris[t, 2]
        ar = (sx[b] - sx[a]) * (sy[d] - sy[a]) - (sx[d] - sx[a]) * (sy[b] - sy[a])
        if abs(ar) < 1e-9: continue
        x0, x1 = max(int(min(sx[a], sx[b], sx[d])), 0), min(int(max(sx[a], sx[b], sx[d])) + 1, w - 1)
        y0, y1 = max(int(min(sy[a], sy[b], sy[d])), 0), min(int(max(sy[a], sy[b], sy[d])) + 1, h - 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px, py = x + .5, y + .5
                p = ((sx[b] - px) * (sy[d] - py) - (sx[d] - px) * (sy[b] - py)) / ar
                q = ((sx[d] - px) * (sy[a] - py) - (sx[a] - px) * (sy[d] - py)) / ar
                r = 1 - p - q
                if p < 0 or q < 0 or r < 0: continue
                k = p * z[a] + q * z[b] + r * z[d]
                if k <= zb[y, x]: continue
                u = p * uv[t, 0, 0] + q * uv[t, 1, 0] + r * uv[t, 2, 0]; v = p * uv[t, 0, 1] + q * uv[t, 1, 1] + r * uv[t, 2, 1]
                i, j = min(max(int((1 - v) * H), 0), H - 1), min(max(int(u * W), 0), W - 1)
                for c in range(C): out[y, x, c] = img[i, j, c]
                zb[y, x] = k

def mip(img, by):
    if by <= 1: return img
    H, W, C = img.shape
    return img[:H // by * by, :W // by * by].reshape(H // by, by, W // by, by, C).mean((1, 3)).astype(np.float32)

def thing(name):
    """(points, triangles, their corners' uv, the picture with how far it is lit, its eyes' anchors, its height)"""
    kind, _, piece = name.partition(':')
    if kind in ('orig', 'mend'):
        import wear_sheet
        d = np.load(f'{R}/build/{wear_sheet.wear_retouch.source_of(piece)}/body.npz')
        P, T, UV = d['P'].astype(float), d['T'].astype(np.int64), d['UV'].astype(float)
        UV = UV[T] if len(UV) != len(T) or UV.ndim == 2 else UV
        img = np.asarray(Image.open(wear_sheet.downloaded(piece)).convert('RGB')) if kind == 'orig' else wear_sheet.original(piece)
        P = P - [0, P[:, 1].min(), 0]
        return P, T, UV, np.concatenate([img, np.zeros((*img.shape[:2], 1), np.uint8)], -1).astype(np.float32), [], float(P[:, 1].max())
    from view import model, pages_of
    if kind == 'old': name = piece
    path, _, skin = (name if '.s7m' in name else name + ':base' if ':' not in name else name).partition(':')
    if '.s7m' not in path: path = f'{S}/{"bare" if kind == "old" else "worn"}/{path}.s7m'
    if kind == 'old' and os.path.basename(path) == 'elder_thing.s7m': path = f'{S}/work/elder_thing_old.s7m'
    meta, blob, l = model(path, int(os.environ.get('LOD', '0')))
    img = pages_of(meta, blob, skin or 'base').astype(np.float32); T = l['tris'].astype(np.int64)
    return l['pos'].astype(float), T, l['uv'][T].astype(float), img, [a for a in meta.get('anchors', []) if a['name'].lower().startswith('eye')], meta['height']

def shot(P, T, UV, img, yaw, box, h, marks, height, night):
    a = np.radians(yaw); c, s = np.cos(a), np.sin(a)
    turn = lambda q: (q[:, 0] * c - q[:, 2] * s, q[:, 1], q[:, 0] * s + q[:, 2] * c)
    x, y, z = turn(P)
    if box is None:
        m = 0.02 * height; box = (x.min() - m, x.max() + m, y.min() - m, y.max() + m)
    else: box = tuple(v * height for v in box)
    k = h / (box[3] - box[2]); w = max(int((box[1] - box[0]) * k), 8)
    A = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1).sum()
    e, g = UV[:, 1] - UV[:, 0], UV[:, 2] - UV[:, 0]
    dens = float(np.sqrt(np.abs(e[:, 0] * g[:, 1] - e[:, 1] * g[:, 0]).sum() * img.shape[0] * img.shape[1] / max(A, 1e-9)))
    out, zb = np.full((h, w, 4), 58, np.float32), np.full((h, w), -1e9); out[..., 3] = 0
    fill((x - box[0]) * k, (box[3] - y) * k, z, T, UV, mip(img, max(1, int(round(dens / k)))), out, zb)
    rgb = out[..., :3]
    if night:
        lit = out[..., 3:] / 255; on = (zb > -1e8)[..., None]
        rgb = np.where(on, rgb * 0.10 * (1 - lit) + rgb * 1.15 * lit, 8)
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    if marks:
        dr = ImageDraw.Draw(im)
        for m in marks:
            mx, my, mz = turn(np.array([m['at']], float)); px, py = (mx[0] - box[0]) * k, (box[3] - my[0]) * k
            dr.line([px - 5, py, px + 5, py], fill=(255, 0, 255)); dr.line([px, py - 5, px, py + 5], fill=(255, 0, 255)); dr.text((px + 7, py - 6), m['name'], fill=(255, 0, 255))
    return im

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('things', nargs='+'); ap.add_argument('--views', default='front,back'); ap.add_argument('--box'); ap.add_argument('--h', type=int, default=700)
    ap.add_argument('--night', action='store_true'); ap.add_argument('--marks', action='store_true')
    argv = [('--box=' + sys.argv[i + 1]) if v == '--box' else v for i, v in enumerate(sys.argv) if i and not (sys.argv[i - 1] == '--box')]
    a = ap.parse_args(argv); rows = []
    for n in a.things:
        P, T, UV, img, marks, height = thing(n); ims = []
        for v in a.views.split(','):
            ims.append(shot(P, T, UV, img, YAW[v] if v in YAW else float(v), a.box and [float(q) for q in a.box.split(',')], a.h, a.marks and marks, height, a.night))
        r = Image.new('RGB', (sum(i.width + 6 for i in ims), a.h + 16)); x = 0
        for i in ims: r.paste(i, (x, 16)); x += i.width + 6
        ImageDraw.Draw(r).text((3, 2), n, fill=(255, 255, 0)); rows.append(r)
    if len(rows) > 1 and sum(r.width for r in rows) <= 2400:  # (few and narrow: beside one another)
        im = Image.new('RGB', (sum(r.width for r in rows), rows[0].height)); x = 0
        for r in rows: im.paste(r, (x, 0)); x += r.width
    else:
        im = Image.new('RGB', (max(r.width for r in rows), sum(r.height for r in rows))); y = 0
        for r in rows: im.paste(r, (0, y)); y += r.height
    im.save(a.out); print(a.out, im.size)
try:
    print(open('/tmp/claude-0/s/094454384426/scratchpad/work/notice.txt').read(), end='')
except OSError:
    pass
