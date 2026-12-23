"""
How Cthulhu's wings are carried (cthulhu_pose.py): each on his back, its wrist brought where a clip has it by the arm's two bones, its plane
turned, its four fingers gathered together or spread, bent and cupped as they beat. Everything is said of the left one, in the frame of his
chest, and the right is its mirror. Metres from the shoulder: aside, up, ahead; degrees.

Channels, a side: `wing<s>_at` where the wrist is; `wing<s>_pole` the way the elbow points; `wing<s>_turn` how the wing's plane is turned from
how it was made (pitch, yaw, roll); `wing<s>_fan` (how far its fingers are gathered: 0 spread as made, 1 together; the way they then
go, degrees below level; between each and the next); `wing<s>_bend` its fingers' two joints, in the plane; `wing<s>_cup` how they are
blown out of it, at their roots and at each joint.
"""

from __future__ import annotations

import numpy as np

import cthulhu_wings as wings
from rig import IDENT, between, cross, euler, qinv, qmul, qrot, quat, two_bone

FOLDED = {'at': (3.6, 4.7, -2.9), 'pole': (0.55, -0.70, -0.45), 'turn': (0.0, 40.0, 0.0), 'fan': (1.0, 70.0, 12.0), 'bend': (4.0, 6.0), 'cup': (0.0, 0.0)}  # as he is carried: hung behind his shoulders to his knees
HALF = {'at': (6.4, 5.6, -3.4), 'pole': (0.55, -0.75, -0.35), 'turn': (0.0, 24.0, -6.0), 'fan': (0.62, 58.0, 18.0), 'bend': (3.0, 4.0), 'cup': (0.0, 4.0)}  # once they have opened
OPEN = {'at': (9.0, 6.4, -1.6), 'pole': (0.40, -0.85, -0.35), 'turn': (0.0, 4.0, 0.0), 'fan': (0.0, 50.0, 20.0), 'bend': (0.0, 0.0), 'cup': (0.0, 3.0)}
SUNKEN = {'at': (8.2, 6.6, -2.6), 'pole': (0.50, -0.80, -0.35), 'turn': (0.0, 16.0, -8.0), 'fan': (0.70, 34.0, 15.0), 'bend': (3.0, 4.0), 'cup': (0.0, 4.0)}  # and when he is sunk: held up off the water, their ends along it
_MADE = {}


def _made():
    if not _MADE:
        j = wings.joints('L')
        a = np.radians(wings.SWEPT)
        n = np.array([np.sin(a), 0.0, np.cos(a)])
        way = {b: (e - o) / np.linalg.norm(e - o) for b, (o, e) in j.items()}
        out = np.array([np.cos(a), 0.0, -np.sin(a)])
        below = [np.degrees(np.arctan2(-way[f'wingL{i}a'][1], way[f'wingL{i}a'] @ out)) for i in range(1, 5)]
        _MADE.update(n=n, way=way, below=below, root=j['wingLA'][0], long=(float(np.linalg.norm(j['wingLA'][1] - j['wingLA'][0])), float(np.linalg.norm(j['wingLB'][1] - j['wingLB'][0]))))
    return _MADE


def base(pose=FOLDED):
    return {f'wing{s}_{k}': v for s in 'LR' for k, v in pose.items()}


def _mirror(q):
    return np.array([q[0], -q[1], -q[2], q[3]])


def solve(rot, ch, said, lift=None):
    """The wings' bones, their gathered fingers lifted so far (`lift`: {side: radians}, cthulhu_apart.py) toward the way they are carried when spread."""
    m = _made()
    for s in 'LR' if lift is None or len(lift) == 2 else lift:
        v = lambda k: ch.v(f'wing{s}_{k}')  # noqa: B023, E731
        up_by = 0.0 if lift is None else np.degrees(lift[s])
        plane = euler(*v('turn'))
        a, b = m['long']
        goal = v('at')
        far = float(np.linalg.norm(goal))
        if far > a + b + 0.02:
            said.append(f'wing{s} is {far - a - b:.2f} m out of reach')
        elbow, wrist = two_bone(np.zeros(3), a, b, goal, v('pole'))
        w = {'A': qmul(between(qrot(plane, m['way']['wingLA']), elbow), plane), 'B': qmul(between(qrot(plane, m['way']['wingLB']), wrist - elbow), plane), 'H': plane, 'K': plane}
        gathered, lead, apart = v('fan')
        bend, cup = v('bend'), v('cup')
        for i in range(4):
            made = m['below'][i]
            want = made + (lead - up_by + (i - 1.5) * apart - made) * gathered
            d = m['way'][f'wingL{i + 1}a']
            out = cross(d, m['n'])
            q = qmul(plane, qmul(quat(m['n'], -(want - made)), quat(out, cup[0])))
            w[f'{i + 1}a'] = q
            for k, (bone, turn) in enumerate((('b', bend[0]), ('c', bend[1]))):
                q = qmul(q, qmul(quat(m['n'], -turn), quat(out, cup[1])))
                w[f'{i + 1}{bone}'] = q
        up = {'A': None, 'B': 'A', 'H': 'B', 'K': 'H'}
        for name, q in w.items():
            over = up[name] if name in up else 'H' if name[1] == 'a' else name[0] + chr(ord(name[1]) - 1)
            local = qmul(qinv(w[over]) if over else IDENT, q)
            rot[f'wing{s}{name}'] = local if s == 'L' else _mirror(local)
