"""
The Crawling Chaos's joints, and what carries each point of its pieces (docs/creature_models/nyarlathotep.md, Phase 20e). A trunk of cloth with nobody in
it (hips, spine, chest, and the hood the hollow is in), its skirt on eight columns of two bones as every long robe's is (drape.py), the cape over its sides
on two short chains; ten arms, each hung at the tear it comes out of, of an upper arm, a forearm, a hand and digits of two joints; twelve small hands under
the hem, three bones each; and the face it has taken off, in the palm of one of the ten. Metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import nyarlathotep_arm as arm
import nyarlathotep_eldritch_pieces as at
import nyarlathotep_pieces as man
import shells
from shells import smooth

_v = lambda p: tuple(float(x) for x in p)  # noqa: E731
JOINT = {'hips': at.spot(at.MID, 0.27, 0.02), 'spine': at.spot(at.MID, 0.41, 0.03), 'chest': at.spot(at.MID, 0.56, 0.02), 'hood': at.spot(at.MID, 0.70, -0.01)}
TOP, HEM, FOLD = 1.62, 0.010, 0.52
MID = TOP + (HEM - TOP) * FOLD
ROWS = (1.62, 1.30, 0.95, 0.60, 0.25, 0.03)  # the heights its outline is read at


def _outline():
    q = at.robe_place(at.PIECES.whole('robe')[0])
    out = []
    for y in ROWS:
        r = q[np.abs(q[:, 1] - max(y, 0.10)) < 0.02]
        lo, hi = np.percentile(r, [3, 97], 0)
        out.append((y, float(hi[0] - lo[0]) / 2, float(hi[2] - lo[2]) / 2, float(hi[2] + lo[2]) / 2))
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
CAPE = {'L': [at.spot(0.165, 0.655, 0.020), at.spot(0.205, 0.525, 0.030), at.spot(0.245, 0.405, 0.035)]}  # the cape's hang at its left side, from its shoulder to its hem
CAPE['R'] = [p * [-1.0, 1.0, 1.0] for p in CAPE['L']]
TAILS_ALL = drape.BONES
CAPES = [f'cape{s}{k}' for s in 'LR' for k in ('', '2')]


# -- the arms ---------------------------------------------------------------------------------------------------------------------------------------


def _on(k, *raw):
    return at.arm_place(np.array([raw]), k)[0]


def arm_joints(k):
    """An arm's joints at rest: at its tear, its elbow, its wrist, its knuckles."""
    root, d, _, _ = at.frame(k)
    size = at.ARMS[k].size
    return root, root + d * at.LONG_AT[1] * size, root + d * at.LONG_AT[2] * size, root + d * at.LONG_AT[3] * size


def digit(k, f, j):
    return f'{f}{j}_{k}'


def arm_bones(k):
    return [f'up_{k}', f'fore_{k}', f'hand_{k}', *(digit(k, f, j) for f in at.digits(k) for j in (1, 2))]


HANDS = [[f'hand_{k}', *(digit(k, f, j) for f in at.digits(k) for j in (1, 2))] for k in range(at.COUNT)]
CREEPS = [(f'creep_{j}', f'creepa_{j}', f'creepb_{j}') for j in range(at.CREEPERS)]


def bones(sk):
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', _v(JOINT['hips']), _v(JOINT['spine']))
    sk.bone('spine', 'hips', _v(JOINT['spine']), _v(JOINT['chest']))
    sk.bone('chest', 'spine', _v(JOINT['chest']), _v(JOINT['hood']))
    sk.bone('hood', 'chest', _v(JOINT['hood']), _v(at.HOLLOW))
    sk.bone('whirl', 'hood', _v(at.HOLLOW), _v(at.HOLLOW + at.OPENS * 0.3))
    sk.bone('lobes', 'hood', _v(at.HOLLOW - at.OPENS / np.linalg.norm(at.OPENS) * 0.27), _v(at.HOLLOW))  # (behind the wind: nyarlathotep_eldritch_veil.py EYE)
    biped.long_skirts(sk, TAILS, FOLD)
    for n in TAILS_ALL:  # (there are no legs in it)
        sk.kin[n] = {k for k in sk.kin[n] if 'thigh' not in k and 'shin' not in k}
    for s in 'LR':
        a, b, c = CAPE[s]
        sk.bone('cape' + s, 'chest', _v(a), _v(b))
        sk.bone(f'cape{s}2', 'cape' + s, _v(b), _v(c))
    for k, a in enumerate(at.ARMS):
        r, e, w, n = arm_joints(k)
        sk.bone(f'up_{k}', a.bone, _v(r), _v(e))
        sk.bone(f'fore_{k}', f'up_{k}', _v(e), _v(w))
        sk.bone(f'hand_{k}', f'fore_{k}', _v(w), _v(n))
        for f in at.digits(k):
            line = at.line(k, f)
            sk.bone(digit(k, f, 1), f'hand_{k}', _v(line[0]), _v(line[1]))
            sk.bone(digit(k, f, 2), digit(k, f, 1), _v(line[1]), _v(line[3]))
    for j, (h, a, b) in enumerate(CREEPS):
        on = lambda *p, j=j: at.creep_place(np.array([p]), j)[0]  # noqa: E731
        sk.bone(h, 'root', _v(on(0.030, 0.720, 0.0)), _v(on(*at.KNUCKLE)))
        sk.bone(a, h, _v(on(-0.004, 0.795, -0.004)), _v(on(-0.020, 0.980, -0.040)))
        sk.bone(b, h, _v(on(0.062, 0.780, -0.004)), _v(on(0.085, 0.960, -0.040)))
    m, mid = at.held()
    sk.bone('mask', f'hand_{at.BEARER}', _v(mid), _v(mid + m[:, 2] * 0.12))
    sk.bone('pshent', 'mask', _v(at.on_palm(man.BROW + [0.0, 0.0, -0.11])), _v(at.on_palm(man.BROW + [0.0, 0.52, -0.13])))
    return sk


# -- what carries each point ------------------------------------------------------------------------------------------------------------------------


def robe_shares(p):
    p = np.asarray(p, float)
    x, y, z = p.T
    a, q = np.abs(x - at.MID), at.robe_place(p)
    out = {}
    give = lambda n, v: out.__setitem__(n, out.get(n, 0.0) + v)  # noqa: E731
    skirt = smooth(TOP / at.TALL + 0.035, TOP / at.TALL - 0.035, y)
    mid = np.interp(q[:, 1], _TABLE[:, 0], _TABLE[:, 3])
    deg = np.degrees(np.arctan2(q[:, 0] / np.interp(q[:, 1], _TABLE[:, 0], _TABLE[:, 1]), (q[:, 2] - mid) / np.interp(q[:, 1], _TABLE[:, 0], _TABLE[:, 2]))) % 360.0
    low = smooth(MID + 0.22, MID - 0.22, q[:, 1])
    for k, n in enumerate(drape.NAMES):
        near = np.clip(1.0 - np.abs((deg / 45.0 - k + 4.0) % 8.0 - 4.0), 0.0, 1.0)
        give(f'tail{n}', skirt * near * (1.0 - low))
        give(f'tail{n}2', skirt * near * low)
    edge = np.interp(y, (0.38, 0.41, 0.56, 0.68), (0.200, 0.182, 0.150, 0.128))  # where the cape leaves the front of it, a height at a time
    cape = smooth(edge - 0.018, edge + 0.018, a) * smooth(0.388, 0.402, y) * smooth(0.680, 0.560, y) * (1.0 - skirt)
    down = smooth(0.570, 0.480, y)
    for s, sign in (('L', 1.0), ('R', -1.0)):
        on = ((x - at.MID) * sign > 0) * 1.0
        give('cape' + s, on * cape * (1.0 - down))
        give(f'cape{s}2', on * cape * down)
    left = np.clip(1.0 - skirt - cape, 0.0, 1.0)
    lvl = np.interp(q[:, 1], [JOINT[n][1] for n in ('hips', 'spine', 'chest', 'hood')] + [4.20], (0.0, 1.0, 2.0, 3.0, 4.0))
    for n, v in shells.steps(lvl, ['hips', 'spine', 'chest', 'hood'], 0.55).items():
        give(n, left * v)
    return out


def _arm_shares(k):
    has = at.digits(k)
    return lambda p: arm.shares(p, f'up_{k}', f'fore_{k}', f'hand_{k}', lambda n, j: digit(k, n, min(j, 2)) if n in has else None)


def _digit_shares(k):
    def shares(p):
        """The finger too many: its foot is in the hand it grows from."""
        _, t = arm.along(p, arm.JOINTS['in'])
        free, bend = smooth(-0.05, 0.40, t), smooth(0.72, 1.28, t)
        return {f'hand_{k}': 1.0 - free, digit(k, 'xx', 1): free * (1.0 - bend), digit(k, 'xx', 2): free * bend}
    return shares


def _creep_shares(j):
    h, a, b = CREEPS[j]

    def shares(p):
        x, y, _ = np.asarray(p, float).T
        free, side = smooth(0.775, 0.850, y), smooth(0.022, 0.040, x)
        thumb = smooth(-0.045, -0.070, x) * smooth(0.860, 0.830, y)
        free = free * (1.0 - thumb)
        return {h: 1.0 - free, a: free * (1.0 - side), b: free * side}
    return shares


ONE = lambda bone: lambda p: {bone: np.ones(len(p))}  # noqa: E731
_ARM = lambda k: 'arm' if at.ARMS[k].six else 'short'  # noqa: E731
LAID = shells.Laid(at.PIECES, [
    shells.Shell('robe', 'robe', at.robe_place, robe_shares),
    *(shells.Shell(f'arm{k}', _ARM(k), lambda p, k=k: at.arm_place(p, k), _arm_shares(k)) for k in range(at.COUNT)),
    *(shells.Shell(f'digit{k}', 'digit', lambda p, k=k: at.arm_place(at.sixth(p), k), _digit_shares(k)) for k in range(at.COUNT) if at.ARMS[k].six),
    *(shells.Shell(f'creeps{j}', 'creeps', lambda p, j=j: at.creep_place(p, j), _creep_shares(j)) for j in range(at.CREEPERS)),
    shells.Shell('mask', 'mask', lambda p: at.on_palm(man.head_place(p)), ONE('mask')),
    shells.Shell('crown', 'crown', lambda p: at.on_palm(man.crown_place(p)), ONE('pshent')),
    shells.Shell('panel', 'panel', lambda p: at.on_palm(man.panel_place(p)), ONE('pshent')),
])
