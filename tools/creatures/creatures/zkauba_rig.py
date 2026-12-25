"""
Zkauba in his costume: the bones, and what each carries (docs/creature_models/zkauba.md, Phase 19a). A man's, with one joint more in each leg
than a man has, two that stir under the ribs of the coat, the skirts of it in eight columns, a mask and a hat that can slip on the head, and
in each mitten the claw that wears it, drawn small. The clock he goes about in stands on bones of its own (zkauba_clock.py).
"""

from __future__ import annotations

import numpy as np

import zkauba_clock as clock
import zkauba_dress as dress
import zkauba_props as props
from rig import euler, qmul, qrot, quat
from shelled import Shell
from zkauba_pieces import smooth, unit

SIDES = {'L': 1.0, 'R': -1.0}


def sided(s, x, y, z):
    return np.array([SIDES[s] * x, y, z])


TRUNK = ('hips', 'spine', 'chest', 'neck', 'head')
HEADS = {'hips': (0.0, 0.94, 0.010), 'spine': (0.0, 1.07, 0.010), 'chest': (0.0, 1.22, 0.005), 'neck': (0.0, 1.425, 0.000), 'head': (0.0, 1.500, 0.000)}
CLAV, ARM, FORE, HAND = (0.045, 1.395, 0.010), (0.205, 1.350, 0.018), (0.316, 1.060, 0.058), (0.398, 0.765, 0.086)
THIGH, SHIN, META, FOOT, TOE = (0.125, 0.900, 0.008), (0.142, 0.480, 0.022), (0.158, 0.275, 0.000), (0.176, 0.085, -0.022), (0.206, 0.032, 0.088)
TIPTOE = (0.222, 0.020, 0.165)
RIB = (0.165, 1.110, 0.080)
CLAW = 0.250  # metres to a claw's own height as it was generated
FOREARM = 0.36  # of the ringed shaft behind it, up the sleeve
ARMS = {s: ('clav' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s in 'LR'}
LEGS = {s: tuple(b + s for b in ('thigh', 'shin', 'meta', 'foot', 'toe')) for s in 'LR'}
CLAWS = {s: 'wrist' + s for s in 'LR'}
DIGITS = ('th', 'f1', 'f2')
CLAWED = {s: ('wrist' + s, *(d + s + k for d in DIGITS for k in ('', '2'))) for s in 'LR'}
COLUMNS = ('F', 'FL', 'L', 'BL', 'B', 'BR', 'R', 'FR')  # the skirts of the coat, from straight ahead round by his left
SKIRTS = tuple(f'tail{n}{k}' for n in COLUMNS for k in ('', '2'))
CLOTH = ('hips', 'spine', 'chest', 'neck', 'clavL', 'clavR', 'ribL', 'ribR')
GROUPS = {'clock': clock.BONES, **{'claw' + s: CLAWED[s] for s in 'LR'}, 'skull': ('head',), 'key': ('key',), 'coat': CLOTH, **{'leg' + s: LEGS[s][:3] for s in 'LR'}}
WAIST, FOLD, HEM = 0.900, 0.610, 0.339  # the heights the skirts hang from, fold at and end at
ROUND = ((0.90, 0.255, 0.185), (0.61, 0.285, 0.193), (0.339, 0.306, 0.196))  # half their breadth and depth at each
MIDZ = 0.018
ENDS = {'L': ((0.075, 1.400, 0.110), (0.085, 1.230, 0.120), (0.095, 1.020, 0.120)), 'R': ((-0.070, 1.400, 0.110), (-0.080, 1.230, 0.120), (-0.090, 1.020, 0.120))}


def hand_frame(s):
    """A mitten at rest: the way of its fingers (on down the sleeve), its palm toward him and a little back."""
    return props.frame(np.array(sided(s, *HAND)) - sided(s, *FORE), sided(s, -0.86, -0.20, -0.45), s)


FRAMES = {s: hand_frame(s) for s in 'LR'}


def column(n, y):
    a = np.radians(45.0 * COLUMNS.index(n))
    ys, wide, deep = np.array(ROUND)[::-1].T
    return np.array([np.interp(y, ys, wide) * np.sin(a), y, MIDZ + np.interp(y, ys, deep) * np.cos(a)])


def in_hand(s, a, f, p):
    """A place told in a mitten's frame."""
    return sided(s, *HAND) + np.array([a, f, p]) @ FRAMES[s]


KEYAT = in_hand('R', 0.058, 0.142, 0.030)  # between the thumb and the wool, which never quite close on it
KEYWAY = unit(np.array([0.42, 0.86, 0.30]) @ FRAMES['R'])  # the way its bit points
KEYFLAT = unit(np.cross(KEYWAY, np.array([0.0, 0.25, 0.97]) @ FRAMES['R']))


def key_axes():
    up = -KEYWAY
    through = unit(np.cross(KEYFLAT, up))
    return np.stack([np.cross(up, through), up, through])


def bones(sk):
    sk.bone('root', None, (0.0, 0.0, 0.0), (0.0, 0.3, 0.0))
    up = 'root'
    for n, after in zip(TRUNK, (*TRUNK[1:], None)):
        sk.bone(n, up, HEADS[n], HEADS[after] if after else (0.0, 1.70, 0.02))
        up = n
    sk.bone('mask', 'head', (0.0, 1.700, 0.085), (0.0, 1.50, 0.12), kin=())
    sk.bone('hat', 'head', (0.0, 1.690, 0.010), (0.0, 1.83, 0.01))
    for s in 'LR':
        at = lambda p, s=s: sided(s, *p)  # noqa: E731
        sk.bone('clav' + s, 'chest', at(CLAV), at(ARM))
        sk.bone('arm' + s, 'clav' + s, at(ARM), at(FORE))
        sk.bone('fore' + s, 'arm' + s, at(FORE), at(HAND))
        sk.bone('hand' + s, 'fore' + s, at(HAND), in_hand(s, 0, 0.11, 0))
        sk.bone('mitt' + s, 'hand' + s, in_hand(s, -0.01, 0.115, 0.0), in_hand(s, -0.01, 0.215, 0.0))
        sk.bone('thm' + s, 'hand' + s, in_hand(s, 0.045, 0.060, 0.0), in_hand(s, 0.085, 0.135, 0.0))
        sk.bone('wrist' + s, 'hand' + s, at(HAND), in_hand(s, 0, 0.05, 0))
        for d, (a, b, c) in props.joints(at(HAND), FRAMES[s], CLAW).items():
            sk.bone(d + s, 'wrist' + s, a, b)
            sk.bone(d + s + '2', d + s, b, c)
        sk.bone('rib' + s, 'chest', at(RIB), at(np.array(RIB) + [0.0, 0.0, 0.12]))
        for k, n in enumerate(('muf' + s, 'muf' + s + '2')):
            sk.bone(n, 'chest' if k == 0 else 'muf' + s, ENDS[s][k], ENDS[s][k + 1])
        chain = [THIGH, SHIN, META, FOOT, TOE, TIPTOE]
        for k, n in enumerate(LEGS[s]):
            sk.bone(n, 'hips' if k == 0 else LEGS[s][k - 1], at(chain[k]), at(chain[k + 1]))
    for n in COLUMNS:
        sk.bone('tail' + n, 'hips', column(n, WAIST), column(n, FOLD))
        sk.bone(f'tail{n}2', 'tail' + n, column(n, FOLD), column(n, HEM))
    sk.bone('key', 'handR', KEYAT, KEYAT + 0.09 * KEYWAY)
    clock.bones(sk)
    return sk


# -- the coat hanging on him -------------------------------------------------------------------------------------------------------------------

SPREAD = 84.0  # degrees from straight down the skirts of the empty coat lie at
TROUSER = 0.165  # metres round the middle of a leg that the coat must clear


def _pushed(points, top, out, hung, clear):
    """The angle (degrees from straight down, toward `out`) a column hung at `top` must stand at for the legs' `points` to be within the coat, drawn
    as tight round them as a string; at least `hung`."""
    q = points - top
    drop = np.maximum(-q[:, 1], 0.05)
    need = np.degrees(np.arctan2(q[:, [0, 2]] @ out + clear, drop))
    on = smooth(0.0, 0.10, -q[:, 1])
    return float(max(hung, np.max(hung + on * np.maximum(need - hung, 0.0))))


def skirts(pose, ch):
    """The coat's columns: they hang straight down, each pushed out by the leg that comes against it, and led by what is keyed (`skirt`: a lean
    the whole of them has, pitch and roll; `sway`: a wave round them, how deep and where in its turn; `flare`; `fold`: their lower half drawn
    in; `tight`: the whole coat drawn in about him; `limp`: the coat empty, and its skirts spread flat about it)."""
    hq, hp = pose.world[pose.at['hips']]
    back = np.append(-hq[:3], hq[3])
    legs = []
    for s in 'LR':
        a, b, c = (qrot(back, pose.world[pose.at[n + s]][1] - hp) + pose.R('hips') for n in ('thigh', 'shin', 'meta'))
        legs += [a + (b - a) * t for t in (0.35, 0.6, 0.85, 1.0)] + [b + (c - b) * t for t in (0.3, 0.6, 0.9)]
    legs = np.array(legs)
    hang = qrot(qmul(back, pose.world[pose.at['root']][0]), np.array([0.0, -1.0, 0.0]))
    drop = np.degrees([np.arctan2(hang[0], -hang[1]), np.arctan2(hang[2], -hang[1])])
    lean, wave = ch.v('skirt'), ch.v('sway', (0.0, 0.0))[:2]
    flare, fold, limp = (float(ch.v(k, (0.0,)).ravel()[0]) for k in ('flare', 'fold', 'limp'))
    tight = float(ch.v('tight', (0.0,)).ravel()[0])
    clear, flare = TROUSER * (1.0 - 0.62 * tight), flare - 15.0 * tight
    for k, n in enumerate(COLUMNS):
        a = np.radians(45.0 * k)
        out = unit(np.array([np.sin(a) / ROUND[1][1], np.cos(a) / ROUND[1][2]]))  # (square to the cloth there)
        top, mid, low = column(n, WAIST), column(n, FOLD), column(n, HEM)
        rest = [np.degrees(np.arctan2((q - p)[[0, 2]] @ out, (p - q)[1])) for p, q in ((top, mid), (mid, low))]
        own = 0.9 * float(drop @ out) + float(out @ [lean[2], lean[0]]) + flare
        ripple = 2 * np.pi * (wave[1] - k / 8.0)
        up, down = ch.v('tail' + n), ch.v(f'tail{n}2')
        high = _pushed(legs, top, out, rest[0] + own + wave[0] * np.sin(ripple), clear)
        high += limp * (SPREAD - high) + up[0]
        r = np.radians(high)
        long_ = np.linalg.norm(mid - top)
        at = top + [out[0] * long_ * np.sin(r), -long_ * np.cos(r), out[1] * long_ * np.sin(r)]
        under = _pushed(legs, at, out, rest[1] + own + 0.30 * (high - rest[0] - own) + 1.7 * wave[0] * np.sin(ripple - 0.9) - fold, clear)
        under += limp * (SPREAD + 6.0 - under) + down[0]
        across = np.array([out[1], 0.0, -out[0]])
        roll = np.array([out[0], 0.0, out[1]])
        pose._put('tail' + n, qmul(quat(across, rest[0] - high), quat(roll, up[2])))
        pose._put(f'tail{n}2', qmul(quat(across, (rest[1] - under) - (rest[0] - high)), quat(roll, down[2])))


# -- what each bone carries ----------------------------------------------------------------------------------------------------------------------


def _along(p, a, b):
    d = np.asarray(b, float) - a
    return ((p - a) @ d) / (d @ d)


def coat_shares(p):
    x, y = np.abs(p[:, 0]), p[:, 1]
    s = np.sign(p[:, 0])
    edge = np.interp(y / dress.K, *np.array(dress.APART).T) * dress.K
    soft = np.interp(y, [1.16, 1.24, 1.36, 1.44], [0.004, 0.035, 0.055, 0.05])
    sleeve = smooth(-soft, soft, x - edge) * smooth(1.47, 1.40, y)
    out = {}
    body = 1.0 - sleeve
    for name, sign in SIDES.items():
        own = np.where(s == sign, sleeve, 0.0)
        q = p * [sign, 1.0, 1.0]
        t = _along(q, np.array(ARM), np.array(FORE))
        low = smooth(0.80, 1.22, t)
        out['arm' + name] = own * (1.0 - low)
        out['fore' + name] = own * low
        near = np.where(s == sign, body, 0.0) * smooth(0.07, 0.17, x) * smooth(1.22, 1.36, y)
        out['clav' + name] = 0.85 * near
        rib = np.exp(-(((q - RIB) / [0.085, 0.10, 0.12]) ** 2).sum(1)) * np.where(s == sign, body, 0.0)
        out['rib' + name] = 0.9 * rib
    left = body - sum(out[n + s] for n in ('clav', 'rib') for s in 'LR')
    high = smooth(1.10, 1.25, y)
    mid = smooth(0.97, 1.08, y) * (1.0 - high)
    collar = 0.35 * smooth(1.42, 1.50, y)
    out['neck'], out['chest'], out['spine'] = left * high * collar, left * high * (1.0 - collar), left * mid
    skirt = left * (1.0 - high - mid)
    hung = smooth(0.95, 0.80, y)
    out['hips'] = skirt * (1.0 - hung)
    a = (np.degrees(np.arctan2(p[:, 0] / 0.30, (p[:, 2] - MIDZ) / 0.195)) / 45.0) % 8.0
    fold = smooth(FOLD + 0.06, FOLD - 0.06, y)
    for k, n in enumerate(COLUMNS):
        w = np.maximum(0.0, 1.0 - np.abs((a - k + 4.0) % 8.0 - 4.0)) * skirt * hung
        out['tail' + n], out[f'tail{n}2'] = w * (1.0 - fold), w * fold
    return out


def leg_shares(p, s):
    y, z = p[:, 1], p[:, 2]
    knee, hock, ankle = smooth(0.55, 0.42, y), smooth(0.315, 0.235, y), smooth(0.125, 0.070, y)
    toe = ankle * smooth(0.055, 0.115, z)
    return {'thigh' + s: 1.0 - knee, 'shin' + s: knee * (1.0 - hock), 'meta' + s: hock * (1.0 - ankle), 'foot' + s: ankle - toe, 'toe' + s: toe}


def muffler_shares(p):
    ring = smooth(1.375, 1.425, p[:, 1])
    out = {'neck': ring * 0.6, 'chest': ring * 0.4}
    for s, sign in SIDES.items():
        own = np.where(np.sign(p[:, 0]) == sign, 1.0 - ring, 0.0)
        low = smooth(1.28, 1.18, p[:, 1])
        out['muf' + s], out[f'muf{s}2'] = own * (1.0 - low), own * low
    return out


def drawn_in(p, s):
    """A trouser leg as it is under the coat, where it is not seen: narrower than it was made, so that the coat need not go so far to clear it."""
    chain = np.array([THIGH, SHIN, META]) * [SIDES[s], 1.0, 1.0]
    mid = np.stack([np.interp(p[:, 1], chain[::-1, 1], chain[::-1, k]) for k in (0, 2)], 1)
    thin = 1.0 - 0.42 * smooth(0.36, 0.58, p[:, 1])
    out = p.copy()
    out[:, [0, 2]] = mid + (p[:, [0, 2]] - mid) * thin[:, None]
    return out


MITTEN = dress.MITTEN


def mitten_place(q, s, n=False):
    """The mitten as generated (its fingers up, its palm behind it, its thumb to his right) on a hand."""
    q = np.asarray(q, float)
    own = np.stack([-q[:, 0], q[:, 1] - (0.0 if n else 0.14), -q[:, 2]], 1)
    return own @ FRAMES[s] if n else sided(s, *HAND) + MITTEN * (own + [-0.03, 0.0, 0.0]) @ FRAMES[s]


def mitten_shares(q, s):
    """By its place as generated."""
    thumb = smooth(-0.15, -0.23, q[:, 0] + 0.35 * (q[:, 1] - 0.40)) * smooth(0.30, 0.42, q[:, 1])
    pad = smooth(0.48, 0.64, q[:, 1]) * (1.0 - thumb)
    return {'thm' + s: thumb, 'mitt' + s: pad, 'hand' + s: 1.0 - thumb - pad}


def shells():
    d = dress.pieces()
    dense = dress.place(dress._cut()['coatP'])
    out = [Shell('coat', d['coat'][0], d['coat'][1], d['coat'][2], coat_shares(dense), skin=dense, far=(0.46, 0.20))]
    for s in 'LR':
        p, t, c = d['leg' + s]
        out.append(Shell('leg' + s, drawn_in(p, s), t, (drawn_in(c[0], s), *c[1:]), leg_shares(c[0], s), far=(0.42, 0.18)))
    for name, shares in (('mask', {'mask': 1.0}), ('hat', {'hat': 1.0}), ('skull', {'head': 1.0}), ('eyeL', {'head': 1.0}), ('eyeR', {'head': 1.0})):
        p, t, c = d[name]
        out.append(Shell(name, p, t, c, shares, far=(0.5, 0.24)))
    p, t, c = d['muffler']
    out.append(Shell('muffler', p, t, c, muffler_shares(c[0]), far=(0.42, 0.18)))
    p, t, (_, n, colour, raw) = d['mitten']
    for s in 'RL':
        cloud = (mitten_place(raw, s), mitten_place(n, s, True), colour, raw)
        out.append(Shell('mitten' + s, mitten_place(p, s), t if s == 'R' else t[:, ::-1], cloud, mitten_shares(raw, s), kin='mitten', far=(0.45, 0.2)))
        own = {'wrist': 'wrist' + s, **{k: (k + s, k + s + '2') for k in DIGITS}}
        out += props.claw('claw' + s, sided(s, *HAND), FRAMES[s], CLAW, s, own)
        back = sided(s, *HAND) - FRAMES[s][1] * FOREARM
        out.append(props.segment('stalk' + s, back, sided(s, *HAND) - FRAMES[s][1] * 0.045, 0.050, 'wrist' + s, taper=(1.1, 0.8)))
    out.append(props.key(KEYAT, key_axes(), 'key'))
    return out + clock.shells()
