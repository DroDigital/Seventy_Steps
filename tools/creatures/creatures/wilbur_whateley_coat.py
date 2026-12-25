"""
Wilbur Whateley's coat and what it hides ("The Dunwich Horror": "never subsequently seen alive and conscious without complete and tightly
buttoned attire"; under it, at his death, "its chest ... had the leathery, reticulated hide of a crocodile or alligator. The back was
piebald with yellow and black"; "Below the waist ... the skin was thickly covered with coarse black fur"; "On each of the hips, deep set in
a kind of pinkish, ciliated orbit, was what seemed to be a rudimentary eye"). Tripo made him in a long buttoned coat (the sheet's prompt);
this file opens it:

- the cut (`cut`): the coat's surface parted down the middle of its front, from the collar to where its skirts already part over his
  thighs, and down the middle of its back to the hem, each side's edge drawn 3 mm off the line so that a point can be told to its side;
- the panels (`panel`): the upper front either side of the cut, buttoned in his first phase, rides a hinge bone of its own (`coatL`,
  `coatR`, on the chest) that `phase` flings wide;
- the skirts (`skirts`): the coat below his waist taken off the thighs Tripo bound it to and hung on the drape's columns, as the
  Gorgon's gown (drape.py): it drapes and swings in the game;
- the burst (`burst`, a morph): the skirts' front flaps thrown back to his sides and the back torn open down its seam, so the feelers
  come out through the front and the trunk through the back (medusa_gorgon's gown had no such thing: this is his);
- the under-skin (`underskin`): what the opened coat shows, a sleeve a few centimetres inside the coat from his crotch to his collar, on
  his trunk's bones, painted as the library scene has it (wilbur_whateley_paint.py).
Metres, his left +x, ahead +z.
"""

from __future__ import annotations

import numpy as np

import drape

# the coat's middle from before to behind at each height (its front and back at x 0, measured on the body): it leans forward with his stoop
_ZC = ((1.20, -0.32), (1.40, -0.32), (1.60, -0.288), (1.80, -0.195), (2.00, -0.085), (2.10, -0.04))
FRONT_CUT = (1.25, 2.04)  # the front cut, from where the skirts part over the thighs up to the collar under the beard
BACK_CUT = (1.04, 2.0)  # the back's, from the hem up between the shoulder blades
SHIFT = 0.003  # each edge drawn off the line (m)
COAT_BONES = ('Hip', 'Pelvis', 'Waist', 'Spine01', 'Spine02', 'L_Thigh', 'R_Thigh', 'L_ThighTwist01', 'R_ThighTwist01', 'L_ThighTwist02', 'R_ThighTwist02')
TORSO_BONES = ('Hip', 'Pelvis', 'Waist', 'Spine01', 'Spine02')

# the panels: from the waist to under the collar, round the front to the hinge at the side (degrees from straight ahead about the middle)
PANEL_Y = (1.50, 1.58, 2.0, 2.08)  # its share rises from nought at the first to whole at the second, and falls from the third to the fourth
PANEL_A = (62.0, 80.0)  # whole within the first, nought past the second (the hinge)
# each panel's hinge bone, at the coat's side seam from the waist up under the arm (where its share is gone)
HINGE = ((0.49, 1.55, -0.21), (0.40, 2.0, 0.02))


def zc(y):
    ys, zs = zip(*_ZC)
    return np.interp(y, ys, zs)


def angle(p):
    """Each point's angle round the coat's middle at its height (degrees, 0 straight ahead, + to his left)."""
    p = np.asarray(p, float)
    return np.degrees(np.arctan2(p[..., 0], p[..., 2] - zc(p[..., 1])))


def smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def cut(body, P, T):
    """The welded mesh (P, T) with the coat parted front and back (above): a point on the line doubled, the copy for its right side's
    triangles; each side's edge drawn SHIFT off the line."""
    from scipy.spatial import cKDTree
    dom = np.array(body.names)[body.SI[np.arange(len(body.P)), np.argmax(body.SW, 1)]]
    near = cKDTree(body.P).query(P)[1]
    coat = np.isin(dom[near], COAT_BONES)
    c = P[T].mean(1)
    tc = coat[T].all(1)
    front = tc & (c[:, 1] > FRONT_CUT[0]) & (c[:, 1] < FRONT_CUT[1]) & (c[:, 2] > zc(c[:, 1]))
    back = tc & (c[:, 1] > BACK_CUT[0]) & (c[:, 1] < BACK_CUT[1]) & (c[:, 2] < zc(c[:, 1]))
    region = front | back
    pos, neg = region & (c[:, 0] >= 0.0), region & (c[:, 0] < 0.0)
    used = lambda m: np.bincount(T[m].reshape(-1), minlength=len(P)) > 0  # noqa: E731
    seam = used(pos) & used(neg) & ~used(~region)  # (a point a triangle beyond the cut also holds stays whole: the cut ends short of it)
    idx = np.nonzero(seam)[0]
    copy = np.full(len(P), -1)
    copy[idx] = len(P) + np.arange(len(idx))
    P2 = np.concatenate([P, P[idx]])
    P2[idx, 0] += SHIFT
    P2[len(P):, 0] -= SHIFT
    T2 = T.copy()
    for k in range(3):
        moved = neg & seam[T[:, k]]
        T2[moved, k] = copy[T[moved, k]]
    return P2, T2


def panel(p):
    """The share of each point that rides its side's panel (coatL on his left, coatR on his right): the coat's upper front."""
    a = np.abs(angle(p))
    y = p[:, 1]
    return smooth(PANEL_Y[0], PANEL_Y[1], y) * smooth(PANEL_Y[3], PANEL_Y[2], y) * smooth(PANEL_A[1], PANEL_A[0], a)


def panels(names, p, w, coat):
    """The weights `w` (N, B) with each coat point's panel share moved to its side's hinge bone (by which side of the cut it lies)."""
    s = panel(p) * coat
    out = w * (1.0 - s)[:, None]
    left, right = names.index('coatL'), names.index('coatR')
    out[:, left] += s * (p[:, 0] >= 0.0)
    out[:, right] += s * (p[:, 0] < 0.0)
    return out


def skirts(names, body, w, rows, robe_z, top, hem, tails, legs, fold):
    """The coat below the waist off the thighs Tripo bound it to and onto the drape's columns (drape.made's rule: each point the two
    columns either side of it by its angle, the upper bones above the fold, the lower below it), eased in below the waist. Only its outer
    surface: the trousers under it, and between its parted skirts over the thighs, stay on the legs."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - robe_z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - robe_z)
    bins = (np.floor(a / 4.0).astype(int), np.floor(p[:, 1] / 0.025).astype(int))
    key = bins[0] * 1000 + bins[1]
    order = np.argsort(key)
    k_sorted = key[order]
    edges = np.r_[0, np.nonzero(np.diff(k_sorted))[0] + 1, len(order)]
    outer = np.zeros(len(p))
    for s, e in zip(edges[:-1], edges[1:]):
        outer[order[s:e]] = r[order[s:e]].max()
    outermost = r > outer - 0.035
    lw = w[:, [names.index(n) for n in legs]].sum(1)
    front = np.abs(((a + 180.0) % 360.0) - 180.0) < 30.0
    cloth = outermost & (p[:, 1] < top) & (p[:, 1] > hem - 0.05) & (lw > 0.5) & ~(front & (p[:, 1] < FRONT_CUT[0] + 0.02))
    share = cloth * smooth(top, top - 0.07, p[:, 1])
    low = smooth(fold + 0.05, fold - 0.05, p[:, 1])
    j, kk = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - share)[:, None]
    for col, by in ((j, 1.0 - kk), ((j + 1) % 8, kk)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), share * by * part)
    return out / out.sum(1, keepdims=True)


# --- the burst ---

FLAP = (52.0, 82.0)  # the skirts' front flaps thrown back to lie between these angles either side
TORN = 0.1  # how far each half of the back is torn from its seam (m)


def burst(p, n, bone_names, w):
    """The `burst` morph: the skirts' front flaps thrown back to his sides (each point turned round the coat's middle from its angle to
    FLAP's, the cut edge furthest, and out a little so as not to sink into what it passes over), and the back torn open down its seam
    from between the shoulder blades to the hem. Only the coat moves: a point on the drape's columns, or on the trunk's bones above the
    waist (where the coat is), but never the under-skin within it."""
    out = np.zeros_like(p)
    on = lambda names: (np.isin(bone_names, names) & (np.asarray(w) > 0.05)).any(1)  # noqa: E731
    columns = on(list(drape.BONES))
    torso = on(['hips', 'spine', 'chest']) & ~on(['coatL', 'coatR', 'neck', 'head', 'clavL', 'clavR', 'armL', 'armR'])
    inner = _inner(p)
    a = angle(p)
    y = p[:, 1]
    flap = columns & (np.abs(a) < FLAP[1]) & (y < PANEL_Y[1]) & ~inner
    t = np.clip(np.abs(a) / FLAP[1], 0.0, 1.0)
    turn = np.radians((FLAP[0] + (FLAP[1] - FLAP[0]) * t - np.abs(a)) * np.sign(np.where(p[:, 0] >= 0.0, 1.0, -1.0))) * smooth(PANEL_Y[1], 1.46, y)
    c = np.stack([np.zeros(len(p)), y, zc(y)], 1)
    d = p - c
    rot = np.stack([d[:, 0] * np.cos(turn) + d[:, 2] * np.sin(turn), d[:, 1], -d[:, 0] * np.sin(turn) + d[:, 2] * np.cos(turn)], 1)
    moved = c + rot * (1.0 + 0.06 * np.abs(np.sin(turn)))[:, None]
    out[flap] = (moved - p)[flap]
    back = (columns | torso) & (np.abs(a) > 135.0) & (y > BACK_CUT[0] - 0.02) & (y < BACK_CUT[1]) & ~inner
    g = TORN * smooth(BACK_CUT[1], BACK_CUT[1] - 0.18, y) * smooth(135.0, 172.0, np.abs(a))
    side = np.where(p[:, 0] >= 0.0, 1.0, -1.0)
    out[back, 0] += (g * side)[back]
    out[back, 2] += (0.25 * g)[back]
    return out


# --- the under-skin ---

UNDER_Y = (1.31, 1.42, 1.53, 1.64, 1.75, 1.85, 1.94, 2.02)  # its rings' heights
UNDER_SIDES = 20
INSET = 0.04  # how far within the coat (m)
_UNDER = []


def _rings():
    """Each ring's radius at each of UNDER_SIDES angles round the coat's middle: the coat's own there (its torso's outermost points,
    the arms and the beard left out), INSET within it."""
    if _UNDER:
        return _UNDER[0]
    import wilbur_whateley as made
    body = made.made()
    dom = np.array(body.names)[body.SI[np.arange(len(body.P)), np.argmax(body.SW, 1)]]
    keep = np.isin(dom, COAT_BONES)
    P = body.P[keep]
    out = []
    for y in UNDER_Y:
        s = P[np.abs(P[:, 1] - y) < 0.02]
        a = np.degrees(np.arctan2(s[:, 0], s[:, 2] - zc(y)))
        r = np.hypot(s[:, 0], s[:, 2] - zc(y))
        ring = []
        for k in range(UNDER_SIDES):
            want = 360.0 * k / UNDER_SIDES
            gap = np.abs(((a - want + 180.0) % 360.0) - 180.0)
            m = gap < 9.0
            ring.append(float(r[m].max()) - INSET if m.any() else np.nan)
        ring = np.array(ring)
        if np.isnan(ring).any():  # (a gap: the mean of its neighbours)
            ok = ~np.isnan(ring)
            ring[~ok] = np.interp(np.nonzero(~ok)[0], np.nonzero(ok)[0], ring[ok], period=UNDER_SIDES)
        out.append(ring)
    _UNDER.append(np.array(out))
    return _UNDER[0]


def _bone(y):
    """The trunk bones a height of the under-skin rides: the hips below the waist, the chest above, the spine between, blended."""
    if y <= 1.5:
        return (('hips', 1.0),)
    if y <= 1.7:
        t = (y - 1.5) / 0.2
        return (('hips', 1.0 - t), ('spine', t)) if 0.0 < t < 1.0 else (('spine', 1.0),)
    if y <= 1.9:
        t = (y - 1.7) / 0.2
        return (('spine', 1.0 - t), ('chest', t)) if 0.0 < t < 1.0 else (('chest', 1.0),)
    return (('chest', 1.0),)


def underskin():
    """The sleeve within the coat (above): points, triangles facing out, each point's bone or two."""
    R = _rings()
    pts, owner, blend = [], [], []
    for i, y in enumerate(UNDER_Y):
        for k in range(UNDER_SIDES):
            t = np.radians(360.0 * k / UNDER_SIDES)
            pts.append((R[i, k] * np.sin(t), y, zc(y) + R[i, k] * np.cos(t)))
            b = _bone(y)
            owner.append(max(b, key=lambda e: e[1])[0])
            blend.append(b if len(b) == 2 else ())
    tris = []
    for i in range(len(UNDER_Y) - 1):
        for k in range(UNDER_SIDES):
            a, b, c, d = i * UNDER_SIDES + k, i * UNDER_SIDES + (k + 1) % UNDER_SIDES, (i + 1) * UNDER_SIDES + k, (i + 1) * UNDER_SIDES + (k + 1) % UNDER_SIDES
            tris += [(a, b, c), (b, d, c)]  # (facing out: 2026-12-19, they faced in, and the open coat showed through to its back)
    return {'points': np.array(pts), 'tris': np.array(tris), 'bones': owner, 'blend': blend}


UNDER_TRIS = (len(UNDER_Y) - 1) * UNDER_SIDES * 2


def _inner(p):
    """The points of the under-skin (its own, at rest: the morphs are made from the rest pose)."""
    from scipy.spatial import cKDTree
    u = underskin()['points']
    d, _ = cKDTree(u).query(p)
    return d < 1e-6
