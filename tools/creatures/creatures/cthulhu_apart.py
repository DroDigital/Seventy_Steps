"""
Cthulhu kept out of himself (cthulhu_pose.py): what a clip says of his hands, his feet and his trunk is held, and what is free between them
gives way: his elbows and knees are turned about the line from shoulder to wrist and from hip to ankle, the heaps at his flanks are
pressed in and up by a thigh or an arm that comes against them, as flesh is, and the fingers of his folded wings are lifted off his
back. All of it at once, as little as will do: the least sum of squares of how deep his parts (capsules, his flesh's own thickness)
lie in each other and of how far each has given way. A clip is worked out as a whole (`track`), so that nothing changes its mind from one
frame to the next. Metres.
"""

from __future__ import annotations

import numpy as np

import capgeo
import cthulhu_fold as fold
from rig import qinv, qmul, qrot, quat

# how thick he is: (bone, from, to, how thick) as made, on his left; a middle one once
TRUNK = [('hips', (0.0, 13.6, -4.0), (0.0, 16.6, -2.9), 4.7), ('spine1', (0.0, 16.8, -2.7), (0.0, 20.0, -2.0), 4.8), ('spine1', (-2.5, 19.3, 1.0), (2.5, 19.3, 1.0), 3.0), ('spine2', (0.0, 20.5, -1.8), (0.0, 23.6, -0.9), 5.0),
         ('chest', (0.0, 24.0, -0.8), (0.0, 26.6, 0.6), 5.4), ('belly', (0.0, 17.0, 2.4), (0.0, 16.0, 3.0), 2.6), ('rump', (0.0, 14.6, -6.0), (0.0, 13.2, -6.6), 1.8),
         ('neck', (0.0, 26.2, 2.6), (0.0, 25.4, 4.6), 4.3), ('head', (0.0, 26.0, 5.2), (0.0, 24.6, 8.0), 3.2)]
LIMBS = [('thigh', (3.2, 13.5, -3.1), (5.2, 10.9, -0.2), 2.4), ('shin', (5.3, 10.2, 0.0), (5.2, 5.8, -3.2), 2.0), ('arm', (6.6, 23.4, 0.9), (8.9, 18.4, 1.1), 2.1),
         ('fore', (9.3, 17.4, 1.3), (11.0, 12.1, 4.6), 1.9), ('hand', (11.2, 11.5, 5.0), (11.4, 9.7, 6.3), 1.4), ('flank', (4.6, 18.4, -0.7), (4.6, 17.6, -0.6), 1.5)]
KNEE = [('thigh', (5.0, 11.6, 0.4), (5.4, 10.4, 0.7), 2.1), ('shin', (5.4, 9.8, 0.6), (5.3, 8.4, 0.1), 2.0)]  # how far his knee stands out before the bones: said of his forearms and hands alone, which go by it
WEB = {'3c': [((16.2, 22.9, -8.0), None), ((18.3, 17.3, -8.8), None)], '4a': [((11.0, 32.0, -6.0), None), ((11.9, 29.9, -6.4), None)], '4b': [((8.0, 23.8, -5.1), (12.6, 23.8, -6.7)), ((10.1, 27.6, -5.8), (12.2, 27.5, -6.5)), ((13.1, 24.6, -7.1), None)],
       '4c': [((7.7, 22.0, -4.9), (12.6, 21.9, -6.7)), ((11.7, 23.2, -6.3), (13.1, 23.2, -6.8)), ((13.5, 17.9, -7.1), None)]}  # places on the skin of the last two fingers, and where each is when it is gathered in (cthulhu_morphs.py `tuck`)
FILM = 0.35
FREE = ['kneeL', 'kneeR', 'elbowL', 'elbowR', 'flankL', 'flankR', 'wingL', 'wingR']  # what gives way: the first four turned (radians), a heap pressed in (metres), a wing's fingers lifted (radians)
STIFF = np.array([0.9, 0.9, 0.7, 0.7, 0.35, 0.35, 0.5, 0.5])  # metres of his own flesh each would sooner be in by, a whole one of it
MOST = np.array([0.8, 0.8, 0.9, 0.9, 1.8, 1.8, 0.6, 0.6])
INWARD = np.array([-0.75, 0.55, 0.35])  # the way a heap at his left flank is pressed
STEPS, NUDGE = 7, 0.02
APART, SWEEPS, HELD = 5.0, 4, 1.2  # frames from one that is worked out to the next; how often a clip is gone over; how firmly each is held to those beside it (as STIFF)


def _sided(p, s):
    return np.array(p, float) * [1.0 if s == 'L' else -1.0, 1.0, 1.0]


CAPS = [(b, np.array(a), np.array(e), r) for b, a, e, r in TRUNK] + [(b + s, _sided(a, s), _sided(e, s), r) for b, a, e, r in LIMBS + KNEE for s in 'LR']
NAMES = [c[0] for c in CAPS]
NEXT = {'thigh': ('hips', 'spine1', 'rump', 'shin'), 'shin': ('thigh',), 'arm': ('chest', 'spine2', 'neck', 'fore'), 'fore': ('arm', 'hand'), 'hand': ('fore',), 'flank': ('spine1', 'spine2', 'chest', 'hips', 'belly')}  # jointed, or grown together


def _pairs():
    out = []
    for i, a in enumerate(NAMES):
        for j in range(i + 1, len(NAMES)):
            b = NAMES[j]
            x, y = (n[:-1] if n[-1] in 'LR' else n for n in (a, b))
            if j >= len(CAPS) - 2 * len(KNEE) and x not in ('fore', 'hand'):
                continue
            if i < len(TRUNK) and j < len(TRUNK) or (a[-1] == b[-1] or x == a or y == b) and (y in NEXT.get(x, ()) or x in NEXT.get(y, ())):
                continue
            out.append((i, j))
    return np.array(out).T


I, J = _pairs()
R = np.array([c[3] for c in CAPS])
WEBS = [(f'wing{s}{k}', _sided(p, s), _sided(p if g is None else g, s), s) for s in 'LR' for k, ps in WEB.items() for p, g in ps]
AGAINST = [NAMES.index(n) for n in ('hips', 'spine1', 'spine2', 'chest', 'rump')]


def _spun(axis, angle, about, p):
    """`p` turned by `angle` about the line through `about` along `axis`."""
    return about + qrot(quat(axis, np.degrees(angle)), p - about)


class _Pose:
    """One pose, and how deep he lies in himself when what is free has given way by `x`."""

    def __init__(self, sk, at, ch):
        self.sk, self.ch = sk, ch
        self.frames = {b: at.of(b) for b in set(NAMES)}
        self.a = np.array([self.carried(b, a) for b, a, _, _ in CAPS])
        self.b = np.array([self.carried(b, e) for b, _, e, _ in CAPS])
        self.chest = at.of('chest')
        self.line, self.film = {}, {}
        for s in 'LR':
            for limb, (top, low, end) in (('knee', ('thigh', 'shin', 'foot')), ('elbow', ('arm', 'fore', 'hand'))):
                o, e = at.of(top + s)[1], at.of(end + s)[1]
                self.line[limb + s] = (o, (e - o) / np.linalg.norm(e - o), [c for c, name in enumerate(NAMES) if name in (top + s, low + s)])
            self.film[s] = [self._film(s, lift) for lift in (0.0, 0.5 * MOST[6], MOST[6])]

    def carried(self, bone, p):
        q, o = self.frames[bone]
        return o + qrot(q, p - self.sk.head[self.sk.index(bone)])

    def _film(self, s, lift):
        """Where the skin of a wing's last fingers is, its fingers lifted so far."""
        rot = {}
        fold.solve(rot, self.ch, [], {s: lift})
        q, o = self.chest
        out, seen = [], {}
        tucked = float(self.ch.v(f'wing{s}_fan')[0])
        for bone, spread, gathered, side in WEBS:
            if side != s:
                continue
            if bone not in seen:
                chain = [f'wing{s}{k}' for k in ('A', 'B', 'H')] + [f'wing{s}{bone[5]}{k}' for k in 'abc'[:'abc'.index(bone[6]) + 1]]
                wq, wp, last = q, o, 'chest'
                for name in chain:
                    wp = wp + qrot(wq, self.sk.head[self.sk.index(name)] - self.sk.head[self.sk.index(last)])
                    wq, last = qmul(wq, rot[name]), name
                seen[bone] = (wq, wp)
            wq, wp = seen[bone]
            p = spread + (gathered - spread) * tucked
            out.append(wp + qrot(wq, p - self.sk.head[self.sk.index(bone)]))
        return np.array(out)

    def deep(self, x):
        a, b = self.a.copy(), self.b.copy()
        for k, name in enumerate(FREE[:4]):
            o, axis, both = self.line[name]
            for c in both:
                a[c], b[c] = _spun(axis, x[k], o, a[c]), _spun(axis, x[k], o, b[c])
        for k, s in ((4, 'L'), (5, 'R')):
            c = NAMES.index('flank' + s)
            push = x[k] * qrot(self.frames['spine2'][0], _sided(INWARD, s))
            a[c], b[c] = a[c] + push, b[c] + push
        d = capgeo.closest(a[I], b[I], a[J], b[J])[4]
        out = [R[I] + R[J] - d]
        for k, s in ((6, 'L'), (7, 'R')):  # (between the three lifts that were worked out, a curve through them)
            u = x[k] / MOST[6]
            f0, f1, f2 = self.film[s]
            p = f0 * (1 - u) * (1 - 2 * u) + 4 * f1 * u * (1 - u) + f2 * u * (2 * u - 1)
            d = capgeo.closest(p[:, None], p[:, None], a[None, AGAINST], b[None, AGAINST])[4]
            out.append((FILM + R[AGAINST][None] - d).max(1))
        return np.concatenate(out)


_REST = {}


def _allowed(sk):
    """How deep his parts lie in each other as he was made, where his skin is clear: no more than that is asked of a pose."""
    if not _REST:
        class Made:
            @staticmethod
            def of(name):
                return np.array([0.0, 0.0, 0.0, 1.0]), sk.head[sk.index(name)]
        import cthulhu_pose as pose
        made = _Pose(sk, Made, pose.Channels(pose.base(0)))
        d = made.deep(np.zeros(len(FREE)))
        d[len(I):] = 0.0
        _REST['deep'] = np.maximum(d, 0.0)
    return _REST['deep']


def _eased(p, allow, x, beside=None, steps=STEPS):
    """The least of what lies in what and of how far all has given way, from `x` (Gauss and Newton's, a step kept only where it is better);
    `beside`: how it gives way just before and after, which it is held to."""
    def left(x):
        parts = [np.maximum(p.deep(x) - allow, 0.0), STIFF * x]
        if beside is not None:
            parts.append(HELD * (x - beside))
        return np.concatenate(parts)
    r = left(x)
    if beside is None and not (r[:len(allow)] > 0).any():
        return x
    for _ in range(steps):
        slope = np.stack([(left(x + NUDGE * e) - r) / NUDGE for e in np.eye(len(FREE))], 1)
        step = np.linalg.solve(slope.T @ slope + 1e-3 * np.eye(len(FREE)), -slope.T @ r)
        for share in (1.0, 0.5, 0.25):
            y = np.clip(x + share * step, -MOST, MOST)
            y[4:] = np.maximum(y[4:], 0.0)
            ry = left(y)
            if ry @ ry < r @ r:
                break
        else:
            break
        done = abs(r @ r - ry @ ry) < 1e-4
        x, r = y, ry
        if done:
            break
    return x


def give(sk, at, ch):
    """How far each of FREE gives way in this pose, alone."""
    return _eased(_Pose(sk, at, ch), _allowed(sk), np.zeros(len(FREE)))


def track(clip):
    """How far each gives way over a whole clip (frames + 1, 8): worked out every APART frames, each held to the ones beside it, from both
    ends to and fro; a clip that is no loop begins and ends as he is carried."""
    import cthulhu_pose as pose
    sk = pose.core_and_all()
    n = clip.frames
    count = max(4, int(round(n / APART)))
    at = np.linspace(0.0, n, count + 1)
    poses = [_Pose(sk, *pose.unforced(sk, clip.at(f))) for f in (at[:-1] if clip.loop else at)]
    allow, m = _allowed(sk), len(poses)
    x = np.zeros((m, len(FREE)))
    if not clip.loop:
        for k in (0, -1):
            x[k] = _eased(poses[k], allow, x[k])
    order = range(m) if clip.loop else range(1, m - 1)
    for sweep in range(SWEEPS):
        for k in (order if sweep % 2 == 0 else reversed(order)):
            a, b = x[k - 1], x[(k + 1) % m]
            beside = (a if k else np.zeros(len(FREE))) if sweep == 0 else 0.5 * (a + b)
            x[k] = _eased(poses[k], allow, x[k] if sweep else beside, beside, 3)
    if clip.loop:
        x = np.concatenate([x, x[:1]])
    pad = np.concatenate([x[-4:-1], x, x[1:4]]) if clip.loop else np.concatenate([2 * x[:1] - x[3:0:-1], x, 2 * x[-1:] - x[-2:-5:-1]])
    x = 0.25 * pad[2:-4] + 0.5 * pad[3:-3] + 0.25 * pad[4:-2]  # (the corners taken off it)
    from scipy.interpolate import CubicSpline
    if clip.loop:
        x[-1] = x[0]
    out = CubicSpline(at, x, bc_type='periodic' if clip.loop else 'clamped')(np.arange(n + 1))
    out[:, 4:] = np.maximum(out[:, 4:], 0.0)
    return np.clip(out, -MOST, MOST)


def along(clip):
    """The clip with what gives way laid over it as the channel `give`, worked out when it is first asked for."""
    kept = {}

    def layer(f, ch):
        if 'busy' in kept:
            return
        if 'way' not in kept:
            kept['busy'] = True
            kept['way'] = track(clip)
            del kept['busy']
        k = min(max(float(f), 0.0), float(clip.frames)) if not clip.loop else float(f) % clip.frames
        a = int(k)
        b = min(a + 1, clip.frames)
        ch['give'] = kept['way'][a] + (kept['way'][b] - kept['way'][a]) * (k - a)
    clip.layer(layer)
    return clip


def lay(sk, rot, pos, at, ch):
    """The pose's bones (`rot`, `pos`: his trunk and limbs) given way; returns how far each wing's fingers are to be lifted."""
    x = ch['give'] if 'give' in ch else give(sk, at, ch)
    q = {b: at.of(b)[0] for s in 'LR' for b in (f'thigh{s}', f'shin{s}', f'foot{s}', f'arm{s}', f'fore{s}', f'hand{s}')}
    for k, name in enumerate(FREE[:4]):
        s = name[-1]
        if abs(x[k]) < 1e-6:
            continue
        top, low, end = (n + s for n in (('thigh', 'shin', 'foot') if name[:4] == 'knee' else ('arm', 'fore', 'hand')))
        o, e = at.of(top)[1], at.of(end)[1]
        spin = quat((e - o) / np.linalg.norm(e - o), np.degrees(x[k]))
        over = at.of(sk.names[sk.parent[sk.index(top)]])[0]
        rot[top] = qmul(qinv(over), qmul(spin, q[top]))  # (the two bones turn as one: what is between them stays)
        rot[end] = qmul(qinv(qmul(spin, q[low])), q[end])  # (and what they bear lies as it lay)
    for k, s in ((4, 'L'), (5, 'R')):
        if x[k] > 1e-6:
            pos['flank' + s] = np.asarray(pos.get('flank' + s, np.zeros(3)), float) + x[k] * _sided(INWARD, s)
    return {'L': x[6], 'R': x[7]}
