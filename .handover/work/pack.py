"""python3 -I pack.py <asset> [...]: the pictures a judge reads of a model, unlit, old above new, into packs/: <asset>_<skin>_body.png (front, left, back,
right), _head.png (the head near: ahead, a quarter round, from the side), _lods.png (the new one's three levels) and _orig.png (the generator's own bodies)."""
import os, sys
os.environ.setdefault('NUMBA_CACHE_DIR', '/tmp/claude-0/s/094454384426/scratchpad/work/numba')
S = '/tmp/claude-0/s/094454384426/scratchpad'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
from numba import njit
from PIL import Image, ImageDraw
from view import model, pages_of
import wear_sheet

@njit(cache=True)
def _fill(sx, sy, z, tris, uv, img, out, zb):
    H, W = img.shape[:2]; h, w = zb.shape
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
                out[y, x, 0], out[y, x, 1], out[y, x, 2] = img[i, j, 0], img[i, j, 1], img[i, j, 2]
                zb[y, x] = k

def mip(img, by):
    if by <= 1: return img
    H, W = img.shape[:2]
    return img[:H // by * by, :W // by * by].reshape(H // by, by, W // by, by, 3).mean((1, 3)).astype(np.float32)

def shot(P, T, UV, img, yaw, size, centre, half, dens):
    """A view of the model turned by `yaw` degrees: `size` (w, h) pixels about `centre`, `half` metres from it to the picture's top."""
    a = np.radians(yaw); c, s = np.cos(a), np.sin(a); q = P - centre
    x, z = q[:, 0] * c - q[:, 2] * s, q[:, 0] * s + q[:, 2] * c
    w, h = size; k = h / (2 * half)
    out, zb = np.full((h, w, 3), 58, np.float32), np.full((h, w), -1e9)
    _fill(x * k + w / 2, h / 2 - q[:, 1] * k, z, T.astype(np.int64), UV.astype(np.float64), mip(img, max(1, int(round(dens / k)))), out, zb)
    return np.clip(out, 0, 255).astype(np.uint8)

def loaded(path, k, skin):
    meta, blob, l = model(path, k)
    img = pages_of(meta, blob, skin)[..., :3].astype(np.float32)
    P, T, UV = l['pos'], l['tris'].astype(int), l['uv'][l['tris'].astype(int)]
    return meta, P, T, UV, img, density(P, T, UV, img)

def density(P, T, UV, img):
    A = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1).sum()
    e, g = UV[:, 1] - UV[:, 0], UV[:, 2] - UV[:, 0]
    return float(np.sqrt(np.abs(e[:, 0] * g[:, 1] - e[:, 1] * g[:, 0]).sum() * img.shape[0] * img.shape[1] / max(A, 1e-9)))

def save(rows, name, words):
    w = max(sum(c.shape[1] for c in r) for r in rows)
    im = Image.fromarray(np.concatenate([np.pad(np.concatenate(r, 1), ((0, 4), (0, w - sum(c.shape[1] for c in r)), (0, 0)), constant_values=20) for r in rows], 0))
    d, y = ImageDraw.Draw(im), 0
    for r, t in zip(rows, words): d.text((6, y + 4), t, fill=(255, 255, 0)); y += r[0].shape[0] + 4
    im.save(f'{S}/packs/{name}.png')

def head(meta, P):
    at = {a['name']: np.array(a['at']) for a in meta.get('anchors', [])}
    H = meta['height']
    eyes = [v for k, v in at.items() if k.lower().startswith('eye')]
    if len(eyes) >= 2:
        eyes = np.array(eyes); wide = np.ptp(eyes, 0).max(); return eyes.mean(0) - [0, 0.02 * H, 0], max(0.085 * H, 0.85 * wide)
    for k in ('eye', 'muzzle', 'mouth', 'crown', 'brow'):
        if k in at: return at[k], 0.14 * H
    top = P[P[:, 1] > P[:, 1].min() + 0.8 * np.ptp(P[:, 1])]
    return top.mean(0), 0.14 * H

def pack(name, skins=None):
    old, new = f'{S}/bare/{name}.s7m', f'{S}/worn/{name}.s7m'
    if name == 'elder_thing': old = f'{S}/work/elder_thing_old.s7m'
    first = loaded(new, 0, 'base'); meta = first[0]
    skins = skins or [p['name'] for p in meta['pages'] if p['name'] != 'veils']
    for skin in skins:
        both = [loaded(f, 0, skin) for f in (old, new)]
        rows, near = [], []
        lo, hi = np.min([m[1].min(0) for m in both], 0), np.max([m[1].max(0) for m in both], 0); mid = (lo + hi) / 2
        half = 0.52 * (hi[1] - lo[1]); aside = {0: 0, 90: 2, 180: 0, 270: 2}
        for m in both:
            h = 520; views = []
            for yaw, axis in aside.items():
                wide = 0.52 * (hi[axis] - lo[axis]); w = int(h * wide / half); f = half
                if w > 620: f = half * w / 620; w = 620
                views.append(shot(m[1], m[2], m[3], m[4], yaw, (max(w, 120), h), mid, f, m[5]))
            rows.append(views)
            c, r = head(meta, first[1])
            near.append([shot(m[1], m[2], m[3], m[4], yaw, (560, 560), c, r, m[5]) for yaw in (0, 35, 90)])
        eyes = [np.array(k['at']) for k in meta.get('anchors', []) if k['name'].lower().startswith('eye')]
        if eyes:  # where the file says the eyes are, marked on a small copy of the new one
            small = [shot(m[1], m[2], m[3], m[4], yaw, (310, 310), c, r, m[5]) for yaw in (0, 35, 90)]
            for img, yaw in zip(small, (0, 35, 90)):
                cs, sn = np.cos(np.radians(yaw)), np.sin(np.radians(yaw))
                for e in np.array(eyes) - c:
                    x, y = int(-(e[0] * cs - e[2] * sn) * 155 / r + 155), int(155 - e[1] * 155 / r)
                    for d in range(3, 9):
                        for i, j in ((y + d, x), (y - d, x), (y, x + d), (y, x - d)):
                            if 0 <= i < 310 and 0 <= j < 310: img[i, j] = (0, 255, 255)
            near.append(small)
        save(rows, f'{name}_{skin}_body', ('OLD', 'NEW')); save(near, f'{name}_{skin}_head', ('OLD', 'NEW', 'NEW, the eye anchors marked'))
    views = []
    for k in range(len(meta['lods'])):
        m = loaded(new, k, skins[0]); w = int(min(420, 400 * (hi[0] - lo[0]) / (hi[1] - lo[1]))); f = max(half, 0.52 * (hi[0] - lo[0]) * 400 / max(w, 160))
        views += [shot(m[1], m[2], m[3], m[4], yaw, (max(w, 160), 400), mid, f, m[5]) for yaw in (0, 180)]
    save([views], f'{name}_lods', ('NEW: level 0 front, back | level 1 | level 2',))
    names = []
    for p in meta['sheet']['pieces']:
        n = p['texture']
        while n and not os.path.exists(f'{wear_sheet.HERE}/build/{n}/body.npz'): n = n.rpartition('_')[0]
        if n and n not in names: names.append(n)
    cells = []
    for n in names[:8]:
        z = np.load(f'{wear_sheet.HERE}/build/{n}/body.npz')
        P, T, UV = z['P'].astype(float), z['T'].astype(int), z['UV'].astype(float)
        img = np.asarray(Image.open(wear_sheet.downloaded(n)).convert('RGB'), np.float32); lo, hi = P.min(0), P.max(0); half = 0.52 * max(hi[1] - lo[1], hi[0] - lo[0], hi[2] - lo[2])
        d = density(P, T, UV, img)
        cells.append([np.concatenate([shot(P, T, UV, img, yaw, (420, 420), (lo + hi) / 2, half, d) for yaw in (0, 90, 180)], 1)])
    if cells: save([[c[0]] for c in cells], f'{name}_orig', names[:8])

if __name__ == '__main__':
    for n in sys.argv[1:]: pack(n); print('packed', n, flush=True)
