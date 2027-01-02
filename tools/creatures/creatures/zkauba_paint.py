"""
The pages of Zkauba's two bodies (docs/creature_models/zkauba.md, Phase 19a). The skin Tripo AI painted on each piece is found again where that piece
was laid (its shell's cloud) and kept for its lights and darks; the colours are the tale's and the sheet's. In his costume: near-black cloth worn
pale at the elbows, the wax the yellow-white of old candles, "large white mittens" the brightest thing on him. Out of it: grey hide, darker in every
wrinkle, a little paler and scaled over the back and the outer arms, claws black and polished, the mouth under the snout a dull violet. The Silver
Key tarnished, its signs in relief; the clock dark old wood with a face of worn gilt. Lit of themselves are a wet point in each eye,
and, a little, the wax and the mittens (`PALLOR`): by a lantern alone, in the dark of his own court, there was no face to be seen.

Since 2026-12-28 both wear the generator's own pictures (zkauba_wear.py, zkauba_eldritch_wear.py, mends/zkauba.py), and the light of the wax and the
mittens is told there. Of these pages only the balls of his eyes are seen, each with its wet point; the rest is only what build.py lays on the
undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp
from rhan_tegoth_paint import _hex, _mist, _near, _over
from shelled import painted
from zkauba_pieces import smooth

COAT, WORN, DUST = _hex(0x35312f), _hex(0x6a6052), _hex(0x575047)
TROUSER, SHOE = _hex(0x2e2b2f), _hex(0x1b1715)
FELT, BAND = _hex(0x37353a), _hex(0x1a191c)
WOOL, FRINGE = _hex(0x23252f), _hex(0x343743)  # (the navy of the generator's muffler, which it is seen beside)
WAX, WARM, SMOKE = _hex(0x94865a), _hex(0x7c623d), _hex(0x453c27)
MITTEN, SOILED = _hex(0x85806f), _hex(0x575146)
NIGHT, EYE, GLINT = _hex(0x0b0a0c), _hex(0x060507), _hex(0xcfd6e8)
CLAW, EDGE, KNOB = _hex(0x181716), _hex(0x54524c), _hex(0x55504a)
SILVER, TARNISH = _hex(0xb9bab0), _hex(0x3a3b36)
WOOD, GRAIN, HOLLOW, GILT, BRASS = _hex(0x4f3220), _hex(0x24150d), _hex(0x080608), _hex(0x7d6638), _hex(0xc2a55c)
HIDE, WRINKLE, SCALE, BELLY = _hex(0x5e594c), _hex(0x38332b), _hex(0x6d6857), _hex(0x665b4b)
MOUTH = _hex(0x5b3f66)
PALLOR = {'mask': 0.36, 'mitten': 0.13}  # how far each is seen without a light on it (as Hastur's face, and for the same reason: photographed on the Terraces, 2026-12-23)


def read(p, n, cloud, facing=0.03):
    """The generated piece's own light and dark at each texel (about one in the middle), its colour there, and where on it that is."""
    i, w = _near(p, n, cloud, facing=facing)
    lum = tp.luma(cloud[2])
    one = (lum[i] * w).sum(1) / max(float(np.median(lum)), 1e-3)
    return np.clip(one, 0.15, 2.4), (cloud[2][i] * w[:, :, None]).sum(1), (cloud[3][i] * w[:, :, None]).sum(1)


def _soft(lum, share, top=1.45):
    """A piece's own lights and darks laid on its colour by `share`, its brightest held down, so that no lamp burns it white."""
    return 1.0 - share + share * np.minimum(lum, top)


def _woven(p, mist, along=(1.0, 0.18, 1.0)):
    return 0.88 + 0.24 * mist(9.0, 11, p * np.array(along))


def coat(p, n, ao, mist, cloud):
    lum, _, _ = read(p, n, cloud)
    y, x = p[:, 1], np.abs(p[:, 0])
    col = np.tile(COAT, (len(p), 1))
    elbow = np.exp(-(((x - 0.318) / 0.10) ** 2 + ((y - 1.06) / 0.10) ** 2)) * smooth(0.6, -0.3, n[:, 2])
    col = _over(col, WORN, 0.75 * elbow * (0.6 + 0.4 * mist(3.0, 3)))
    col = _over(col, WORN, 0.42 * smooth(1.05, 1.5, lum) * smooth(0.35, 0.6, mist(1.6, 7)))
    col = _over(col, DUST, 0.45 * smooth(0.52, 0.34, y + 0.10 * (mist(2.2, 5) - 0.5)))
    return col * (_soft(lum, 0.85) * _woven(p, mist) * (0.55 + 0.45 * ao))[:, None]


def trousers(p, n, ao, mist, cloud):
    lum, _, _ = read(p, n, cloud)
    shoe = smooth(0.105, 0.085, p[:, 1])
    col = _over(np.tile(TROUSER, (len(p), 1)), SHOE, shoe)
    col = _over(col, DUST, 0.40 * smooth(0.22, 0.02, p[:, 1]) * smooth(0.40, 0.65, mist(2.0, 9)))
    return col * (_soft(lum, 0.8) * (1.0 + shoe * (_woven(p, mist) - 1.0)) * (0.55 + 0.45 * ao))[:, None]


def hat(p, n, ao, mist, cloud):
    lum, _, raw = read(p, n, cloud)
    col = np.tile(FELT, (len(p), 1))
    col = _over(col, BAND, 0.8 * smooth(0.03, 0.015, np.abs(raw[:, 1] - 0.42)) * smooth(0.2, 0.6, 1.0 - np.abs(n[:, 1])))
    col = _over(col, DUST, 0.35 * smooth(0.45, 0.7, mist(1.8, 13)) * smooth(-0.1, 0.8, n[:, 1]))
    return col * (_soft(lum, 0.7) * (0.55 + 0.45 * ao))[:, None]


def muffler(p, n, ao, mist, cloud):
    lum, _, _ = read(p, n, cloud)
    rib = 0.88 + 0.24 * (np.sin(p[:, 1] * 260.0 + 6.0 * mist(1.5, 3)) > 0.0)
    return _over(np.tile(WOOL, (len(p), 1)), FRINGE, 0.35 * smooth(1.1, 1.6, lum)) * (_soft(lum, 0.8) * rib * (0.5 + 0.5 * ao))[:, None]


def mask(p, n, ao, mist, cloud):
    """Wax: a little warmer where it is thin and by the mouth, smoked at the edge where the hat hides it, and with nothing in its look."""
    lum, _, raw = read(p, n, cloud)
    col = _over(np.tile(WAX, (len(p), 1)), WARM, 0.45 * smooth(0.95, 0.70, lum))
    col = _over(col, SMOKE, 0.65 * smooth(0.10, -0.12, n[:, 2]) + 0.35 * smooth(0.62, 0.8, mist(1.2, 17)) * smooth(0.3, 0.0, raw[:, 1]))
    col = _over(col, NIGHT, smooth(0.42, 0.22, lum))
    return col * (_soft(lum, 0.75, 1.25) * (0.72 + 0.28 * ao))[:, None]


def mitten(p, n, ao, mist, cloud):
    lum, _, raw = read(p, n, cloud)
    knit = 0.93 + 0.10 * np.sin(raw[:, 1] * 120.0) * np.sin(raw[:, 0] * 160.0)
    col = _over(np.tile(MITTEN, (len(p), 1)), SOILED, 0.45 * smooth(0.78, 0.98, raw[:, 1]) * mist(2.0, 19) + 0.35 * smooth(0.9, 0.6, lum))
    return col * (_soft(lum, 0.55, 1.2) * knit * (0.70 + 0.30 * ao))[:, None]


def night(p, n, ao, mist, cloud):
    lum, _, _ = read(p, n, cloud)
    return _over(np.tile(NIGHT, (len(p), 1)), WRINKLE, 0.35 * smooth(0.8, 1.6, lum))


def eye(p, n, own=0.32):
    """"Night-black, burning, almost irisless": black, and one wet point of light high in it."""
    out = p - p.mean(0)
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)
    side = np.sign(p[:, 0].mean())
    point = smooth(0.90, 0.985, out @ (np.array([0.30 * side, 0.52, 0.80]) / np.linalg.norm([0.30, 0.52, 0.80])))
    ring = 0.10 * smooth(0.30, 0.62, out[:, 2]) * smooth(0.98, 0.80, out[:, 2])
    col = _over(_over(np.tile(EYE, (len(p), 1)), _hex(0x3a3550), ring[:]), GLINT, point)
    return col, own * point


def talon(p, n, ao, mist, cloud):
    """Black and polished: a pale line along the back of it, and duller toward the wrist."""
    lum, _, _ = read(p, n, cloud)
    shine = smooth(1.15, 1.9, lum)
    col = _over(np.tile(CLAW, (len(p), 1)), EDGE, 0.75 * shine)
    return col * (0.75 + 0.25 * ao + 0.25 * (mist(4.0, 23) - 0.5))[:, None]


def knob(p, n, ao, mist, cloud):
    lum, _, _ = read(p, n, cloud)
    return _over(np.tile(KNOB, (len(p), 1)), WRINKLE, smooth(1.0, 0.5, lum)) * (_soft(lum, 0.9) * (0.55 + 0.45 * ao))[:, None]


def scales(u, v, size):
    """Small scales in rows, each half over the next two: how near its own dark lower edge each place is (0..1). `u` goes round, `v` up; metres."""
    row = np.floor(v / size)
    x = (u / (1.15 * size) + 0.5 * (row % 2.0)) % 1.0 - 0.5
    y = v / size - row
    return smooth(0.62, 1.02, np.hypot(1.75 * x, 1.0 - y))


def _hide(p, n, ao, mist, lum, back, u, v, size):
    """Wrinkled grey, dark in every fold of it; where `back` is one, paler and scaled."""
    col = _over(np.tile(HIDE, (len(p), 1)), BELLY, 0.35 * smooth(0.45, 0.70, mist(2.4, 41)) * (1.0 - back))
    plate = back * smooth(0.30, 0.50, mist(3.0, 43) + 0.25 * back)
    col = _over(col, SCALE, 0.70 * plate)
    col = _over(col, WRINKLE, 0.62 * plate * scales(u, v, size))
    col = _over(col, WRINKLE, 0.55 * smooth(0.85, 0.42, lum))  # (deeper than this and every fold was the gap between two bones at ten metres)
    return col * (_soft(lum, 0.50, 1.20) * (0.66 + 0.34 * ao))[:, None]


def trunk(p, n, ao, mist, cloud):
    lum, _, _ = read(p, n, cloud)
    leg = smooth(0.90, 0.78, p[:, 1])
    mid = np.where(p[:, 0] > 0.0, 0.142, -0.142) * leg
    d = np.stack([p[:, 0] - mid, p[:, 2] + 0.01], 1)
    round_ = np.arctan2(d[:, 0], d[:, 1])
    outer = smooth(0.1, 0.8, n[:, 0] * np.sign(p[:, 0])) * leg
    back = np.maximum(smooth(0.05, -0.55, n[:, 2]), 0.8 * outer) * smooth(0.10, 0.22, p[:, 1])
    col = _hide(p, n, ao, mist, lum, back, round_ * (0.135 - 0.075 * leg), p[:, 1], 0.021)
    return _over(col, CLAW, 0.70 * smooth(0.055, 0.020, p[:, 1]) * smooth(0.02, 0.09, p[:, 2]))


def head(p, n, ao, mist, cloud):
    import zkauba_flesh as flesh
    lum, _, _ = read(p, n, cloud)
    q = (p - flesh.SET) / flesh.HEAD
    s, off = flesh.along(q)
    crown = smooth(0.25, -0.35, n[:, 2]) * smooth(0.30, 0.45, q[:, 1])
    snout = smooth(0.02, 0.12, s) * smooth(0.20, 0.13, off)
    col = _hide(p, n, ao, mist, lum, crown, np.arctan2(q[:, 0], q[:, 2]) * 0.13, p[:, 1], 0.016)
    ring = 0.5 + 0.5 * np.sin(s * 118.0 + 2.5 * mist(4.0, 47))
    col = _over(col, WRINKLE, 0.50 * snout * ring * smooth(-0.05, 0.10, s))
    lip = np.abs(q[:, 1] - flesh.mouth(q[:, 2]))
    inside = smooth(0.060, 0.022, lip) * smooth(0.09, 0.17, q[:, 2]) * (1.0 - smooth(0.20, 0.30, s) * snout) * smooth(0.95, 0.55, ao * np.minimum(lum, 1.0))
    under = 0.55 * snout * smooth(-0.35, -0.85, n[:, 1]) + 0.65 * smooth(flesh.LONG - 0.050, flesh.LONG - 0.012, s) * snout
    col = _over(col, MOUTH * (0.70 + 0.45 * ao)[:, None], np.maximum(under * 0.8, inside))
    lids = np.min([np.linalg.norm(q - at, axis=1) for at in flesh.eyes().values()], axis=0)
    return _over(col, SCALE, 0.45 * smooth(0.100, 0.066, lids))  # (paler lids round the black of the eye: dark ones were a skull's sockets)


def arm(p, n, ao, mist, cloud):
    """A length of an arm: ringed and hard at its ends, paler and scaled between."""
    lum, _, raw = read(p, n, cloud)
    lo, hi = np.percentile(raw[:, 1], (1, 99))
    t = (raw[:, 1] - lo) / max(hi - lo, 1e-6)
    around = np.arctan2(raw[:, 0] - raw[:, 0].mean(), raw[:, 2] - raw[:, 2].mean())
    ends = np.maximum(smooth(0.14, 0.03, t), smooth(0.86, 0.97, t))
    col = _hide(p, n, ao, mist, lum, 0.85 * (1.0 - ends), around * 0.034, t * 0.30, 0.015)
    return _over(col, KNOB, 0.65 * ends)


def key(p, n, ao, mist, cloud):
    lum, _, _ = read(p, n, cloud, facing=0.0)
    col = _over(np.tile(SILVER, (len(p), 1)), TARNISH, np.clip(smooth(1.10, 0.62, lum) + 0.35 * smooth(0.5, 0.75, mist(6.0, 29)), 0.0, 1.0))
    return col * _soft(lum, 0.6, 1.35)[:, None]


def clock(shell, p, n, ao, mist):
    lum, own, raw = read(p, n, shell.cloud, facing=0.0)
    if shell.kin == 'hand':
        return np.tile(BRASS, (len(p), 1)) * _soft(lum, 0.5, 1.25)[:, None]
    grain = 0.80 + 0.40 * mist(7.0, 31, p * [1.0, 0.07, 1.0])
    col = _over(np.tile(WOOD, (len(p), 1)), GRAIN, 0.70 * smooth(1.05, 0.55, lum))
    if shell.name == 'door':
        import zkauba_clock as c
        r = np.hypot(raw[:, 0] - c.DIAL[0], raw[:, 1] - c.DIAL[1]) / c.RIM
        face = smooth(1.08, 0.98, r) * smooth(0.2, 0.6, n[:, 2])
        col = _over(col, GILT * np.clip(lum, 0.35, 1.08)[:, None], face)
        ring = smooth(0.05, 0.02, np.abs(r - 0.96)) * smooth(0.2, 0.6, n[:, 2])
        col = _over(col, GRAIN, ring)
        inner = smooth(-0.3, -0.7, n[:, 2])
        col = _over(col, HOLLOW, 0.75 * inner)
    else:
        import zkauba_clock as c
        within = (np.abs(p[:, 0]) < 0.9 * np.abs(shell.P[:, 0]).max()) & (n[:, 2] > 0.5) & (raw[:, 2] < 0.02)
        col = _over(col, HOLLOW, 0.92 * within)
    signs = 1.0 + 0.30 * np.clip(lum - 1.0, -0.6, 0.9)
    return col * (grain * signs * (0.60 + 0.40 * ao))[:, None]


def shared(shell, p, n, ao, mist):
    """What both bodies have: the claws, the shafts of the arms, the key and the clock."""
    if shell.kin in ('claw_near', 'claw_far'):
        return talon(p, n, ao, mist, shell.cloud)
    if shell.kin == 'claw_wrist':
        return knob(p, n, ao, mist, shell.cloud)
    if shell.kin == 'seg':
        return arm(p, n, ao, mist, shell.cloud)
    if shell.name == 'key':
        return key(p, n, ao, mist, shell.cloud)
    if shell.name in ('case', 'door') or shell.kin == 'hand':
        return clock(shell, p, n, ao, mist)
    return None


OWN = {'coat': coat, 'legL': trousers, 'legR': trousers, 'hat': hat, 'muffler': muffler, 'mask': mask, 'skull': night, 'trunk': trunk, 'head': head}


def paint(surf, kit, skin, mod, sk):
    whole = mod.whole()

    def colour(shell, p, n, ao):
        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        if shell.name.startswith('eye'):
            return eye(p, n)
        col = shared(shell, p, n, ao, mist)
        if col is None:
            col = (mitten if shell.kin == 'mitten' else OWN[shell.name])(p, n, ao, mist, shell.cloud)
        pale = PALLOR.get(shell.kin or shell.name) or PALLOR.get(shell.name)
        return col, None if pale is None else pale * smooth(0.10, 0.42, col.mean(1))
    return painted(surf, whole, colour)
