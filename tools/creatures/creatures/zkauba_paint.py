"""
The pages of Zkauba's two bodies (docs/creature_models/zkauba.md, Phase 19a; their own texture again, 2026-12-24). Each piece wears the colours Tripo
AI made it in, found again where that piece was laid (its shell's cloud) and evened (`tripo_colours.own`): in his costume the dark cloth, the
candle-yellow wax, the white mittens, "the brightest thing on him"; out of it the grey wrinkled hide, the black polished claws, the Silver Key with
its signs, the clock's old wood. His trunk, his head, his snout and his arms were made apart, one blue, one violet, one nearly white: they are brought
to one grey, a little warm (a cold one stood blue by moon), and one brightness (`tripo_match`). Laid over that, by the sheet's words: the coat "worn
at the elbows", the mouth under the snout "dull violet", and the clock's dial, which Tripo's clock had only as a boss. Lit of themselves are a wet
point in each eye, and, a little, the wax and the mittens (`PALLOR`): by a lantern alone, in the dark of his own court, there was no face to be seen.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page_
import zkauba_flesh as flesh
import zkauba_pieces as made
from rhan_tegoth_paint import _hex, _mist, _over
from shelled import painted
from tripo_colours import luma, own
from tripo_match import cast, matched
from zkauba_pieces import smooth

WORN = _hex(0x6a6052)
NIGHT, EYE, GLINT = _hex(0x0b0a0c), _hex(0x060507), _hex(0xcfd6e8)
GRAIN, HOLLOW, GILT = _hex(0x24150d), _hex(0x080608), _hex(0x7d6638)
MOUTH = _hex(0x58455f)  # (any stronger and the night keeps it a neon's violet)
PALLOR = {'mask': 0.36, 'mitten': 0.13}  # how far each is seen without a light on it (as Hastur's face, for the same reason)
HIDE, GREY = 0.28, np.array([1.09, 1.0, 0.82])  # how bright the grey hide's middle is, and what it leans to, on every piece of it

# each piece: its middle brightness, how it is evened, and how much of its light its deepest crease keeps
PIECES = {
    'coat': dict(middle=0.17, reach=0.25, share=0.5, knee=1.6, top=2.4, least=0.55),
    'leg': dict(middle=0.15, reach=0.20, share=0.5, knee=1.6, top=2.4, least=0.55),
    'hat': dict(middle=0.17, reach=0.10, share=0.4, knee=1.6, top=2.4, least=0.55),
    'muffler': dict(middle=0.16, reach=0.10, share=0.3, knee=1.7, top=2.6, least=0.50),
    'mask': dict(middle=0.46, reach=0.08, share=0.6, knee=1.15, top=1.4, rich=0.85, least=0.72),
    'mitten': dict(middle=0.50, reach=0.08, share=0.4, knee=1.1, top=1.25, least=0.70),
    'trunk': dict(middle=HIDE, reach=0.12, share=0.75, knee=1.15, top=1.5, rich=0.75, least=0.62),
    'head': dict(middle=HIDE, reach=0.12, share=0.65, knee=1.2, top=1.6, rich=0.8, least=0.62),
    'seg': dict(middle=HIDE, reach=0.05, share=0.5, knee=1.35, top=1.8, least=0.60),
    'claw_wrist': dict(middle=0.20, reach=0.05, share=0.4, knee=1.5, top=2.2, least=0.55),
    'claw_near': dict(middle=0.10, reach=0.10, share=0.2, knee=2.0, top=4.0, facing=0.02, least=0.75),
    'claw_far': dict(middle=0.10, reach=0.10, share=0.2, knee=2.0, top=4.0, facing=0.02, least=0.75),
    'key': dict(middle=0.38, reach=0.05, share=0.2, knee=1.5, top=2.0, facing=0.0, least=1.0),
    'clock': dict(middle=0.17, reach=0.40, share=0.5, knee=1.6, top=2.6, facing=0.0, least=0.60),
    'hand': dict(middle=0.09, reach=0.10, share=0.2, knee=1.6, top=2.4, facing=0.0, least=1.0),
}


def shade(ao, least):
    return (least + (1.0 - least) * ao)[:, None]


def _snouts(cloud):
    """The head's own colours with the snout's brought to their brightness: it was made apart, and nearly white. (Its points lie after the head's:
    zkauba_flesh.pieces.)"""
    past = flesh.along(flesh.snouted(made.seen('snout', 40000)[0]))[0] > flesh.ENDS - 0.02
    snout = np.arange(len(cloud[2])) >= len(cloud[2]) - int(past.sum())
    c = np.array(cloud[2], float)
    c[snout] *= 1.15 * float(np.median(luma(c[~snout])) / np.median(luma(c[snout])))
    for on in (snout, ~snout):
        c[on] = matched(c[on], cast(c[on]), GREY, 0.85)
    return c


def worn(kind, p, n, ao, cloud):
    """A piece in its own colours: them, how light each is of its middle, and where on it as generated it lies."""
    how = dict(PIECES[kind])
    least = how.pop('least')
    c = cloud[2]
    if kind == 'head':
        c = _snouts(cloud)
    if kind in ('trunk', 'seg'):
        c = matched(c, cast(c), GREY, 0.85)
    col, lum, raw = own(p, n, (cloud[0], cloud[1], c, cloud[3]), **how)
    if kind in ('trunk', 'head', 'seg'):  # (and the blots left in it, which stood blue by moon)
        col = page_.toward(col, GREY, 0.5)
    return col * shade(ao, least), lum, raw


def coat(p, n, ao, mist, cloud):
    col, lum, _ = worn('coat', p, n, ao, cloud)
    elbow = np.exp(-(((np.abs(p[:, 0]) - 0.318) / 0.10) ** 2 + ((p[:, 1] - 1.06) / 0.10) ** 2)) * smooth(0.6, -0.3, n[:, 2])
    return _over(col, WORN * np.clip(lum, 0.4, 1.3)[:, None], 0.65 * elbow * (0.6 + 0.4 * mist(3.0, 3)))


def eye(p, n, own_light=0.32):
    """"Night-black, burning, almost irisless": black, and one wet point of light high in it."""
    out = p - p.mean(0)
    out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)
    side = np.sign(p[:, 0].mean())
    point = smooth(0.90, 0.985, out @ (np.array([0.30 * side, 0.52, 0.80]) / np.linalg.norm([0.30, 0.52, 0.80])))
    ring = 0.10 * smooth(0.30, 0.62, out[:, 2]) * smooth(0.98, 0.80, out[:, 2])
    col = _over(_over(np.tile(EYE, (len(p), 1)), _hex(0x3a3550), ring), GLINT, point)
    return col, own_light * point


def head(p, n, ao, mist, cloud):
    """His head, and laid over it the mouth under the snout and a paler lid round the black of each eye (dark ones were a skull's sockets)."""
    col, lum, _ = worn('head', p, n, ao, cloud)
    q = (p - flesh.SET) / flesh.HEAD
    s, off = flesh.along(q)
    snout = smooth(0.02, 0.12, s) * smooth(0.20, 0.13, off)
    lip = np.abs(q[:, 1] - flesh.mouth(q[:, 2]))
    inside = smooth(0.060, 0.022, lip) * smooth(0.09, 0.17, q[:, 2]) * (1.0 - smooth(0.20, 0.30, s) * snout)
    inside = inside * smooth(0.95, 0.55, ao * np.minimum(lum, 1.0))
    under = 0.55 * snout * smooth(-0.35, -0.85, n[:, 1]) + 0.65 * smooth(flesh.LONG - 0.050, flesh.LONG - 0.012, s) * snout
    col = _over(col, MOUTH * (0.45 + 0.50 * np.minimum(lum, 1.3) * ao)[:, None], np.maximum(under * 0.8, inside))
    lids = np.min([np.linalg.norm(q - at, axis=1) for at in flesh.eyes().values()], axis=0)
    return col * (1.0 + 0.45 * smooth(0.100, 0.066, lids))[:, None]


def clock(shell, p, n, ao, mist):
    import zkauba_clock as c
    col, lum, raw = worn('clock', p, n, ao, shell.cloud)
    if shell.name == 'case':
        within = (np.abs(p[:, 0]) < 0.9 * np.abs(shell.P[:, 0]).max()) & (n[:, 2] > 0.5) & (raw[:, 2] < 0.02)
        return _over(col, HOLLOW, 0.92 * within)
    r = np.hypot(raw[:, 0] - c.DIAL[0], raw[:, 1] - c.DIAL[1]) / c.RIM
    ahead = smooth(0.2, 0.6, n[:, 2])
    col = _over(col, GILT * np.clip(0.4 + 0.3 * lum, 0.45, 1.08)[:, None], smooth(1.08, 0.98, r) * ahead)
    col = _over(col, GRAIN, smooth(0.05, 0.02, np.abs(r - 0.96)) * ahead)
    return _over(col, HOLLOW, 0.75 * smooth(-0.3, -0.7, n[:, 2]))


def paint(surf, kit, skin, mod, sk):
    whole = mod.whole()

    def colour(shell, p, n, ao):
        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        if shell.name.startswith('eye'):
            return eye(p, n)
        if shell.name == 'skull':  # (what is seen through the mask's eyes)
            return np.tile(NIGHT, (len(p), 1)), None
        if shell.name in ('case', 'door'):
            return clock(shell, p, n, ao, mist), None
        if shell.name in ('coat', 'head'):
            return (coat if shell.name == 'coat' else head)(p, n, ao, mist, shell.cloud), None
        kind = 'leg' if shell.name.startswith('leg') else shell.kin if shell.kin in PIECES else shell.name
        col, _, _ = worn(kind, p, n, ao, shell.cloud)
        return col, PALLOR[kind] * smooth(0.10, 0.42, col.mean(1)) if kind in PALLOR else None
    return painted(surf, whole, colour)
