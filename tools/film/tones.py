"""
The colours a person's page had before it was brought down to the few a shipped body has (2027-01-02, asked for: "make them look less crude or underdeveloped"): 192 for a whole person, 256 for the
investigator. Five metres off that is paint; a hand's breadth from a film's lens a cheek is a map of flat countries with a border round each. What a texel was is not known any more, but it is known which
colours it can have been: all that lie nearer to the one it was given than to any other. Of all pages that would be brought down to the same one this is the smoothest, and smooth over the body and not over
the page, so that it has no seam where the page is cut. The game lays it under everything else it does to them in a film (src/render/film/tones.ts); the world has its people as they were.

    python3 -I tools/film/tones.py [--sheet <folder>] [who ...]        (needs numpy, scipy, Pillow; a page takes a minute)

Run it before tools/film/people.py, which makes what it leaves finer. `--sheet`: also the page itself, to be looked at.
"""

import argparse
import importlib.util
import os
import struct
import sys
import time
import zlib

import numpy as np
from PIL import Image
from scipy import ndimage, sparse
from scipy.sparse import linalg
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'public/film/people')
WHO = ['investigator', 'peaslee', 'willett', 'gilman', 'carter', 'curtis', 'dyer', 'morgan', 'wilmarth', 'zamacona']
MAGIC = b'TONE'

OVER = [(0.02, 1), (0.014, 2), (0.01, 2)]  # first broadly, over the body: metres, and how often
NEAR, AGAIN = 16, 36  # and then each with so many of those about it, also past a cut in the page, and so often
BACK = 0.004  # metres by which what lies back to back, as an ear and a brim do, is held apart for that
MOST = 40  # how many of its palette's nearest colours one is held against
LOOSE = 1.15  # ...and so far past the middle between two of them it may have been: the page was not brought down by this very rule
DRAWN = (7.5 / 255, 13.5 / 255)  # where much is drawn close together, a wrinkle, an eye, a lock, it stays as it was: by how much neighbours differ there in the mean (a border alone comes to less)

HEALED = {  # what was painted on somebody and is made anew in the films (the investigator's eyes: src/render/shaders/wetEyes.ts), or was a slip of the brush: places on the body, metres, and how far about each, filled with what lies round it
    'investigator': [((-0.050, 1.7365, 0.16), (0.035, 0.0125, 0.045)), ((0.036, 1.7385, 0.16), (0.034, 0.0135, 0.045)), ((0.051, 1.6725, 0.15), (0.015, 0.013, 0.05))],
}


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    its = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(its)
    return its


s7m = module('s7m', os.path.join(ROOT, 'tools/creatures/s7m.py'))


def body(who):
    """What their file says of itself, and its bytes."""
    meta, blob = s7m.unpack(open(os.path.join(ROOT, 'public/people', f'{who}.s7m'), 'rb').read())
    return meta, bytes(blob)


def page(meta, b):
    """Their palette (0..1), and which of its colours each texel is, its first row the one a shader has at its foot."""
    p = meta['pages'][0]
    size = p['size']
    palette = np.frombuffer(b, np.uint8, p['colours'] * 4, p['palette']).reshape(-1, 4)[:, :3].astype(np.float32) / 255
    return palette, np.frombuffer(b, np.uint8, size * size, p['texels']).reshape(size, size)[::-1]


def lies(meta, b, size):
    """Where on the body each texel lies, metres, and which way it looks there; and which texels are of it, with the two about each piece that a shader reads too."""
    l = meta['lods'][0]
    its = s7m.lod(meta, b, 0)
    pos, tris = its['pos'], its['tris']
    uv = np.frombuffer(b, '<u2', l['verts'] * 2, l['uv']).reshape(-1, 2) / 65535 * size - 0.5
    face = np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]])
    way = np.zeros_like(pos)
    for k in range(3):
        np.add.at(way, tris[:, k], face)
    way /= np.maximum(np.linalg.norm(way, axis=1, keepdims=True), 1e-12)
    at, look, held = np.zeros((size, size, 3), np.float32), np.zeros((size, size, 3), np.float32), np.zeros((size, size), bool)
    for t in tris:
        (x0, y0), (x1, y1), (x2, y2) = uv[t]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-9:
            continue
        a0, a1 = max(0, int(np.floor(min(x0, x1, x2)))), min(size - 1, int(np.ceil(max(x0, x1, x2))))
        b0, b1 = max(0, int(np.floor(min(y0, y1, y2)))), min(size - 1, int(np.ceil(max(y0, y1, y2))))
        x, y = np.meshgrid(np.arange(a0, a1 + 1), np.arange(b0, b1 + 1))
        v = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / area
        w = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / area
        u = 1 - v - w
        over = 0.5 * (abs(x1 - x0) + abs(y1 - y0) + abs(x2 - x0) + abs(y2 - y0)) / abs(area)  # (half a texel past its edges)
        ok = (u > -over) & (v > -over) & (w > -over)
        if not ok.any():
            continue
        share = np.stack([u[ok], v[ok], w[ok]], 1)
        at[y[ok], x[ok]] = share @ pos[t]
        look[y[ok], x[ok]] = share @ way[t]
        held[y[ok], x[ok]] = True
    far, near = ndimage.distance_transform_edt(~held, return_indices=True)
    return at[near[0], near[1]], look[near[0], near[1]], far < 2.5


def spread(x, at, look, by):
    """The mean of `x` about each place, as far about it as `by`, metres, over the body: what lies back to back is held apart by the way it looks."""
    cell = by / 1.5
    q = (at + look * 0.8 * by) / cell
    q -= q.min(0) - 4
    size = tuple((np.ceil(q.max(0)) + 5).astype(int))
    low = np.floor(q).astype(int)
    part = (q - low).astype(np.float32)
    corners = []
    for c in range(8):
        step = np.array([c & 1, c >> 1 & 1, c >> 2])
        share = np.prod(np.where(step, part, 1 - part), axis=1)
        corners.append((np.ravel_multi_index((low + step).T, size), share))
    where, shares = np.concatenate([c[0] for c in corners]), np.concatenate([c[1] for c in corners])

    def about(field):
        grid = np.bincount(where, np.tile(field, 8) * shares, int(np.prod(size))).reshape(size).astype(np.float32)
        return ndimage.map_coordinates(ndimage.gaussian_filter(grid, 1.5, truncate=2.6), q.T, order=1)

    whole = np.maximum(about(np.ones(len(x), np.float32)), 1e-6)
    return np.stack([about(x[:, k]) / whole for k in range(3)], 1)


def before(palette, texels, at, look, held):
    """The page as it was given, and as it was before."""
    used, of = np.unique(texels, return_inverse=True)
    colours = palette[used]
    given = colours[of.reshape(texels.shape)]
    apart = ((colours[:, None] - colours[None]) ** 2).sum(-1)
    near = np.argsort(apart, 1)[:, 1:MOST + 1]
    toward = colours[near] - colours[:, None]
    half = (toward ** 2).sum(-1) / 2 * LOOSE
    ys, xs = np.where(held)
    mine = of.reshape(texels.shape)[ys, xs]
    order = np.argsort(mine, kind='stable')
    ys, xs, mine = ys[order], xs[order], mine[order]
    cuts = np.searchsorted(mine, np.arange(len(colours) + 1))
    was, places, ways = given[ys, xs], at[ys, xs], look[ys, xs]

    def held_to(x):
        """Each as near to `x` as it can have been."""
        v = x - was
        for k in range(len(colours)):
            part = slice(cuts[k], cuts[k + 1])
            along = v[part] @ toward[k].T
            if len(along):
                v[part] *= np.minimum(1, np.where(along > 1e-9, half[k] / np.maximum(along, 1e-9), 9.0).min(1))[:, None]
        return was + v

    x = was
    for by, times in OVER:
        for _ in range(times):
            x = held_to(spread(x, places, ways, by))
    spots = places + ways * BACK
    far, who = cKDTree(spots).query(spots, NEAR, workers=2)
    share = np.exp(-0.5 * (far / (1.4 * np.median(far[:, 1]))) ** 2).astype(np.float32)
    share /= share.sum(1, keepdims=True)
    for _ in range(AGAIN):
        x = held_to(np.einsum('nk,nkc->nc', share, x[who], dtype=np.float32))
    out, one = given.copy(), held.astype(np.float32)
    out[ys, xs] = x
    beside = [np.abs(np.diff(given, axis=k)).max(-1) * np.minimum(*((one[1:], one[:-1]) if k == 0 else (one[:, 1:], one[:, :-1]))) for k in range(2)]
    drawn = (np.pad(beside[0], ((0, 1), (0, 0))) + np.pad(beside[1], ((0, 0), (0, 1)))) / 2
    drawn = ndimage.gaussian_filter(drawn, 1.5) / np.maximum(ndimage.gaussian_filter(one, 1.5), 1e-3)
    stays = np.clip((drawn - DRAWN[0]) / (DRAWN[1] - DRAWN[0]), 0, 1)[..., None]
    return given, np.where(held[..., None], out * (1 - stays) + given * stays, given)


def healed(x, at, look, held, places):
    """`x` with each of `places` filled from its edge, as evenly as it can be: no stroke is left in it, and no border round it."""
    for (centre, about) in places:
        off = np.sqrt((((at - np.array(centre, np.float32)) / np.array(about, np.float32)) ** 2).sum(-1))
        ys, xs = np.where(held & (off < 1.35) & (look[..., 2] > -0.2))
        spots, inside = at[ys, xs] + look[ys, xs] * BACK, off[ys, xs] < 1
        far, who = cKDTree(spots).query(spots, NEAR, workers=2)
        share = np.exp(-0.5 * (far / (1.4 * np.median(far[:, 1]))) ** 2)
        share /= share.sum(1, keepdims=True)
        n, mine = len(spots), np.where(inside)[0]
        flows = sparse.csr_matrix((share.ravel(), (np.repeat(np.arange(n), NEAR), who.ravel())), (n, n))
        rest, was = np.where(~inside)[0], x[ys, xs].astype(np.float64)
        solved = linalg.splu((sparse.identity(len(mine)) - flows[mine][:, mine]).tocsc())
        for k in range(3):
            was[mine, k] = solved.solve(flows[mine][:, rest] @ was[rest, k])
        x[ys, xs] = was
    return x


def write(path, x):
    """Three sheets, red and then how far green and blue are from it, each byte less the one before it in its row (and the first less the one under it); packed."""
    c = np.clip(np.round(x * 255), 0, 255).astype(np.uint8)
    sheets = np.stack([c[..., 0], c[..., 1] - c[..., 0], c[..., 2] - c[..., 1]])
    less = sheets.copy()
    less[:, :, 1:] -= sheets[:, :, :-1]
    less[:, 1:, 0] -= sheets[:, :-1, 0]
    packer = zlib.compressobj(9, zlib.DEFLATED, -15)
    with open(path, 'wb') as f:
        f.write(MAGIC + struct.pack('<I', x.shape[0]) + packer.compress(less.tobytes()) + packer.flush())


def read(path):
    """The page that `write` wrote, 0..1."""
    data = open(path, 'rb').read()
    assert data[:4] == MAGIC, 'no tones'
    size = struct.unpack('<I', data[4:8])[0]
    less = np.frombuffer(zlib.decompress(data[8:], -15), np.uint8).reshape(3, size, size).copy()
    less[:, :, 0] = np.cumsum(less[:, :, 0], 1, dtype=np.uint8)
    sheets = np.cumsum(less, 2, dtype=np.uint8)
    return np.cumsum(sheets, 0, dtype=np.uint8).transpose(1, 2, 0).astype(np.float32) / 255


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument('who', nargs='*')
    ask.add_argument('--sheet')
    a = ask.parse_args()
    for who in a.who or WHO:
        began = time.time()
        meta, b = body(who)
        palette, texels = page(meta, b)
        at, look, held = lies(meta, b, texels.shape[0])
        given, x = before(palette, texels, at, look, held)
        x = healed(x, at, look, held, HEALED.get(who, []))
        path = os.path.join(OUT, f'{who}.tones.bin')
        write(path, x)
        assert np.abs(read(path) - x).max() < 0.003, 'what was written is not what is read'
        if a.sheet:
            os.makedirs(a.sheet, exist_ok=True)
            Image.fromarray((np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(a.sheet, f'{who}.png'))
        off = np.abs(x - given)[held] * 255
        print(f'{who}: {os.path.getsize(path) / 1024:.0f} KB, {off.mean():.1f} of 255 in the mean and {off.max():.0f} at the most, {time.time() - began:.0f} s', flush=True)


if __name__ == '__main__':
    sys.exit(main())
