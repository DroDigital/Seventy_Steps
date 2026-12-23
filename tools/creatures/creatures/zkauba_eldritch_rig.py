"""
Zkauba out of his costume: the bones, and what each carries (docs/creature_models/zkauba.md, Phase 19a): "curiously articulated in a fashion mainly
insect-like yet not without a caricaturish resemblance to the human outline". A waist of three, legs with one joint more than a man's, four arms of
three lengths each that end in a black claw of two talons and a thumb, a jaw, a snout of six, the Silver Key in the upper right claw, and the clock.
A hand is L or R above, LL or LR below. The channels that move them are zkauba_solve.py's.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import zkauba_clock as clock
import zkauba_flesh as flesh
import zkauba_props as props
from rig import euler, qmul, qrot
from shelled import Shell
from zkauba_flesh import K
from zkauba_pieces import smooth, unit

SIDES = {'L': 1.0, 'R': -1.0}
HANDS = ('L', 'R', 'LL', 'LR')


def side(h):
    return SIDES[h[-1]]


def sided(h, x, y, z):
    return np.array([side(h) * x, y, z])


TRUNK = ('hips', 'spine', 'waist', 'chest', 'neck', 'head')
HEADS = {'hips': (0.0, 0.915, -0.005), 'spine': (0.0, 1.015, 0.008), 'waist': (0.0, 1.092, 0.022), 'chest': (0.0, 1.180, 0.005), 'neck': (0.0, 1.420, -0.045), 'head': (0.0, 1.560, -0.035)}
THIGH, SHIN, META, FOOT, TOE = (0.100, 0.862, 0.004), (0.137, 0.522, 0.056), (0.149, 0.312, -0.028), (0.153, 0.108, -0.050), (0.180, 0.034, 0.040)
TIPTOE = (0.196, 0.022, 0.118)
UPPER = {'clav': (0.060, 1.330, -0.030), 'arm': (0.200, 1.352, -0.050), 'fore': (0.352, 1.075, -0.100), 'carp': (0.418, 0.760, 0.030), 'hand': (0.446, 0.595, 0.095)}
LOWER = {'clav': (0.050, 1.170, 0.010), 'arm': (0.122, 1.205, 0.010), 'fore': (0.262, 0.990, 0.045), 'carp': (0.268, 0.768, 0.130), 'hand': (0.258, 0.650, 0.185)}
THICK = {'arm': (0.097, 1.10, 0.80), 'fore': (0.083, 1.05, 0.80), 'carp': (0.067, 1.0, 0.92)}  # each length's breadth, and how it tapers
CLAW = {'L': 0.320, 'R': 0.320, 'LL': 0.240, 'LR': 0.240}  # metres to a claw's own height as it was generated
SLIM = 0.80  # the lower arms beside the upper
ARMS = {h: tuple(b + h for b in ('clav', 'arm', 'fore', 'carp', 'hand')) for h in HANDS}
LEGS = {s: tuple(b + s for b in ('thigh', 'shin', 'meta', 'foot', 'toe')) for s in 'LR'}
CLAWS = {h: 'hand' + h for h in HANDS}
DIGITS = ('th', 'f1', 'f2')
CLAWED = {h: ('hand' + h, *(d + h + k for d in DIGITS for k in ('', '2'))) for h in HANDS}
TRUNKED = tuple(f'snout{k}' for k in range(6))
FLESH = tuple(n for n in (*TRUNK, 'jaw', *TRUNKED, *(b for h in HANDS for b in ARMS[h][:4]), *(b for s in 'LR' for b in LEGS[s]), *(b for h in HANDS for b in CLAWED[h])))
GROUPS = {'clock': clock.BONES, 'key': ('key',), 'low': tuple(b for h in ('LL', 'LR') for b in (*ARMS[h][:4], *CLAWED[h])), 'body': tuple(n for n in FLESH if not any(n in (*ARMS[h][:4], *CLAWED[h]) for h in ('LL', 'LR')))}

SEEN = {  # what comes out of the costume a part at a time (zkauba_change.py)
    'trunk': TRUNK[:4], 'head': ('neck', 'head', 'jaw', *TRUNKED), 'legs': tuple(b for s in 'LR' for b in LEGS[s]), 'armR': ARMS['R'][:4], 'clawR': CLAWED['R'], 'armL': ARMS['L'][:2],
    'foreL': ARMS['L'][2:3], 'clawL': ('carpL', *CLAWED['L']), 'low': tuple(b for h in ('LL', 'LR') for b in (*ARMS[h][:4], *CLAWED[h])),
}


def joints(h):
    return {k: sided(h, *p) for k, p in (UPPER if len(h) == 1 else LOWER).items()}


def _frame(h):
    j = joints(h)
    return props.frame(j['hand'] - j['carp'], sided(h, -0.80, -0.30, -0.35), h[-1])


FRAMES = {h: _frame(h) for h in HANDS}


def in_hand(h, a, f, p):
    """A place told in a claw's frame."""
    return joints(h)['hand'] + np.array([a, f, p]) @ FRAMES[h]


KEYWAY_ = unit(np.array([0.10, 0.97, 0.16]))  # the way the key's bit points, in the claw's own frame: on along the arm, as a key is held to a lock
KEYAT = in_hand('R', 0.010, 0.172, 0.004)
KEYWAY = unit(KEYWAY_ @ FRAMES['R'])


def key_axes():
    up = -KEYWAY
    through = unit(np.cross(FRAMES['R'][0], up))
    return np.stack([np.cross(up, through), up, through])


@lru_cache(maxsize=1)
def carried_breast():
    """How his breast is turned and where it is, as he is carried (zkauba_eldritch_life.rest): his hands are told in that pose."""
    from zkauba_eldritch_life import rest
    b = rest()
    q, p = euler(0.0, 0.0, 0.0), np.asarray(HEADS['hips'], float) + b['hips']
    for n, after in zip(TRUNK, (*TRUNK[1:], None)):
        q = qmul(q, euler(*b['hips_rot' if n == 'hips' else n]))
        if n == 'chest':
            return q, p
        p = p + qrot(q, np.asarray(HEADS[after], float) - HEADS[n])


def snout_at(s):
    return flesh.set_on(flesh.ROOT + s * flesh.DOWN)


STARTS = np.linspace(0.095, 0.415, 6)  # how far along the snout each of its joints is (heads' heights)


def bones(sk):
    sk.bone('root', None, (0.0, 0.0, 0.0), (0.0, 0.3, 0.0))
    up = 'root'
    for n, after in zip(TRUNK, (*TRUNK[1:], None)):
        sk.bone(n, up, HEADS[n], HEADS[after] if after else (0.0, 1.78, 0.0))
        up = n
    sk.bone('jaw', 'head', flesh.set_on((0.0, 0.350, 0.090)), flesh.set_on((0.0, 0.190, 0.330)))
    for k, n in enumerate(TRUNKED):
        sk.bone(n, 'head' if k == 0 else TRUNKED[k - 1], snout_at(STARTS[k]), snout_at(STARTS[k + 1] if k < 5 else flesh.LONG))
    for h in HANDS:
        j = joints(h)
        order = ('clav', 'arm', 'fore', 'carp', 'hand')
        for k, n in enumerate(order):
            sk.bone(n + h, 'chest' if k == 0 else order[k - 1] + h, j[n], j[order[k + 1]] if k < 4 else in_hand(h, 0.0, 0.06, 0.0))
        for d, (a, b, c) in props.joints(j['hand'], FRAMES[h], CLAW[h]).items():
            sk.bone(d + h, 'hand' + h, a, b)
            sk.bone(d + h + '2', d + h, b, c)
    for s in 'LR':
        chain = [THIGH, SHIN, META, FOOT, TOE, TIPTOE]
        for k, n in enumerate(LEGS[s]):
            sk.bone(n, 'hips' if k == 0 else LEGS[s][k - 1], sided(s, *chain[k]), sided(s, *chain[k + 1]))
    sk.bone('key', 'handR', KEYAT, KEYAT + 0.09 * KEYWAY)
    clock.bones(sk)
    return sk


# -- what each bone carries ----------------------------------------------------------------------------------------------------------------------


def trunk_shares(q):
    """By the place on the trunk as generated (one high)."""
    x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]
    s = np.where(q[:, 0] >= 0.0, 1.0, -1.0)
    leg = smooth(0.605, 0.520, y + 0.25 * np.maximum(0.0, 0.055 - x))
    leg = np.where(y < 0.50, 1.0, leg)
    knee, hock = smooth(0.372, 0.306, y), smooth(0.232, 0.176, y)
    ankle = smooth(0.092, 0.052, y)
    toe = ankle * smooth(-0.005, 0.045, z)
    out = {}
    for name, sign in SIDES.items():
        own = np.where(s == sign, leg, 0.0)
        for n, w in (('thigh', 1.0 - knee), ('shin', knee * (1.0 - hock)), ('meta', hock * (1.0 - ankle)), ('foot', ankle - toe), ('toe', toe)):
            out[n + name] = own * w
    rest = 1.0 - leg
    a, b, c, d = smooth(0.628, 0.682, y), smooth(0.684, 0.732, y), smooth(0.742, 0.800, y), smooth(0.915, 0.965, y) * smooth(0.10, 0.06, x)
    clav = {n: np.where(s == sign, 0.85 * smooth(0.070, 0.130, x) * smooth(0.80, 0.85, y), 0.0) * (1.0 - d) for n, sign in SIDES.items()}
    ribs = {n: np.where(s == sign, 0.60 * np.exp(-(((x - 0.082) / 0.035) ** 2 + ((y - 0.778) / 0.040) ** 2)), 0.0) * c for n, sign in SIDES.items()}
    out['hips'], out['spine'], out['waist'] = rest * (1.0 - a), rest * (a - b), rest * (b - c)
    high = rest * (c - d)
    out['neck'] = rest * d
    for n in 'LR':
        out['clav' + n], out['clavL' + n] = high * clav[n], high * ribs[n]
    out['chest'] = high * np.maximum(0.0, 1.0 - sum(clav.values()) - sum(ribs.values()))
    return {k: np.maximum(v, 0.0) for k, v in out.items()}


def head_shares(q):
    """By the place in the head's own frame."""
    y, z = q[:, 1], q[:, 2]
    s, off = flesh.along(q)
    lip = y - flesh.mouth(z)
    long_ = smooth(STARTS[0] - 0.035, STARTS[0] + 0.025, s) * smooth(-0.030, 0.0, lip + np.where(s > 0.24, 1.0, 0.0)) * smooth(0.20, 0.16, off)
    out = {}
    t = np.clip((s - STARTS[0]) / (STARTS[1] - STARTS[0]), 0.0, 5.0)
    for k, n in enumerate(TRUNKED):
        out[n] = long_ * np.maximum(0.0, 1.0 - np.abs(t - 0.5 - k)) if 0 < k < 5 else long_ * (smooth(1.5, 0.5, t) if k == 0 else smooth(4.5, 5.5, t))
    total = sum(out.values())
    for n in out:
        out[n] = out[n] * long_ / np.maximum(total, 1e-6)
    jaw = (1.0 - long_) * smooth(0.012, -0.012, lip) * smooth(0.055, 0.170, z) * smooth(0.02, 0.10, y + 0.25 * z)
    neck = (1.0 - long_ - jaw) * smooth(0.370, 0.200, y + 0.35 * np.maximum(0.0, z + 0.05))
    out['jaw'], out['neck'] = jaw, neck
    out['head'] = np.maximum(0.0, 1.0 - long_ - jaw - neck)
    return out


def shells():
    d = flesh.pieces()
    out = []
    for name, shares, far in (('trunk', trunk_shares, (0.46, 0.20)), ('head', head_shares, (0.46, 0.20))):
        p, t, c = d[name]
        out.append(Shell(name, p, t, c, shares(c[3]), far=far))
    for s in 'LR':
        p, t, c = d['eye' + s]
        out.append(Shell('eye' + s, p, t, c, {'head': 1.0}, far=(0.5, 0.24)))
    for h in ('R', 'L', 'LR', 'LL'):
        j, slim = joints(h), 1.0 if len(h) == 1 else SLIM
        for n, after in (('arm', 'fore'), ('fore', 'carp'), ('carp', 'hand')):
            wide, a, b = THICK[n]
            out.append(props.segment(n + h, j[n], j[after], wide * slim, n + h, taper=(a, b)))
        own = {'wrist': 'hand' + h, **{k: (k + h, k + h + '2') for k in DIGITS}}
        out += props.claw('claw' + h, j['hand'], FRAMES[h], CLAW[h], h[-1], own)
    out.append(props.key(KEYAT, key_axes(), 'key'))
    return out + clock.shells()
