"""
The Whisperer in Akeley's Chair: its first body as generated, and its skin's weights (the sheet: docs/creature_models/whisperer.md).
Tripo AI made it from the sheet's first prompt (2026-12-14, `s12-whisperer-a1-2026-12-14`, the first generation kept): a man bolt
upright in a great wing-backed easy-chair, his head swathed in a vivid yellow scarf so that only the face shows, a cropped grizzled
beard and a grey moustache, a glassy stare, lean pale hands on his knees, a loose old gown to the floor and huge bandaged feet.
tripo_body.py brought the download to build/whisperer/body.npz unrigged, its face to +z (`--ahead x`). Here it is grown so that the
chair's back stands at GROWN (the man's crown then 1.3 m, the seat about 0.45 m: a man's size), and its points weighted to the
skeleton (whisperer.py) by the region each lies in: the chair, which never moves, on the root and its own pieces; the man's head, its
face, the arms and hands, the scarf's two ends, the gown's skirt, the feet and the trunk. The chair and the man are one mesh in many
pieces that keep to neither, so the regions are by place (the slices of the body: the chair's back inside face at z -0.27, its arms
at |x| 0.32 and out, the man inside them and before the seat's rail) and, where the two touch, by colour (the chair's leather is
redder and more saturated than the gown's grey-green). Its left is +x; it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo

GROWN = 1.37  # the chair's back as made (the hood's crown 1.30 m; the seat under the gown about 0.45 m; the arms' tops 0.69 m)
_BODY = []


def made(sk=None):
    """The body, grown (built once; `sk` unread: the second body's graft asks it of its skeleton). `chair`: the points that are the chair's, not the man's (the regions above)."""
    if not _BODY:
        b = tripo.Body('whisperer', GROWN)
        b.hue, b.sat = _hue_sat(b)
        b.chair = _chair(b.P, b.hue, b.sat)
        _BODY.append(b)
    return _BODY[0]


def _hue_sat(b):
    """Each point's hue (degrees) and saturation from the texture at its own corner (not the nearest triangle's: a point's own)."""
    col = np.zeros((len(b.P), 3))
    u = b.UV.reshape(len(b.T), 3, 2)
    h, w = b.tex.shape[:2]
    px = (np.clip(u[..., 0], 0, 1) * (w - 1)).astype(int)
    py = ((1 - np.clip(u[..., 1], 0, 1)) * (h - 1)).astype(int)
    col[b.T.reshape(-1)] = b.tex[py.reshape(-1), px.reshape(-1)] / 255.0
    b.rgb = col
    mx, mn = col.max(1), col.min(1)
    d = np.maximum(mx - mn, 1e-6)
    r, g, bl = col.T
    hue = np.where(mx == r, ((g - bl) / d) % 6, np.where(mx == g, (bl - r) / d + 2, (r - g) / d + 4)) * 60
    return hue, (mx - mn) / np.maximum(mx, 1e-6)


def yellow(b):
    """The scarf's points: its vivid yellow."""
    return (b.sat > 0.7) & (b.hue > 38) & (b.hue < 60)


def _chair(P, hue, sat):
    """The chair's points: all but the man, who sits inside its back (inner face z -0.27), its arms (|x| 0.32 and out) and above its
    seat, his gown and feet hung before its front rail (z 0.15); where the man's gown lies on the seat, the leather's colour tells."""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    wide = np.where(y > 0.96, 0.21, 0.315)  # (above the shoulders the man is no wider than his hood; the wings' inner faces stand at 0.3)
    man = ((y >= 0.36) & (np.abs(x) < wide) & (z > -0.255)) | ((y < 0.36) & (np.abs(x) < 0.33) & (z > 0.18))
    leather = (sat > 0.36) & (hue < 33.5)
    lap = (y > 0.36) & (y < 0.5) & (z < 0.16) & (np.abs(x) > 0.2)  # (the seat's cushion where the gown does not cover it)
    edge = (y > 0.6) & (np.abs(x) > 0.262) & (z < -0.1) & (sat > 0.38)  # (the wings' inner faces beside the shoulders, in shadow: the
    return ~man | (lap & leather) | edge  # sleeves' outsides there are the gown's grey-green, before z -0.1)


def _segment(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / max(d @ d, 1e-12), 0.0, 1.0)
    return np.linalg.norm(p - (a + t[:, None] * d), axis=1)


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def regions(b, J, seg):
    """Which bones each of the man's points may be weighted to: (mask, bones, falloff in metres), the first that claims a point keeps
    it. `seg`: bone -> each point's distance from it."""
    P = b.P
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    man = ~b.chair
    near = lambda *bones: np.min([seg[n] for n in bones], axis=0)  # noqa: E731
    out = []
    scarf = yellow(b)
    head = man & (y > 0.985) & (np.abs(x) < 0.2) & (z > -0.24)
    face = head & ~scarf & (z > -0.01) & (y > 1.06) & (y < 1.28) & (np.abs(x) < 0.085)  # the face inside the scarf's edge: its own part
    out.append((face, ['face'], 0.05))
    out.append((head & (y > 1.06), ['head'], 0.05))
    out.append((head, ['head', 'neck'], 0.05))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        hand = man & (x * sx > 0.02) & (np.abs(x) < 0.22) & (y > 0.52) & (y < 0.68) & (z > 0.15) & (near(*[f'{f}{s}' for f in ('hand', 'index', 'fingers', 'thumb')]) < 0.05)
        out.append((hand, [f'hand{s}', f'index{s}', f'fingers{s}', f'thumb{s}', f'foreArm{s}'], 0.012))
    ends = man & scarf & (y < 0.985) & (z > -0.05)
    out.append((ends & (y < 0.95), ['scarfL0', 'scarfL1', 'scarfR0', 'scarfR1'], 0.03))
    out.append((ends, ['scarfL0', 'scarfR0', 'neck', 'chest'], 0.04))
    for s, sx in (('L', 1.0), ('R', -1.0)):
        fore = man & (x * sx > 0.05) & (y > 0.56) & (y < 0.8) & (near(f'foreArm{s}') < 0.085) & (near(f'foreArm{s}') < near('hips', 'belly') - 0.01)
        out.append((fore, [f'foreArm{s}', f'upperArm{s}', f'hand{s}'], 0.04))
        upper = man & (x * sx > 0.155) & (y > 0.62) & (y < 0.99) & (z < 0.08)
        out.append((upper, [f'upperArm{s}', f'foreArm{s}', 'chest'], 0.05))
    feet = man & (y < 0.175) & (z > 0.2)
    out.append((feet & (x > 0), ['footL', 'shinL'], 0.03))
    out.append((feet & (x <= 0), ['footR', 'shinR'], 0.03))
    gowns = [f'gown{k}{j}' for k in range(4) for j in (0, 1)]
    skirt = man & (y < 0.5) & (z > 0.2)
    out.append((skirt, gowns + ['hips', 'thighL', 'thighR'], 0.06))
    out.append((man, ['hips', 'belly', 'chest', 'neck', 'thighL', 'thighR'], 0.08))
    return out


def weights(names, sk):
    """Each point's weights over `names` (N, B): the chair's on the root and its pieces (rigid: the nearest), the man's by region,
    each bone eased by how much nearer the nearest is."""
    b = made()
    p = b.P
    seg = {}
    for n in names:
        i = sk.index(n)
        kids = sk.children(i)
        tail = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i])
        seg[n] = _segment(p, sk.head[i], tail)
    col = {n: k for k, n in enumerate(names)}
    w = np.zeros((len(p), len(names)))
    chair = ['root', 'chairBack', 'chairWingL', 'chairWingR', 'chairArmL', 'chairArmR']
    owner = np.argmin(np.stack([seg[n][b.chair] for n in chair], 1), axis=1)
    rows = np.flatnonzero(b.chair)
    for j, n in enumerate(chair):  # (it never moves: each point wholly its nearest piece's, which only the hurt shape tells apart)
        w[rows[owner == j], col[n]] = 1.0
    taken = b.chair.copy()
    for mask, bones, fall in regions(b, None, seg):
        mask = mask & ~taken
        if not mask.any():
            continue
        d = np.stack([seg[n][mask] for n in bones], 1)
        k = np.exp(-((d - d.min(1, keepdims=True)) / fall) ** 2)
        for j, n in enumerate(bones):
            w[mask, col[n]] += k[:, j]
        taken |= mask
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    return w
