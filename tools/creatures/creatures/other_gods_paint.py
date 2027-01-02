"""
The Other Gods' page (docs/creature_models/other_gods.md: "like a wet slug’s, near black with a little violet in it ... the soles and palms a dead pink-grey"):
the colours Tripo AI made the body, the sleeve and the paw with (the author's rule, docs/DECISIONS.md 2026-12-24), found again where each lies. The light
painted into them (its front black, its back pale) is taken out, and the three, made apart, are brought to one brightness and one cast. What is bare, the
lobes of its feet, their soles and the hollows of its paws, has the pink it was made with, drained: the flesh of something that has never been in any
light. Laid over that, only the dark of the folds. No eye, no mouth, no glow, no red.

Since 2026-12-28 they wear the generator's own pictures (other_gods_wear.py), made one in mends/other_gods.py. Of this page only the crown's feelers are
seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import one_skin
import other_gods_flesh as flesh
import other_gods_limbs as parts
import other_gods_source as source
import tripo_paint as tp
from paint import _value_noise
from region_skin import smooth
from tripo_colours import held


def _rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255


PIT, HIDE, WORN = _rgb('08070b'), _rgb('26232d'), _rgb('474452')  # a fold's bottom; and its feelers, which have no piece of their own: root and rings
BARE = _rgb('9b8481')  # (their tips)
MIDDLE, KNEE, TOP = 0.132, 2.6, 5.0  # how light the hide is at its middle, and from where to where, in those, its wet lights are bent over
CAST = np.array([0.011, -0.003, -0.003])  # which way the hide's middle leans from grey: a little warm, for the moon is blue and makes of it the little violet of the sheet; each of the three is turned to it
EVENED = 0.35  # the highlights stay (the author, 2026-12-24): all of it was taken out before, and the body was flat of it
STRONG, PINK = 0.036, 0.095  # how strong a colour is let stand, in the hide and in the bare flesh


def _mix(a, b, k):
    return a + (b - a) * np.clip(np.asarray(k, float), 0.0, 1.0)[..., None]


def _many(c, n):
    return np.tile(c, (n, 1))


def _light():
    """For each point of the sack's skin, the middle light Tripo painted about it: of it `EVENED` is taken out."""
    P, N, T = flesh._sack()

    def make():
        from scipy.sparse import coo_matrix
        a, b = T.ravel(), np.roll(T, -1, 1).ravel()
        A = coo_matrix((np.ones(2 * len(a)), (np.r_[a, b], np.r_[b, a])), shape=(len(P), len(P))).tocsr()
        A.data[:] = 1.0
        deg = np.asarray(A.sum(1)).ravel()
        light = np.log(np.maximum(tp.luma(source.made().colour(P)), 0.008))
        for _ in range(160):
            light = 0.4 * light + 0.6 * (A @ light) / deg
        Q = P.copy()
        for _ in range(14):
            Q = 0.5 * Q + 0.5 * (A @ Q) / deg[:, None]
        return [np.exp(light), ((P - Q) * N).sum(1)]
    return one_skin.kept(source.ID, 'light', ('v2', len(P), round(float(P.sum()), 2)), make)


def _at_skin(q):
    from scipy.spatial import cKDTree
    d, i = cKDTree(flesh._sack()[0]).query(q, k=3, workers=-1)
    w = 1.0 / np.maximum(d, 1e-3)
    w /= w.sum(1, keepdims=True)
    return [(v[i] * w).sum(1) for v in _light()]


def _own(raw, lum, middle, most, turn=0.0):
    """A piece's own colour with the light painted in taken out: `lum` is how light each point is against what lies about it (1 its middle). `turn` is added
    to its lean from grey, which is bent over so that it never passes `most`."""
    grey = tp.luma(raw)
    lean = (raw - grey[:, None]) * (middle / np.maximum(grey, 0.05))[:, None] + turn
    strong = np.linalg.norm(lean, axis=1)
    lean = lean * (np.where(strong > most / 2, most - (most / 2) ** 2 / np.maximum(strong, 1e-6), strong) / np.maximum(strong, 1e-6))[:, None]
    light = held(np.tile(np.asarray(lum, float)[:, None], (1, 3)), KNEE, TOP)
    return np.clip(light * (middle + lean), 0.0, 1.0)


def _hide(raw, lum, fold, turn=0.0):
    """The hide: its own colour, and black in the folds."""
    return _mix(_own(raw, lum, MIDDLE, STRONG, turn), PIT, 0.45 * smooth(-0.008, -0.035, fold))


@lru_cache(maxsize=None)
def _turn(kind):
    """What brings the middle lean of a piece's hide from grey to `CAST`."""
    raw = flesh.SLEEVE.colour.reshape(-1, 3).astype(float) if kind == 'sleeve' else (source.paw() if kind == 'paw' else source.made()).tex.reshape(-1, 3)[::37] / 255.0
    raw = raw[tp.reds(raw) < 0.5]  # (not the bare flesh)
    grey = tp.luma(raw)
    return CAST - np.median((raw - grey[:, None]) * (MIDDLE / np.maximum(grey, 0.05))[:, None], 0)


def _bare(raw, lum):
    """The dead flesh, greyer than it is pink."""
    return _own(raw, lum, 0.50, PINK)


def _sack(q, nrm):
    raw = source.made().colour(q)
    middle, fold = _at_skin(q)
    middle = np.maximum(middle, 0.012) ** EVENED * float(np.median(np.maximum(_light()[0], 0.012))) ** (1.0 - EVENED)
    lum = tp.luma(raw)
    red = tp.reds(raw) * smooth(0.55, 0.42, q[:, 1])
    out = _hide(raw, np.clip(lum / middle, 0.1, 5.0), fold, _turn('body'))
    sole = smooth(-0.70, -0.92, nrm[:, 1]) * smooth(0.06, 0.02, q[:, 1])
    under = _cushions(q)
    bare = _mix(_bare(raw, np.clip(lum / 0.42, 0.3, 1.6)), _bare(under, np.clip(tp.luma(under) / 0.46, 0.3, 1.5)), smooth(0.4, 0.6, sole))
    return _mix(out, bare, np.maximum(red, sole))


def _cushions(q):
    """What a sole is of: the cushions of the paw's own hollow, laid over it."""
    side = np.sign(q[:, 0])
    x, z = (q[:, 0] - 0.90 * side) * side / 0.84, (q[:, 2] - 0.10) / 1.05
    on = np.stack([0.20 * x, 0.20 + 0.17 * z, np.full(len(q), 0.10)], 1)
    return source.paw().colour(on)


def _folds():
    """The sleeve's colour, what is finer than the page can hold smoothed out of it."""
    from scipy.ndimage import gaussian_filter
    return gaussian_filter(flesh.SLEEVE.colour, (1.6, 1.8, 0.0), mode=('wrap', 'nearest', 'nearest'))


def _arm(a, q):
    """An arm's hide, read from the sleeve it was laid with."""
    raw = flesh.SLEEVE.at(_folds(), a[:, 5], a[:, 4])
    high = flesh.SLEEVE.at(flesh.SLEEVE.high, a[:, 5], a[:, 4]) - flesh.SLEEVE.at(flesh.SLEEVE.low, a[:, 5], a[:, 4])
    side = tp.luma(flesh.SLEEVE.colour).mean(1)  # (each way round it lit its own way when it was made)
    A = len(side)
    side = np.interp((a[:, 4] % 1.0) * A, np.arange(A + 1), np.convolve(np.r_[side[-6:], side, side[:7]], np.ones(13) / 13, 'valid'))
    return _hide(raw, np.clip(tp.luma(raw) / np.maximum(side, 0.02) * 1.05, 0.1, 4.0), 0.22 * high, _turn('sleeve'))


def _paw(a, q):
    """A paw: hide over its back and dripping round its rim, the hollow of it bare."""
    raw = source.paw().colour(flesh.in_paw(a, q))
    lum = tp.luma(raw)
    m = raw.mean(1)
    pink = smooth(0.035, 0.085, raw[:, 0] - 0.5 * (raw[:, 1] + raw[:, 2])) * smooth(0.10, 0.20, m)
    violet = smooth(0.02, 0.06, 0.5 * (raw[:, 0] + raw[:, 2]) - raw[:, 1]) * smooth(0.0, 0.05, raw[:, 2] - raw[:, 0])  # (the thin bright line it was edged with: dulled)
    hide = _hide(raw, np.clip(0.55 + 0.45 * lum / 0.115, 0.1, 2.6), np.zeros(len(q)), _turn('paw'))
    hide = hide * (1.0 - 0.45 * violet)[:, None]
    return _mix(hide, _bare(raw, np.clip(lum / 0.46, 0.3, 1.5)), pink)


def _feeler(f, q):
    """The crown's feelers: hide at the root, bare and grey at the tip."""
    along = f[:, 1] / parts.FEELER
    ring = 0.5 + 0.5 * np.sin(along * 34.0 + 3.0 * _value_noise(q * 6.0, 17))
    return _mix(_mix(_many(HIDE, len(q)), WORN, 0.55 * ring), BARE * 0.62, 0.75 * smooth(0.45, 1.0, along))


def paint(surf, kit, skin, mod, sk):
    m, p = surf.mask, surf.pos
    name = np.array(sk.names)[surf.bone]
    col = np.zeros(p.shape)
    of = lambda *pre: m & np.any([np.char.startswith(name, x) for x in pre], 0)  # noqa: E731
    feel, paws = of('feel'), of('paw', 'pad')
    hide = m & ~feel
    q, nrm = p[hide], surf.nrm[hide]
    off = flesh.off_body(q)
    a = flesh.arms().on(q)
    out = _mix(_sack(q, nrm), _arm(a, q), smooth(-0.05, 0.05, off - a[:, 2]))
    for k, arm in enumerate(parts.ARMS):  # (a paw's shell stands in the sleeve: what lies nearer its own skin than the sleeve's)
        near = np.flatnonzero(np.linalg.norm(q - flesh.of_paw(arm, np.array([0.0, 0.3, 0.0])), axis=1) < 0.75)
        if len(near):
            mine = near[np.abs(flesh.paw_off(arm, q[near])) + 0.004 < np.abs(a[near, 2])]
            out[mine] = _paw(arm, q[mine])
    col[hide] = out
    if feel.any():
        col[feel] = _feeler(flesh.feelers().on(p[feel]), p[feel])
    shade = (0.55 + 0.50 * surf.ao) * (0.94 + 0.12 * kit.noise(9.0, 5, 1))
    return np.clip(col * shade[..., None], 0, 1) * m[..., None], np.zeros(m.shape)
