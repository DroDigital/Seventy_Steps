"""
What hangs from Yeb's root beside the pod Tripo AI made (docs/creature_models/yeb.md, Reference synthesis): six clawed limbs, the sheet's
six members (four supports that reach down and hold it up as it floats, and two lashes, `lashL` and `lashR`, long enough to unwind
round it), one thick ringed trunk from the root's foot that curls at its end, and a skirt of six whips between them. Each is a chain of
the module's own, dressed in a part Tripo made alone (chain_tubes.py): the limbs in the black ridged tendril with thorns and a hooked
claw (`p1`, build/yeb_tendril), the trunk in the ringed trunk (`r1`, build/yeb_trunk), the whips in the barbed whip with red sucker
mouths beneath (`p3`, build/yeb_skirt, its largest strand). A limb's rest line is an even bend from its root to where it rests
(chain_arc.py): a support's claw on the ground, a lash's laid out ahead; the whips' suckers face in. Roots laid round the root's
surface (measured on the lifted body: its middle at x 0, z 0.05, about 0.27 m round). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import chain_arc
import chain_tubes

TUBES = {
    'tendril': dict(creature='yeb_tendril', height=1.0, light=3000, cut=0.03, thick_root=True),
    'trunk': dict(creature='yeb_trunk', height=1.0, light=3000, cut=0.03, flare=1.8, thick_root=True),
    'whip': dict(creature='yeb_skirt', height=1.0, light=4000, cut=0.03, largest=True, root=(1.0, 0.1, 2.2)),
}
LIMB_BONES, TRUNK_BONES, WHIP_BONES = 7, 5, 4
AXIS, ROUND = np.array([0.0, 0.0, 0.05]), 0.27  # the root's middle (x, -, z) and its girth


def _round(angle, y, out=0.0):
    """A point on the root's surface `angle` degrees round from ahead (positive to its left), `out` beyond it."""
    a = np.radians(angle)
    return np.array([np.sin(a) * (ROUND + out), y, AXIS[2] + np.cos(a) * (ROUND + out)])


def _taper(root, tip, power=0.85):
    return lambda t: tip + (root - tip) * np.clip(1.0 - np.asarray(t, float), 0.0, 1.0) ** power


#  name, angle round the root, its height there, where it rests (the claw), its length, its bow
_LIMBS = (
    ('supFL', 82.0, 2.05, (1.9, 0.02, 1.25), 3.4),
    ('supFR', -82.0, 2.05, (-1.9, 0.02, 1.25), 3.4),
    ('supBL', 145.0, 2.05, (1.55, 0.02, -1.55), 3.4),
    ('supBR', -145.0, 2.05, (-1.55, 0.02, -1.55), 3.4),
    ('lashL', 32.0, 2.18, (1.3, 0.35, 4.2), 5.2),
    ('lashR', -32.0, 2.18, (-1.3, 0.35, 4.2), 5.2),
)
SUPPORTS = [s[0] for s in _LIMBS if s[0].startswith('sup')]
LASHES = [s[0] for s in _LIMBS if s[0].startswith('lash')]
TIPS = {'supFL': 'foreL', 'supFR': 'foreR', 'supBL': 'footL', 'supBR': 'footR', 'lashL': 'lashL', 'lashR': 'lashR'}  # each limb's claw (its anchor)


BOW = {'sup': -0.6, 'lash': 1.67}  # how far a limb's bow leans up from out: a support's down, under the plates; a lash's arched up and out


TURN = {'supFL': 100.0, 'supFR': 100.0, 'supBL': 11.0, 'supBR': 11.0}  # a support's bow, degrees from over its line toward the back


def support_pole(name, root, claw):
    """The way a support bows from `root` to `claw`: from over the line to it, turned `TURN` degrees back along the body round that
    line (the fronts' knees straight back and a touch under, behind the pincers whose plates spread above them), laid on the line
    itself so that it never runs along it, wherever the claw is carried."""
    u = np.asarray(claw, float) - np.asarray(root, float)
    u = u / max(float(np.linalg.norm(u)), 1e-9)
    over = np.array([0.0, 1.0, 0.0]) - u[1] * u
    over = over / max(float(np.linalg.norm(over)), 1e-9)
    flat = np.array([u[0], 0.0, u[2]]) / max(float(np.hypot(u[0], u[2])), 1e-9)
    back = np.array([flat[2], 0.0, -flat[0]]) * (1.0 if name.endswith('L') else -1.0)  # (toward the back, round its own side)
    back = back - float(np.dot(back, u)) * u
    back = back / max(float(np.linalg.norm(back)), 1e-9)
    a = np.radians(TURN[name])
    return np.cos(a) * over + np.sin(a) * back


def lash_pole(name, root, claw, way=1.0):
    """The way a lash bows as it is carried to `claw` from `root`: arched over the line to it while that line falls, the bow swung
    round its outer side (`way` 1; round its inner side, -1) as the line rises, and under it once it climbs steeply (so that a raised
    lash leaves its root ahead and low, not up the pod's front)."""
    root, claw = np.asarray(root, float), np.asarray(claw, float)
    u = claw - root
    u = u / max(float(np.linalg.norm(u)), 1e-9)
    over = np.array([0.0, 1.0, 0.0]) - u[1] * u
    over = over / max(float(np.linalg.norm(over)), 1e-9)
    side = np.cross(u, over)
    if side[0] * (1.0 if name.endswith('L') else -1.0) < 0:
        side = -side
    t = float(np.clip((np.degrees(np.arcsin(np.clip(u[1], -1.0, 1.0))) + 8.0) / 28.0, 0.0, 1.0))  # (by how steeply the line to it climbs)
    a = np.pi * t * t * (3 - 2 * t)
    return np.cos(a) * over + np.sign(way) * np.sin(a) * side


def _limb(spec):
    name, angle, y, rest, length = spec
    root = _round(angle, y, -0.06)
    up = BOW[name[:3] if name.startswith('sup') else 'lash']
    joints, _ = chain_arc.arc(root, rest, length, (support_pole if name.startswith('sup') else lash_pole)(name, root, rest), LIMB_BONES)
    girth = _taper(0.17, 0.05) if name.startswith('sup') else _taper(0.15, 0.04)
    return {'name': name, 'kind': 'tendril', 'parent': 'bulb', 'joints': joints, 'girth': girth, 'face': 0.0, 'sink': 0.22,
            'flip': name.endswith('R'), 'kin': ('bulb', 'pod'), 'length': length, 'angle': angle, 'up': up}


def _curve(root, way, length, bend, curl, n):
    """n + 1 joints from `root`, leaving along `way` and turning toward `bend` by `curl` degrees in all, more toward its end."""
    way, bend = np.asarray(way, float) / np.linalg.norm(way), np.asarray(bend, float) / np.linalg.norm(bend)
    step = length / n
    turns = np.radians(curl) * np.arange(1, n + 1) / (n * (n + 1) / 2)
    pts, d = [np.asarray(root, float)], way
    for k in range(n):
        pts.append(pts[-1] + d * step)
        axis = np.cross(d, bend)
        if np.linalg.norm(axis) > 1e-6:
            axis = axis / np.linalg.norm(axis)
            a = turns[k]
            d = d * np.cos(a) + np.cross(axis, d) * np.sin(a) + axis * (axis @ d) * (1 - np.cos(a))
    return np.array(pts)


TRUNK = {'name': 'trunk', 'kind': 'trunk', 'parent': 'bulb',
         'joints': _curve((0.0, 1.32, 0.1), (0.0, -1.0, 0.12), 1.15, (0.0, 0.0, 1.0), 95.0, TRUNK_BONES),
         'girth': _taper(0.22, 0.15, 1.0), 'face': 0.0, 'sink': 0.2, 'flip': False, 'kin': ('bulb',), 'bend': (0.0, 0.0, 1.0)}

_WHIPS = ((0.0, 1.62), (62.0, 1.7), (-62.0, 1.7), (118.0, 1.66), (-118.0, 1.66), (180.0, 1.6))  # angle round the root, height


def _whip(k, angle, y):
    root = _round(angle, y, -0.05)
    out = root - [AXIS[0], 0.0, AXIS[2]]
    out[1] = 0.0
    out /= np.linalg.norm(out)
    way = out * 0.35 + [0.0, -1.0, 0.0]
    length = 1.25 + 0.06 * (k % 3)
    return {'name': f'whip{k}', 'kind': 'whip', 'parent': 'bulb', 'joints': _curve(root, way, length, out, 35.0 + 6.0 * k, WHIP_BONES),
            'girth': _taper(0.075, 0.022), 'face': (tuple(-out), (0.2, 0.9), 'red'), 'sink': 0.12, 'flip': k % 2 == 1, 'kin': ('bulb',),
            'bend': tuple(out)}


CHAINS = tuple([_limb(s) for s in _LIMBS] + [TRUNK] + [_whip(k, a, y) for k, (a, y) in enumerate(_WHIPS)])
WHIPS = [c['name'] for c in CHAINS if c['kind'] == 'whip']
BY_NAME = {c['name']: c for c in CHAINS}


def bones(name):
    return chain_tubes.bones(BY_NAME[name])


ALL = [b for c in CHAINS for b in chain_tubes.bones(c)]
_DRESSED = []


def dressed():
    """The chains dressed in their parts (made once), told apart from the body as it is built on (yeb_body.shaped)."""
    if not _DRESSED:
        import yeb_body
        _DRESSED.append(chain_tubes.Dressed(TUBES, CHAINS, lambda: yeb_body.shaped()[0]))
    return _DRESSED[0]


def add(sk):
    chain_tubes.add(sk, CHAINS)


def capsules():
    return chain_tubes.capsules(CHAINS)
