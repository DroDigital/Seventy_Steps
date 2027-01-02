"""Pictures of a model, unlit: python3 -I view.py <out.png> <file.s7m> [<file.s7m> ...] [--views front,back,left] [--h 700]
Each file is a row of views; a file with a sheet is drawn with its sheet as the game composes it."""
import sys, argparse
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np
from PIL import Image
import s7m, repaint, wear_sheet

def pages_of(meta, blob, skin='base'):
    b = bytes(blob)
    def pal(p, w, h): return np.frombuffer(b, np.uint8, p['colours'] * 4, p['palette']).reshape(-1, 4)[np.frombuffer(b, np.uint8, w * h, p['texels']).reshape(h, w)]
    if 'sheet' in meta:
        s = meta['sheet']
        import os as _os
        wear_sheet.TEXTURES = _os.environ.get('TEX') or '/home/user/Seventy_Steps/public/' + s.get('from', 'creatures') + '/textures'
        sh = wear_sheet.Sheet(tuple(s['size']), s['pieces'])
        for p in s['patches']: sh.patches.append({**p, 'rgba': pal(p, *p['size'])})
        for g in s.get('glows', []): sh.glows.append({**g, 'lit': np.frombuffer(b, np.uint8, g['cells'][0] * g['cells'][1], g['texels']).reshape(g['cells'][1], g['cells'][0])})
        return sh.composed(skin)
    turned = [i for i, p in enumerate(meta['pages']) if p['name'] == skin and skin != 'base']
    k = turned[0] if turned and skin not in meta.get('skins', {}) else meta.get('skins', {}).get(skin, meta.get('skins', {}).get('base', [0]))[0]
    p = meta['pages'][k]
    return pal(p, p['size'], p['size'])

def raster(lod, img, look, h, span=None, own=None):
    pos, tris, uv = lod['pos'], lod['tris'], lod['uv']
    yaw = {'front': 0.0, 'back': np.pi, 'left': np.pi / 2, 'right': -np.pi / 2, 'three': np.pi / 5}[look]
    c, s = np.cos(yaw), np.sin(yaw)
    x, z = pos[:, 0] * c - pos[:, 2] * s, pos[:, 0] * s + pos[:, 2] * c
    x = -x  # seen from ahead: its left on our right
    y = pos[:, 1]
    lo, hi = y.min(), y.max(); span = span or (hi - lo) * 1.04
    k = h / span
    cx = (x.min() + x.max()) / 2
    w = int(np.ceil((x.max() - x.min()) * k)) + 12
    sx, sy = (x - cx) * k + w / 2, h - (y - lo) * k - h * 0.02
    out = np.full((h, w, 3), 58, float); zb = np.full((h, w), -1e9)
    H, W = img.shape[:2]
    f = img[..., :3].astype(float)
    # mip by view scale
    a3 = np.abs(np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]])); 
    A = 0.5 * np.linalg.norm(np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]]), axis=1).sum()
    e, g = uv[tris[:, 1]] - uv[tris[:, 0]], uv[tris[:, 2]] - uv[tris[:, 0]]
    U = 0.5 * np.abs(e[:, 0] * g[:, 1] - e[:, 1] * g[:, 0]).sum() * W * H
    by = max(1, int(round(np.sqrt(U / A) / k)))
    if by > 1:
        f = f[:H // by * by, :W // by * by].reshape(H // by, by, W // by, by, 3).mean((1, 3)); H, W = f.shape[:2]
    for a, b, d in tris:
        ar = (sx[b] - sx[a]) * (sy[d] - sy[a]) - (sx[d] - sx[a]) * (sy[b] - sy[a])
        if abs(ar) < 1e-9: continue
        x0, x1 = max(int(min(sx[a], sx[b], sx[d])), 0), min(int(max(sx[a], sx[b], sx[d])) + 1, w - 1)
        y0, y1 = max(int(min(sy[a], sy[b], sy[d])), 0), min(int(max(sy[a], sy[b], sy[d])) + 1, h - 1)
        if x1 < x0 or y1 < y0: continue
        px, py = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        w0 = ((sx[b] - px) * (sy[d] - py) - (sx[d] - px) * (sy[b] - py)) / ar
        w1 = ((sx[d] - px) * (sy[a] - py) - (sx[a] - px) * (sy[d] - py)) / ar
        w2 = 1 - w0 - w1
        zz = w0 * z[a] + w1 * z[b] + w2 * z[d]
        box = (slice(y0, y1 + 1), slice(x0, x1 + 1))
        ok = (w0 >= 0) & (w1 >= 0) & (w2 >= 0) & (zz > zb[box])
        if not ok.any(): continue
        u = w0 * uv[a, 0] + w1 * uv[b, 0] + w2 * uv[d, 0]; v = w0 * uv[a, 1] + w1 * uv[b, 1] + w2 * uv[d, 1]
        col = f[np.clip(((1 - v) * H).astype(int), 0, H - 1), np.clip((u * W).astype(int), 0, W - 1)]
        out[box][ok] = col[ok]; zb[box][ok] = zz[ok]
    return np.clip(out, 0, 255).astype(np.uint8)

def model(path, k=0):
    meta, blob = s7m.unpack(open(path, 'rb').read())
    return meta, blob, repaint.level({**meta, 'lods': [meta['lods'][k]]}, blob, np.zeros(3))

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('files', nargs='+'); ap.add_argument('--views', default='front,back,left'); ap.add_argument('--h', type=int, default=700); ap.add_argument('--skin', default='base'); ap.add_argument('--lod', type=int, default=0)
    a = ap.parse_args()
    rows = []
    for f in a.files:
        meta, blob, lod = model(f, a.lod)
        img = pages_of(meta, blob, a.skin)
        rows.append([raster(lod, img, v, a.h) for v in a.views.split(',')])
    out = [np.concatenate(r, 1) for r in rows]
    if len(a.files) > 1 and len(a.views.split(',')) <= 3:  # old beside new, view by view
        out = [np.concatenate([np.concatenate([r[i] for r in rows], 1) for i in range(len(rows[0]))], 1)]
    w = max(o.shape[1] for o in out)
    Image.fromarray(np.concatenate([np.pad(o, ((0, 0), (0, w - o.shape[1]), (0, 0)), constant_values=30) for o in out], 0)).save(a.out)
