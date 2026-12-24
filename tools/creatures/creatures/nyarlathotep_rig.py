"""
The Black Pharaoh's joints, and what carries each point of his pieces (docs/creature_models/nyarlathotep.md, Phase 20e). A biped (biped.py) whose legs
are never seen: they walk inside a robe closed all round to the floor (drape.py), which has a curtain down its front of two leaves (`curt<S>`), and in it
a screen. His sleeves hang from his arms by two short chains each; his face is a mask on a bone of its own (`mask`) that carries the crown; the neck and
the back of the head behind it are another's (`nape`), for there is nothing there when the face is off. Metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import hypnos_fingers as fingers
import nyarlathotep_arm as arm
import nyarlathotep_hands as hands
import nyarlathotep_pieces as at
import shells
from shells import smooth

_mean = lambda a, b: tuple(tuple(float(v) for v in (hands.line(a)[k] + hands.line(b)[k]) / 2) for k in (0, 3))  # noqa: E731
_v = lambda p: tuple(float(x) for x in p)  # noqa: E731
_hand = lambda *p: at.arm_place(np.array([p]))[0]  # noqa: E731
J = {
    'hips': (0.0, 1.180, 0.000), 'spine': (0.0, 1.330, 0.004), 'chest': (0.0, 1.500, -0.004), 'neck': (0.0, 1.775, -0.022),
    'head': (0.0, 1.888, -0.014), 'crown': (0.0, 2.110, 0.000), 'jaw': (0.0, 1.905, 0.018), 'chin': (0.0, 1.860, 0.100),
    'clav': (0.040, 1.735, -0.030), 'shoulder': _v(at.SHOULDER), 'elbow': _v(at.ELBOW), 'wrist': _v(_hand(*arm.WRIST)),
    'knuckle': _v(_hand(0.028, 0.790, -0.004)), 'f1': _mean('in', 'mi'), 'f2': _mean('ri', 'pi'), 'th': (_v(hands.line('th')[0]), _v(hands.line('th')[3])),
    'palm': _v(at.PALM),
    'thigh': (0.095, 1.130, 0.000), 'knee': (0.100, 0.640, 0.020), 'ankle': (0.098, 0.105, -0.040), 'heel': -0.105,
    'ball': (0.108, 0.030, 0.085), 'toe': (0.112, 0.024, 0.155),
}
TOP, HEM, FOLD = 1.255, 0.012, 0.50
ROWS = (1.255, 0.95, 0.65, 0.35, 0.14, 0.012)  # the heights the robe's outline is read at
CURT = [f'curt{s}{k}' for s in 'LR' for k in ('', '2')]
SLEEVES = [f'slv{a}{s}{k}' for s in 'LR' for a in 'ab' for k in ('', '2')]
SLEEVE_AT = {'a': 0.30, 'b': 0.84}  # how far down the upper arm each hangs from


def _outline():
    """The robe's half breadths and its middle at the heights asked for, its folds passed over."""
    q = at.robe_place(at.PIECES.whole('robe')[0])
    out = []
    for y in ROWS:
        r = q[np.abs(q[:, 1] - max(y, 0.03)) < 0.015]
        lo, hi = np.percentile(r, [2, 98], 0)
        out.append((y, float(max(-lo[0], hi[0])), float(hi[2] - lo[2]) / 2, float(hi[2] + lo[2]) / 2))
    return out


OUTLINE = _outline()
_TABLE = np.array(OUTLINE)[::-1]


def outline(y):
    """(half across, half along, its middle) at a height."""
    return tuple(float(np.interp(y, _TABLE[:, 0], _TABLE[:, k])) for k in (1, 2, 3))


def around(deg, y):
    across, along, mid = outline(y)
    t = np.radians(deg)
    return np.array([across * np.sin(t), y, along * np.cos(t) + mid])


TAILS = [(f'tail{n}', around(45.0 * k, TOP), around(45.0 * k, HEM)) for k, n in enumerate(drape.NAMES)]
MID = TOP + (HEM - TOP) * FOLD


def sleeve_line(a, s='L'):
    """A sleeve's chain at rest: under the arm, half way down, at its hem."""
    t = SLEEVE_AT[a]
    top = at.SHOULDER + at.OUT * at.UPPER * t - [0.0, 0.085, 0.0]
    deep = 0.145 if a == 'a' else 0.185
    line = np.array([top, top - [0.0, deep * 0.5, 0.0], top - [0.0, deep, 0.0]])
    return line * ([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])


HOLD = _hand(0.028, 0.770, 0.047) * [-1.0, 1.0, 1.0]  # in the right hand, the middle of what it is closed on
STAFF = np.array([0.0, 0.0, 1.0])  # and which way the thing held stands up out of it at rest: by the thumb


def instrument_place(p):
    p = np.asarray(p, float)
    side = at.PALM * [-1.0, 1.0, 1.0]
    other = np.cross(STAFF, side)
    return HOLD + STAFF * ((p[:, 1] - at.GRIP) * at.ROD)[:, None] + side * (p[:, 0] * at.ROD)[:, None] + other * (p[:, 2] * at.ROD)[:, None]


SCREEN = np.array([0.0, 0.86, 0.045])  # the middle of what is lit in the robe


def bones(sk):
    biped.long_skirts(sk, TAILS, FOLD)
    fingers.add(sk, hands)
    for s in 'LR':
        x = 0.030 if s == 'L' else -0.030
        z = float(around(0.0, 1.10)[2])
        sk.bone('curt' + s, 'tailF', (x, 1.130, z - 0.01), (x, MID, float(around(0.0, MID)[2]) - 0.01))
        sk.bone(f'curt{s}2', 'tailF2', (x, MID, float(around(0.0, MID)[2]) - 0.01), (x, 0.03, float(around(0.0, 0.03)[2]) - 0.01))
        for a in 'ab':
            line = sleeve_line(a, s)
            sk.bone(f'slv{a}{s}', 'arm' + s, _v(line[0]), _v(line[1]))
            sk.bone(f'slv{a}{s}2', f'slv{a}{s}', _v(line[1]), _v(line[2]))
    sk.bone('screen', 'hips', _v(SCREEN), _v(SCREEN + [0.0, 0.25, 0.0]))
    sk.bone('mask', 'head', J['head'], (0.0, 2.020, 0.100))
    sk.bone('pshent', 'mask', _v(at.BROW + [0.0, 0.0, -0.11]), _v(at.BROW + [0.0, 0.52, -0.13]))
    sk.bone('nape', 'head', J['head'], (0.0, 1.990, -0.080))
    sk.bone('instrument', 'handR', _v(HOLD), _v(HOLD + STAFF * 0.12))
    sk.bone('works', 'instrument', _v(HOLD + STAFF * 0.12), _v(HOLD + STAFF * 0.44))


# -- what carries each point --------------------------------------------------------------------------------------------------------------------------


def robe_shares(p):
    p = np.asarray(p, float)
    x, y, z = p.T
    a, q = np.abs(x), at.robe_place(p)
    out = {}
    give = lambda n, v: out.__setitem__(n, out.get(n, 0.0) + v)  # noqa: E731
    # the skirt: its two nearest columns, folding at the knee; the leaves of the curtain at its front
    skirt = smooth(0.605, 0.560, y)
    deg = np.degrees(np.arctan2(q[:, 0], (q[:, 2] - np.interp(q[:, 1], _TABLE[:, 0], _TABLE[:, 3])) * np.interp(q[:, 1], _TABLE[:, 0], _TABLE[:, 1] / _TABLE[:, 2]))) % 360.0
    low = smooth(MID + 0.10, MID - 0.10, q[:, 1])
    leaf = smooth(0.070, 0.012, a) * smooth(at.HIGH + 0.005, at.HIGH - 0.10, y) * smooth(0.012, 0.034, z)
    for k, n in enumerate(drape.NAMES):
        near = np.clip(1.0 - np.abs((deg / 45.0 - k + 4.0) % 8.0 - 4.0), 0.0, 1.0)
        give(f'tail{n}', skirt * (1.0 - leaf) * near * (1.0 - low))
        give(f'tail{n}2', skirt * (1.0 - leaf) * near * low)
    for s, sign in (('L', 1.0), ('R', -1.0)):
        on = (x * sign > 0) * 1.0
        give('curt' + s, skirt * leaf * on * (1.0 - low))
        give(f'curt{s}2', skirt * leaf * on * low)
    # the arms and their sleeves
    w = smooth(0.082, 0.128, a) * smooth(0.60, 0.66, y)
    t = np.clip((a - at.PIVOT[0]) * at.WIDE / at.UPPER, 0.0, 1.0)
    hangs = np.maximum(at.PIVOT[1] - y - at.SLEEVE, 0.0) * 2.04
    f = w * smooth(0.004, 0.055, hangs)
    down = smooth(0.06, 0.14, hangs)
    b = smooth(SLEEVE_AT['a'], SLEEVE_AT['b'], t)
    cape = smooth(0.128, 0.082, a) * smooth(0.055, 0.090, a) * smooth(0.700, 0.760, y)  # (the shoulder's own)
    for s, sign in (('L', 1.0), ('R', -1.0)):
        on = (x * sign > 0) * 1.0
        for n, v in (('a', 1.0 - b), ('b', b)):
            give(f'slv{n}{s}', on * f * v * (1.0 - down))
            give(f'slv{n}{s}2', on * f * v * down)
        give('arm' + s, on * (w - f))
        give('clav' + s, on * cape * 0.75)
    left = 1.0 - skirt - w - cape * 0.75
    lvl = np.interp(q[:, 1], (1.22, J['spine'][1], J['chest'][1], 1.70), (0.0, 1.0, 2.0, 3.0))
    for n, v in shells.steps(lvl, ['hips', 'spine', 'chest'], 0.5).items():
        give(n, np.clip(left, 0.0, 1.0) * v)
    return out


def nape_shares(p):
    """The neck is the neck's; what is over it, and goes when the face goes, `nape`'s."""
    y = np.asarray(p, float)[:, 1]
    up, low = smooth(0.16, 0.40, y), smooth(0.10, 0.02, y)
    return {'neck': (1.0 - up) * (1.0 - 0.5 * low), 'chest': (1.0 - up) * 0.5 * low, 'nape': up}


ONE = lambda bone: lambda p: {bone: np.ones(len(p))}  # noqa: E731


def instrument_shares(p):
    head = smooth(0.470, 0.495, np.asarray(p, float)[:, 1])
    return {'instrument': 1.0 - head, 'works': head}


_ARM = lambda s: lambda p: arm.shares(p, 'arm' + s, 'fore' + s, 'hand' + s, lambda n, j: f'{n}{j}{s}')  # noqa: E731
LAID = shells.Laid(at.PIECES, [
    shells.Shell('robe', 'robe', at.robe_place, robe_shares), shells.Shell('mask', 'mask', at.head_place, ONE('mask')),
    shells.Shell('nape', 'nape', at.head_place, nape_shares), shells.Shell('crown', 'crown', at.crown_place, ONE('pshent')),
    shells.Shell('panel', 'panel', at.panel_place, ONE('pshent')), shells.Shell('instrument', 'instrument', instrument_place, instrument_shares),
    shells.Shell('armL', 'arm', lambda p: at.arm_place(p, 'L'), _ARM('L')), shells.Shell('armR', 'arm', lambda p: at.arm_place(p, 'R'), _ARM('R')),
])
