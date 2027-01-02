"""His body given the picture the generator made of him, as it was made (the author, 2026-12-27: "Also improve the player characters' and NPC textures as well"; docs/PLAYER.md, "The body"):
the step `dress` of build.py.

His body is not the generator's all over: the skirt of his coat, the ends of his sleeves, his thighs, his hands and what he carries were made for the game. What is the generator's own
surface wears its picture as the creatures do (tools/creatures/wear.py): cut along the edges of its unwrap, texel for texel. What was made to go on from it wears the picture of what it goes
on from: the two cloths of his skirt that of the skirt they were unrolled from, a cuff that of the sleeve it is turned back from, a thigh that of the trouser leg below it. And what he has no
likeness of (his gloves, the lining, the strap and the bag, the holster, the brass) is painted by surface.py, in the colours of the generator's leathers and with the grain of its own.
His forms and his sheen stay on the page they were made for: the file says beside each corner where it lay there.
"""
import os
import sys

import numpy as np

import bindpose as R
import build
import skirt
import studio
import surface

NAME = 'investigator'
PEOPLE = os.path.join(build.HERE, '..', '..', '..', 'public', 'people')
PIXEL = (0.0045, 0.034, 0.072)  # metres a pixel of the game covers where each level is seen from the nearest: the camera behind his shoulder
APART = 0.005  # metres between the places by which a cloth is told where on the picture it came from
SLEEVE_FROM = 0.500  # metres down the arm from which a sleeve is asked by `cuff` (the generator's own to `rim`, turned back on itself from there)
TOP = 0.578, 0.600, 0.85  # the trouser legs: from what height they are asked by `thigh`, where the generator's end, and how fast the picture runs back down
HEM = 0.700  # below this the skirt's picture is drawn out or in, till its hem lies on the made one
GRAIN = ((1130, 575, 1400, 815), 0.9)  # the clean of his coat's back on the picture (x and y from, x and y to), whose grain is laid on all he wears of leather, and how strongly
GRAINED = ('glove', 'tan', 'case')
FELT = {'lining': 0.25, 'wool': 0.6}  # and how much of it on these


# ---- the generator's figure ------------------------------------------------------------------------------------------------------------------------------

def unwelded(T, uv):
    """studio.py makes the points along the unwrap's seams one: numbered here as the unwrap has them again, one to every place. (Which point each is, the triangles.)"""
    key = np.column_stack([T.reshape(-1, 1), np.round(uv.reshape(-1, 2) * (1 << 20))]).astype(np.int64)
    _, first, of = np.unique(key, axis=0, return_index=True, return_inverse=True)
    return T.reshape(-1)[first], of.reshape(-1, 3)


def original(s, keep):
    """Some of the generated figure's triangles where they lie in the bind, as a thing whose picture can be worn."""
    from wear_source import Source
    point, T = unwelded(s.T[keep], s.UV[keep])
    return Source(NAME, s.B[point], T, s.UV[keep])


# ---- what goes on from it ----------------------------------------------------------------------------------------------------------------------------------

def strewn(P, N, T, *more):
    """Places strewn evenly over triangles, about `APART` from one another: where each is, the way it faces, and what `more` has there."""
    long = np.linalg.norm(P[T] - P[np.roll(T, -1, 1)], axis=2).max(1)
    many = np.clip(np.ceil(long / APART).astype(int), 1, 16)
    tri, share = [], []
    for n in np.unique(many):
        i, j = np.array([(a, b) for a in range(n) for b in range(n - a)]).T
        w = np.stack([i, j, n - 1 - i - j], 1) / n + 1 / (3 * n)
        on = np.flatnonzero(many == n)
        tri.append(np.repeat(on, len(w)))
        share.append(np.tile(w, (len(on), 1)))
    tri, share = np.concatenate(tri), np.concatenate(share)
    out = [np.einsum('nk,nkd->nd', share, v[T[tri]]) for v in (P, N, *more)]
    out[1] /= np.maximum(np.linalg.norm(out[1], axis=1, keepdims=True), 1e-9)
    return out


def carried(source, P, N, raw):
    from wear_source import Carried
    ok = np.isfinite(raw).all(1)
    return Carried(source, P[ok], N[ok], raw[ok])


def rim(s, rays, side, angles):
    """How far down the arm the sleeve's own cloth goes at each bearing about it: to where the glove's colour begins, or the hand where the cloth ends over it."""
    m = R.bind()['arm' + side]
    down = np.arange(0.480, 0.600, 0.002)
    a, d = (v.ravel() for v in np.meshgrid(angles, down, indexing='ij'))
    at, colour = around(rays, m, a, d)
    q = R.unplace(m, at)
    r = np.hypot(q[:, 0], q[:, 2]).reshape(len(angles), -1)
    red = (colour[:, 0] > 1.32 * colour[:, 1]).reshape(len(angles), -1)
    gone = np.isnan(r) | red | (r < np.nanmedian(r[:, :8], axis=1, keepdims=True) - 0.010)
    end = np.array([down[np.argmax(g)] if g.any() else down[-1] for g in gone])
    end = np.min([np.roll(end, k) for k in range(-3, 4)], axis=0)
    return np.convolve(np.r_[end[-6:], end, end[:6]], np.ones(13) / 13, 'valid') - 0.007


def around(rays, m, angle, down):
    """Where the figure's outside is about an arm, at bearings about it and so far down it; and its colour there."""
    out = np.stack([np.sin(angle), np.zeros(len(angle)), np.cos(angle)], 1)
    at, tri = rays.cast(R.place(m, out * 0.11 - np.stack([np.zeros(len(down)), down, np.zeros(len(down))], 1)), -out @ m[:3, :3].T, 0.11)
    return at, rays.look(at, tri)[1]


def cuff(s, source, lod, side):
    """The end of a sleeve: the generator's own to its rim, and from there the sleeve again, turned back, over the lip and up the inside."""
    import pieces
    import ray
    rays, m = ray.Ground(s, s.coat), R.bind()['arm' + side]
    P, N, _ = strewn(lod['pos'], lod['nrm'], lod['tris'][ends(lod, 'upper') == side], lod['pos'])
    q, n = R.unplace(m, P), N @ m[:3, :3]
    angle, down = np.arctan2(q[:, 0], q[:, 2]), -q[:, 1]
    turned = (q[:, 0] * n[:, 0] + q[:, 2] * n[:, 2] < 0) & (down > SLEEVE_FROM - 0.03)
    far = np.where(turned, 2 * pieces.SLEEVE - down, down)
    about = np.linspace(-np.pi, np.pi, 72, endpoint=False)
    to = np.interp(angle, about, rim(s, rays, side, about), period=2 * np.pi)
    return carried(source, P, N, around(rays, m, angle, np.where(far > to, 2 * to - far, far))[0])


def thigh(s, source, lod, side):
    """What was made of a leg above the generator's: its trousers again from where they end, run back down."""
    import ray
    leg = s.legR if side == 'R' else s.legL
    rays = ray.Ground(s, leg)
    P, N, _ = strewn(lod['pos'], lod['nrm'], lod['tris'][ends(lod, 'leg') == side], lod['pos'])
    y = np.where(P[:, 1] > TOP[1], TOP[1] - (P[:, 1] - TOP[1]) * TOP[2], P[:, 1])

    def middle(points, heights):  # (of a leg at each height: where its outline's box has it)
        at = np.arange(0.26, 0.98, 0.02)
        box = [points[np.abs(points[:, 1] - h) < 0.02] for h in at]
        c = np.array([(b.min(0) + b.max(0))[[0, 2]] / 2 if len(b) else (np.nan, np.nan) for b in box])
        ok = np.isfinite(c[:, 0])
        return np.stack([np.interp(heights, at[ok], c[ok, i]) for i in (0, 1)], 1)
    off = P[:, [0, 2]] - middle(P, P[:, 1])
    out = np.stack([off[:, 0], np.zeros(len(P)), off[:, 1]], 1) / np.maximum(np.linalg.norm(off, axis=1), 1e-6)[:, None]
    c = middle(s.B[np.unique(s.T[leg])], y)
    at, _ = rays.cast(np.stack([c[:, 0], y, c[:, 1]], 1) + out * 0.18, -out, 0.18)
    return carried(source, P, N, at)


def fallen(un, th, y):
    """How high on the generator's skirt a height of the made one is: the same down to `HEM`, and from there so that hem lies on hem."""
    row = lambda f: un.at(np.repeat(f[None], un.ny, 0), th, np.full(len(th), 0.6))
    ours, theirs = row(un.hem), row(un.low) + 0.006
    return np.where(y < HEM, theirs + (y - ours) * (HEM - theirs) / (HEM - ours), y)


def skirts(source, un, side):
    """One of the skirt's two cloths, by what it was unrolled from."""
    c = skirt.Cloth(side, un)
    P, T, at, _ = c.outside()
    N = normals(P, T)
    P, N, at = strewn(P, N, T, at)
    return carried(source, P, N, un.at(un.hit, at[:, 0], fallen(un, *at.T)))


def bound(source, un, side):
    """And the edge that binds it: the picture of what lies next to it, run back in from the edge by the cloth's own thickness."""
    c = skirt.Cloth(side, un)
    P, T, at, page = c.binding()
    n = len(P) // 2
    front, back = c.rows - 1, n - c.rows  # (the way goes down the front, along the hem and up the back)
    k = np.tile(np.arange(n), 2)
    into = np.stack([np.where(k < front, 1.0, np.where(k > back, -1.0, 0.0)) / 0.25, np.where((k >= front) & (k <= back), 1.0, 0.0)], 1)
    P, N, at, page, into = strewn(P, normals(P, T), T, at, page, into)
    at = at + into * page[:, 1:]
    return carried(source, P, N, un.at(un.hit, at[:, 0], fallen(un, *at.T)))


def normals(P, T):
    import mesh_ops
    return mesh_ops.normals(P, T)


def ends(lod, piece):
    """Of the triangles of his coat (`upper`) those at the end of a sleeve, of his legs (`leg`) those at the top of one: 'R', 'L', or nothing, for each triangle."""
    T, mid = lod['tris'], lod['pos'][lod['tris']].mean(1)
    part, out = lod['part'][T[:, 0]], np.full(len(T), '')
    for side, sign in R.SIDES:
        if piece == 'upper':
            on = (part == build.PIECES.index('upper')) & (np.sign(mid[:, 0]) == sign) & (np.abs(mid[:, 0]) > 0.3)
            out[on & (-R.unplace(R.bind()['arm' + side], mid)[:, 1] > SLEEVE_FROM)] = side
        else:
            out[(part == build.PIECES.index('leg' + side)) & (mid[:, 1] > TOP[0])] = side
    return out


def body(s, un, lod, height):
    """All of him that wears the picture, and which of it each triangle of a level is of."""
    from wear_bodies import Body
    head, coat = original(s, s.head), original(s, s.coat)
    legs = {'R': original(s, s.legR), 'L': original(s, s.legL)}
    of = {'head': head, 'upper': coat, 'legR': legs['R'], 'legL': legs['L']}
    for side in 'RL':
        of |= {'cuff' + side: cuff(s, coat, lod, side), 'thigh' + side: thigh(s, legs[side], lod, side), 'skirt' + side: skirts(coat, un, side), 'hem' + side: bound(coat, un, side)}
    names = list(of)

    def parted(level):
        part = level['part'][level['tris'][:, 0]]
        out = np.array([names.index(n) if n in names else -2 for n in build.PIECES])[part]
        for piece, goes in (('upper', 'cuff'), ('leg', 'thigh')):
            for side in 'RL':
                out[ends(level, piece) == side] = names.index(goes + side)
        return out
    whole = Body(of.values(), height)
    whole.laid.parted = parted
    return whole


# ---- what he has no likeness of --------------------------------------------------------------------------------------------------------------------------------

class Painter:
    """What wear.py asks to have painted: his gloves, the lining, what he carries."""
    ID, ASKS, MATCHED = NAME, ('at',), True

    def __init__(self, s, per):
        x0, y0, x1, y1 = GRAIN[0]
        l = s.tex[y0:y1, x0:x1].astype(float) @ [0.30, 0.55, 0.15]
        from scipy.ndimage import gaussian_filter
        self.s, self.per = s, per
        self.grain = l / gaussian_filter(l, 48, mode='reflect')  # (its stains, a hand broad, are the coat's own)

    def paint(self, surf, kit, skin, mod, sk):
        x = surface.Texels(surf.lod, surf.size, self.s, surf)
        c = surface.coloured(x)
        much = np.zeros(len(x.pos))
        for name in (*GRAINED, *FELT):
            much[c.k == surface.KIND[name]] = FELT.get(name, GRAIN[1])
        return x.page(np.clip(c.col * (1 + (self.laid(x.pos, x.own) - 1) * much[:, None]), 0, 1)), np.zeros(x.mask.shape)

    def laid(self, P, N):
        """The grain laid on a form from its three sides, each as far as it faces it."""
        w = np.abs(N) ** 4
        w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        h, wide = self.grain.shape
        turn = lambda v, n: np.abs((v % (2 * (n - 1))) - (n - 1)).astype(int)  # (over its edge it runs back)
        at = lambda a, b: self.grain[turn(P[:, b] * self.per, h), turn(P[:, a] * self.per, wide)]
        return (at(2, 1) * w[:, 0] + at(0, 2) * w[:, 1] + at(0, 1) * w[:, 2])[:, None]


# ---- the file ---------------------------------------------------------------------------------------------------------------------------------------------------

def as_painted(levels, whole, size):
    """His colours laid where his forms' page has them, for the body he falls back on (tools/player/bake.py)."""
    from wear_anew import raster
    lod = levels[0][0]
    corner = lod['tris']
    tri, share = raster(np.stack([lod['was'][..., 0], 1 - lod['was'][..., 1]], -1)[corner] * size, (size, size))
    on = tri >= 0
    uv = np.einsum('nk,nkd->nd', share[on], lod['uv'][corner[tri[on]]])
    with np.load(os.path.join(build.OUT, 'pages.npz')) as z:
        out = z['palette'][z['texels']][..., :3].copy()
    h, w = whole.shape[:2]
    out[on] = whole[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3]
    return out


def dress(lods, out):
    """public/people/investigator.s7m: the file packed.py made, its mesh cut for the picture and its page the picture itself."""
    import json

    import ray
    import s7m
    import wear
    import wear_sheet
    sys.path.append(os.path.join(build.HERE, '..', '..', 'people'))  # (after this folder's own: some names are in both)
    from mend import mended
    s = studio.load()
    un = skirt.Unrolled(ray.Ground(s, s.coat, 'drawn'))
    path = os.path.join(out, f'{NAME}.jpg')
    with open(path, 'wb') as f:
        f.write(mended(NAME, s.S, s.T, s.UV, s.tex, s.picture))
    wear_sheet.ELSEWHERE[NAME], wear_sheet.TEXTURES = path, os.path.join(PEOPLE, 'textures')
    was = open(os.path.join(out, f'{NAME}.s7m'), 'rb').read()
    meta, blob = s7m.unpack(was)
    him = body(s, un, lods[0], meta['height'])
    paints = Painter(s, him.laid.sources[1].per * wear_sheet.FULL)
    meta, blob, levels, whole, said = wear.fitted(NAME, meta, blob, him, ['base'], np.zeros(3), paints, None, PIXEL, lods, was=True)
    meta['sheet']['from'] = 'people'
    np.savez_compressed(os.path.join(out, 'worn.npz'), colour=as_painted(levels, whole['base'], meta['maps']['form']['size']))
    now = s7m.pack(meta, blob)
    with open(os.path.join(PEOPLE, f'{NAME}.s7m'), 'wb') as f:
        f.write(now)
    print(f'{NAME}: {said}; {len(was) // 1000} -> {len(now) // 1000} kB; meta {len(json.dumps(meta)) // 1000} kB')
