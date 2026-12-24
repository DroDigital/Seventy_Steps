"""
The Other Gods' page (docs/creature_models/other_gods.md: "nearly black, wet, a little violet in it ... dead pink-grey only where it has
soles and palms"). The folds' light and dark are what Tripo AI painted into the hide, with the light baked over it (its front black, its
back pale) taken out; the arms wear the same hide from the sleeve they were laid with. What is bare, the lobes of its feet, their soles and
the hollows of its paws, is the pink-grey of something that has never been in any light. No eye, no mouth, no glow, no red.
"""

from __future__ import annotations

import numpy as np

import one_skin
import other_gods_flesh as flesh
import other_gods_limbs as parts
import other_gods_source as source
import tripo_paint as tp
from paint import _value_noise
from region_skin import smooth


def _rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255


PIT, HIDE, WORN, SHEEN = _rgb('08070b'), _rgb('26232d'), _rgb('474452'), _rgb('8d8c9c')  # a fold's bottom, the hide, its ridges, where it is wettest
VIOLET = _rgb('38263f')
BARE, BARE_LOW, BARE_WORN = _rgb('9b8481'), _rgb('4a3a3e'), _rgb('b7a4a0')  # the dead flesh, its creases, its swellings


def _mix(a, b, k):
    return a + (b - a) * np.clip(np.asarray(k, float), 0.0, 1.0)[..., None]


def _many(c, n):
    return np.tile(c, (n, 1))


def _light():
    """For each point of the sack's skin, the middle light Tripo painted about it: what is taken out."""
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


def _wet(q, lum, fold, tone):
    """The hide from its evened light (1 is its middle): black in the folds, a little violet in patches, wet where it stands out."""
    broad, mottle = _value_noise(q * 0.9, 3), 0.6 * _value_noise(q * 3.1, 5) + 0.4 * _value_noise(q * 7.3, 6)
    col = _mix(_many(HIDE, len(q)), VIOLET, 0.50 * smooth(0.50, 0.80, broad) + 0.15 * mottle)
    col = _mix(col, WORN, 0.80 * smooth(1.05, 1.75, lum) + 0.35 * smooth(0.012, 0.045, fold))
    col = _mix(col, PIT, 0.92 * smooth(0.85, 0.28, lum) + 0.55 * smooth(-0.008, -0.035, fold))
    col = _mix(col, SHEEN, 0.85 * smooth(1.9, 3.4, lum))
    return col * (0.84 + 0.32 * mottle)[:, None] * tone


def _bare(q, lum):
    """The dead flesh: creased, blotched, greyer than it is pink."""
    blot = 0.55 * _value_noise(q * 4.0, 9) + 0.45 * _value_noise(q * 11.0, 10)
    col = _mix(_many(BARE, len(q)), BARE_WORN, smooth(1.0, 1.35, lum))
    col = _mix(col, BARE_LOW, 0.9 * smooth(0.95, 0.55, lum) + 0.30 * smooth(0.55, 0.80, blot))
    return col * (0.80 + 0.35 * blot)[:, None]


def _sack(q, nrm):
    raw = source.made().colour(q)
    middle, fold = _at_skin(q)
    lum = tp.luma(raw)
    red = tp.reds(raw) * smooth(0.55, 0.42, q[:, 1])
    out = _wet(q, np.clip(lum / np.maximum(middle, 0.012), 0.1, 4.0), fold, 1.0)
    sole = smooth(-0.70, -0.92, nrm[:, 1]) * smooth(0.06, 0.02, q[:, 1])
    bare = _bare(q, np.where(sole > 0.5, _cushions(q), np.clip(lum / 0.42, 0.3, 1.6)))
    return _mix(out, bare, np.maximum(red, sole))


def _cushions(q):
    """The light of a sole: the cushions of the paw's own hollow, laid over it."""
    side = np.sign(q[:, 0])
    x, z = (q[:, 0] - 0.90 * side) * side / 0.84, (q[:, 2] - 0.10) / 1.05
    on = np.stack([0.20 * x, 0.20 + 0.17 * z, np.full(len(q), 0.10)], 1)
    return np.clip(tp.luma(source.paw().colour(on)) / 0.46, 0.3, 1.5)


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
    return _wet(q, np.clip(tp.luma(raw) / np.maximum(side, 0.02) * 1.05, 0.1, 4.0), 0.22 * high, 1.0)


def _paw(a, q):
    """A paw: hide over its back and dripping round its rim, the hollow of it bare."""
    raw = source.paw().colour(flesh.in_paw(a, q))
    lum = tp.luma(raw)
    m = raw.mean(1)
    pink = smooth(0.035, 0.085, raw[:, 0] - 0.5 * (raw[:, 1] + raw[:, 2])) * smooth(0.10, 0.20, m)
    violet = smooth(0.02, 0.06, 0.5 * (raw[:, 0] + raw[:, 2]) - raw[:, 1]) * smooth(0.0, 0.05, raw[:, 2] - raw[:, 0])  # (the thin bright line it was edged with: dulled)
    hide = _wet(q, np.clip(0.55 + 0.45 * lum / 0.115, 0.1, 2.6), np.zeros(len(q)), 1.0)
    hide = _mix(hide, VIOLET * 1.3, violet)
    return _mix(hide, _bare(q, np.clip(lum / 0.46, 0.3, 1.5)), pink)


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
