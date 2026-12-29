"""
Bodies as they are in the game's files, side by side, in their own pictures: a look at the shape, the seams and the bends in seconds, without the game.

    python3 -I tools/people/beside.py <id> [<id> ...] --out <file.png> [--from <dir>] [--yaws 0,45,90,180] [--bend] [--close x,y,z,span] [--drop degrees] [--size 420]
        [--clay] [--level 0]

Every row is a view, every column a person, each at the size they have in the game, standing on one line. `--from`: a try (body.py --out), for whoever is there; the others as shipped. `--bend`: arms
raised, elbows and knees bent, the head turned: where a weight is wrong it shows. `--close`: metres in the game, of the first person. `--clay`: the form alone. Of motion it says
nothing: `node tools/act_sheet.mjs <id>` shows an act.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'creatures')]

import numpy as np  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

import s7m  # noqa: E402

PEOPLE = HERE.parents[1] / 'public' / 'people'
SUN = np.array([-.42, .72, .55]) / np.linalg.norm([-.42, .72, .55])
BENT = {  # a joint: its turn about x, y and z, degrees (figures' own: x swings what hangs back)
    'torso': (14, 12, 0), 'head': (10, 38, 6), 'armR': (-78, 0, -12), 'elbowR': (-62, 30, 0), 'handR': (-25, 0, 0), 'armL': (-20, 0, 42), 'elbowL': (-105, 0, 0), 'legR': (-62, 0, 0),
    'kneeR': (70, 0, 0), 'legL': (18, 0, 0), 'kneeL': (22, 0, 0), 'hat': (4, 0, 5),
}


def turn(x, y, z):
    x, y, z = np.radians([x, y, z])
    X = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    Y = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    Z = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    return Y @ X @ Z


def posed(meta, lod, bend):
    """The points with the joints turned as `bend` says (a plain blend of matrices; the steps of an armhole are the shoulder's own share)."""
    bones, at = meta['bones'], np.array([b['at'] for b in meta['bones']])
    names = [b['name'] for b in bones]
    R, O = [], []
    for i, b in enumerate(bones):
        r = turn(*bend.get(b['name'], (0, 0, 0)))
        p = b['parent']
        if p < 0:
            R.append(r)
            O.append(at[i])
        else:
            R.append(R[p] @ r)
            O.append(O[p] + R[p] @ (at[i] - at[p]))
    for side in 'RL':
        arm, chest = names.index('arm' + side), names.index('torso')
        for k in (0.25, 0.5, 0.75):
            from scipy.spatial.transform import Rotation, Slerp
            R.append(Slerp([0, 1], Rotation.from_matrix([R[chest], R[arm]]))([k]).as_matrix()[0])
            O.append(O[arm])
            at = np.concatenate([at, at[arm][None]])
    R, O = np.array(R), np.array(O)
    out = np.zeros_like(lod['pos'])
    for j in range(4):
        i, w = lod['bi'][:, j], lod['bw'][:, j]
        out += w[:, None] * (O[i] + np.einsum('nab,nb->na', R[i], lod['pos'] - at[i]))
    return out


def sheet_of(meta, blob, folder):
    """The picture a body wears, v up, as one array."""
    if 'sheet' not in meta:
        page = meta['pages'][0]
        b = bytes(blob)
        colours = np.frombuffer(b, np.uint8, page['colours'] * 4, page['palette']).reshape(-1, 4)
        return colours[np.frombuffer(b, np.uint8, page['size'] ** 2, page['texels']).reshape(page['size'], -1)][..., :3]
    w, h = meta['sheet']['size']
    whole = Image.new('RGB', (w, h))
    for p in meta['sheet']['pieces']:
        name = f'{p["texture"]}.jpg'
        path = next(d / name for d in (folder / 'textures', PEOPLE / 'textures') if (d / name).exists())
        whole.paste(Image.open(path).convert('RGB').resize(tuple(p['size']), Image.LANCZOS), tuple(p['at']))
    return np.asarray(whole)


def draw(img, zbuf, P, T, UV, tex, view, centre, k, at, clay):
    """Triangles into a picture (H, W, 3), one side of them only, as the game draws them: a hole shows as one."""
    H, W = zbuf.shape
    yaw, drop = np.radians(view)
    look = -np.array([np.sin(yaw) * np.cos(drop), np.sin(drop), np.cos(yaw) * np.cos(drop)])
    right = np.array([np.cos(yaw), 0, -np.sin(yaw)])
    up = np.cross(right, look)
    fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    key = np.unique(np.round(P * 2e4).astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)
    vn = np.zeros((key.max() + 1, 3))
    for c in range(3):
        np.add.at(vn, key[T[:, c]], fn)
    N = (vn / np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12))[key]
    rel = P - centre
    sx, sy, sz = rel @ right * k + at[0], at[1] - rel @ up * k, rel @ look
    th, tw = tex.shape[:2]
    for i in np.flatnonzero(fn @ look < 0):
        t = T[i]
        x, y = sx[t], sy[t]
        x0, x1, y0, y1 = max(int(x.min()), 0), min(int(x.max()) + 1, W - 1), max(int(y.min()), 0), min(int(y.max()) + 1, H - 1)
        if x0 > x1 or y0 > y1:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if abs(area) < 1e-9:
            continue
        b1 = ((gx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (gy - y[0])) / area
        b2 = ((x[1] - x[0]) * (gy - y[0]) - (gx - x[0]) * (y[1] - y[0])) / area
        b0 = 1 - b1 - b2
        z = b0 * sz[t[0]] + b1 * sz[t[1]] + b2 * sz[t[2]]
        sub = zbuf[y0:y1 + 1, x0:x1 + 1]
        on = (b0 >= 0) & (b1 >= 0) & (b2 >= 0) & (z < sub)
        if not on.any():
            continue
        sub[on] = z[on]
        w = np.stack([b0[on], b1[on], b2[on]], 1)
        n = w @ N[t]
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        uv = w @ UV[t]
        col = np.full((len(w), 3), .62) if clay else tex[np.clip(((1 - uv[:, 1]) * th).astype(int), 0, th - 1), np.clip((uv[:, 0] * tw).astype(int), 0, tw - 1)] / 255
        img[y0:y1 + 1, x0:x1 + 1][on] = col * (.5 + .2 * n[:, 1] + .62 * np.clip(n @ SUN, 0, 1))[:, None]


def read(name, folder, level):
    path = folder / f'{name}.s7m' if (folder / f'{name}.s7m').exists() else PEOPLE / f'{name}.s7m'
    meta, blob = s7m.unpack(path.read_bytes())
    lod = s7m.lod(meta, blob, level)
    n = meta['lods'][level]['verts']
    lod['uv'] = np.frombuffer(bytes(blob), '<u2', n * 2, meta['lods'][level]['uv']).reshape(n, 2) / 65535
    return meta, lod, sheet_of(meta, blob, folder)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('people', nargs='+')
    ap.add_argument('--out', required=True)
    ap.add_argument('--from', dest='folder', type=Path, default=PEOPLE)
    ap.add_argument('--yaws', default='0,45,90,180')
    ap.add_argument('--drop', type=float, default=8)
    ap.add_argument('--bend', action='store_true')
    ap.add_argument('--close')
    ap.add_argument('--size', type=int, default=420)
    ap.add_argument('--clay', action='store_true')
    ap.add_argument('--level', type=int, default=0)
    ap.add_argument('--gain', type=float, default=1)
    a = ap.parse_args()
    bound = json.loads((HERE / 'build' / 'bind.json').read_text()) if (HERE / 'build' / 'bind.json').exists() else {}
    yaws = [float(v) for v in a.yaws.split(',')]
    over, S = 2, a.size * 2
    whole = Image.new('RGB', (a.size * len(yaws), a.size * len(a.people)))
    x, y, z, span = [float(v) for v in a.close.split(',')] if a.close else (0, 0.97, 0, 2.15)
    for r, name in enumerate(a.people):
        meta, lod, tex = read(name, a.folder, a.level)
        P = posed(meta, lod, BENT if a.bend else {}) * np.array(bound.get(name, {}).get('scale', (1, 1, 1)))
        for c, yaw in enumerate(yaws):
            img, zbuf = np.zeros((S, S, 3)) + (.23, .25, .27), np.full((S, S), np.inf)
            draw(img, zbuf, P, lod['tris'], lod['uv'], tex, (yaw, a.drop), np.array([x, y, z]), S / span, (S / 2, S / 2), a.clay)
            tile = Image.fromarray((np.clip(img * a.gain, 0, 1) * 255).astype(np.uint8)).resize((S // over, S // over), Image.LANCZOS)
            ImageDraw.Draw(tile).text((4, 4), f'{name} {yaw:.0f}', fill=(230, 220, 180))
            whole.paste(tile, (c * a.size, r * a.size))
    whole.save(a.out)


if __name__ == '__main__':
    main()
