"""
What the clips of the Whisperer's second body share (whisperer_eldritch.py: the Mi-Go on its wings): the game's frames (build/game.json),
its carried pose (hung in the air, its limbs drawn up a little and hanging, its abdomen curled under it, its wings level), its wings
posed as one (an arm and three ribs, the right a mirror of the left), a limb's pose from a few angles, the ropes' quiver, and a nipper
carried to a point by searching the turns of its limb (mi_go_kit's search). Nothing of it stands on anything: every bone is keyed by its
own turn, (pitch, yaw, roll) in degrees, the right side's the left's mirrored.
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

from biped_blow import point
from motion import wander
from rig import qmat, quat

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['whisperer_eldritch']
HOVER = 0.4  # (whisperer_eldritch.HOVER: the game's hit spheres are that much lower in its own frame)

PAIRS = ('A', 'B', 'C')
SIDES = ('L', 'R')
FEELERS = [f'feel{c}{k}' for c in 'LMR' for k in (0, 1)]
TAIL = ['abd1', 'abd2', 'abd3', 'abd4']
RIBS = ('F1', 'F2', 'F3')


def mirror(v):
    """A left bone's turn, for its right twin."""
    return (v[0], -v[1], -v[2])


def limb(pair, s, thigh=(0, 0, 0), shank=(0, 0, 0), claw=(0, 0, 0), nip=(0, 0, 0)):
    """One limb's four turns, given as the left's: the thigh at its root, the shank at the elbow, the great claw at its ball, the
    lesser finger opened from the claw (- roll opens it inward on the left)."""
    f = (lambda v: tuple(v)) if s == 'L' else mirror
    return {f'leg{pair}{s}1': f(thigh), f'leg{pair}{s}2': f(shank), f'leg{pair}{s}3': f(claw), f'nip{pair}{s}': f(nip)}


def limbs(pairs=PAIRS, sides=SIDES, **turns):
    """The same pose on every limb named."""
    out = {}
    for g in pairs:
        for s in sides:
            out.update(limb(g, s, **turns))
    return out


# the carried pose of each pair, as the left's: drawn up a little at the root, the shank hanging in under it, the nipper a little open
HANG = {
    'A': dict(thigh=(-6, -8, 6), shank=(-10, 0, -14), claw=(-12, 0, -6), nip=(0, 0, -10)),
    'B': dict(thigh=(4, 4, 8), shank=(-6, 0, -18), claw=(-8, 0, -8), nip=(0, 0, -8)),
    'C': dict(thigh=(10, 8, 10), shank=(0, 0, -20), claw=(-4, 0, -10), nip=(0, 0, -6)),
}
CURL = ((-6, 0, 0), (-8, 0, 0), (-10, 0, 0), (-12, 0, 0))  # the abdomen's four, curled a little forward under it (- pitch carries what hangs forward)


def hang(scale=1.0, more=None):
    """Every limb in its carried pose, `scale` of the way from as it was made (`more`: {pair: turns} laid over a pair's)."""
    out = {}
    for g in PAIRS:
        pose = {k: tuple(scale * x for x in v) for k, v in HANG[g].items()}
        pose.update((more or {}).get(g, {}))
        for s in SIDES:
            out.update(limb(g, s, **pose))
    return out


def tail(*turns, scale=1.0):
    """The abdomen's four bones: `turns` for each from the thorax down (the carried curl where none is given)."""
    turns = turns or CURL
    return {b: tuple(scale * x for x in t) for b, t in zip(TAIL, turns)}


_FOLDS = {}


def _folds():
    """Each wing's fold: every rib closed toward the arm it springs from, about its own axis, by its share of `fold` (100 lays it along
    the arm)."""
    if not _FOLDS:
        import whisperer_eldritch as body
        for s in SIDES:
            f, w = body.side(s), body.J['wing']
            wrist, root = np.asarray(f(w['wrist'])), np.asarray(f(w['root']))
            back = (root - wrist) / np.linalg.norm(root - wrist)
            ribs = []
            for t in w['tips']:
                d = np.asarray(f(t)) - wrist
                d /= np.linalg.norm(d)
                axis = np.cross(d, back)
                ribs.append((axis / np.linalg.norm(axis), float(np.degrees(np.arccos(np.clip(d @ back, -1, 1))))))
            _FOLDS[s] = ribs
    return _FOLDS


def wings(lift=0.0, sweep=0.0, fold=0.0, pitch=0.0, lag=0.0, right=None):
    """Both wings, each as the left is given (the right mirrored, or as `right` gives it): `lift` raises the arm about its root (- beats
    it down), `sweep` carries it forward (- back), `fold` closes the ribs toward the arm (100 lays them along it; - spreads them),
    `pitch` tips the whole web nose down, `lag` bends the ribs up behind the arm's stroke (the web's give)."""
    def one(lift, sweep, fold, pitch, lag, s):
        m = 1.0 if s == 'L' else -1.0
        out = {f'wingArm{s}': (pitch, -m * sweep, m * lift)}
        for k, (axis, angle) in enumerate(_folds()[s]):
            q = quat(axis, angle * fold / 100.0)
            a = yxz(q)
            out[f'wing{RIBS[k]}{s}'] = (a[0], a[1], a[2] + m * lag * (1.0 - 0.25 * k))
        return out
    r = right or (lift, sweep, fold, pitch, lag)
    return {**one(lift, sweep, fold, pitch, lag, 'L'), **one(*r, 'R')}


def zero(*names):
    return {n: (0.0, 0.0, 0.0) for n in names}


_BASE = {}


def base(sk, mod):
    """The carried pose: hung in the air, the limbs drawn up a little and hanging, the abdomen curled under, the wings level."""
    if 'b' not in _BASE:
        _BASE['b'] = dict(zero('hips', 'hips_rot', 'head', *FEELERS), **tail(), **hang(), **wings())
    return dict(_BASE['b'])


def carried(b):
    """Every channel a clip keys, as the body is carried: a one-shot's first key and its last."""
    return {k: np.asarray(v, float) for k, v in b.items()}


def pose(b, *over, **add):
    """The carried pose with what each of `over` (poses, the later over the earlier) and then `add` change."""
    out = carried(b)
    for more in (*over, add):
        out.update({k: np.asarray(v, float) for k, v in more.items()})
    return out


def quiver(ch, u, amount, seed=0.0, cycles=3):
    """The ropes' own life: each rope twitching to its own wander, no two together (the CHAINS sway them on top)."""
    for k, c in enumerate('LMR'):
        a = amount * wander(u, cycles + k, seed=seed + 0.61 * k)
        b = amount * 0.7 * sin(tau * (cycles + 1) * u + seed + 1.3 * k)
        ch.add(f'feel{c}0', (a, b, 0.0))
        ch.add(f'feel{c}1', (1.4 * a, -b, 0.0))


def beat(ch, a, depth=1.0, give=1.0):
    """One wing-beat laid over what is keyed, at phase `a` (radians; sin(a) = 1 at the bottom of the stroke): the arms down and a little
    forward, then up and back, the ribs' ends late behind them; the thorax thrown up by each downstroke, the abdomen and the limbs
    swinging after it."""
    down = sin(a)
    for k, v in wings(lift=depth * (-4.0 - 26.0 * down), sweep=depth * 8.0 * sin(a - 0.5), fold=depth * (6.0 - 8.0 * down), lag=depth * 14.0 * sin(a - 1.9)).items():
        ch.add(k, v)
    ch.add('hips', (0.0, give * 0.035 * sin(a - 2.2), 0.0))
    ch.add('hips_rot', (give * 2.0 * sin(a - 1.6), 0.0, 0.0))
    ch.add('head', (give * -1.5 * sin(a - 2.4), 0.0, 0.0))
    for k, bone in enumerate(TAIL):
        ch.add(bone, (give * (1.0 + 0.6 * k) * sin(a - 2.6 - 0.5 * k), 0.0, 0.0))
    for g in PAIRS:
        late = {'A': 2.8, 'B': 3.2, 'C': 3.6}[g]
        for s in SIDES:
            m = 1.0 if s == 'L' else -1.0
            ch.add(f'leg{g}{s}1', (give * 1.5 * sin(a - late), 0.0, m * give * 2.0 * sin(a - late)))
            ch.add(f'leg{g}{s}2', (0.0, 0.0, m * give * -2.5 * sin(a - late - 0.6)))


def strike_centre(hit, f):
    """Where the game's hit sphere is on frame f, in the body's own frame (it is drawn HOVER up): round its arc through the window."""
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    arc = np.radians(a0 + (a1 - a0) * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0))))
    return np.array([-np.sin(arc) * hit['reach'], hit['height'] - HOVER, np.cos(arc) * hit['reach']])


def yxz(q):
    """The game's 'YXZ' angles (rig.euler) of the turn `q`, in degrees."""
    m = qmat(q)
    x = np.degrees(np.arcsin(np.clip(-m[1, 2], -1.0, 1.0)))
    return (float(x), float(np.degrees(np.arctan2(m[0, 2], m[2, 2]))), float(np.degrees(np.arctan2(m[1, 0], m[1, 1]))))


def search(mod, sk, keys, anchor, target, chans, lim=80.0, steps=(16.0, 8.0, 4.0, 2.0, 1.0)):
    """`keys` with the channels `chans` ({name: (axes, share)}) turned so that `anchor` is at `target`, as near as they go: one search
    over a turn shared out among the channels by their shares (mi_go_kit's)."""
    out = {k: (np.asarray(v, float).copy() if not isinstance(v, (int, float)) else v) for k, v in keys.items()}
    start = {n: np.asarray(out.get(n, (0.0, 0.0, 0.0)), float).copy() for n in chans}
    t = np.zeros(3)

    def trial(t):
        return dict(out, **{n: start[n] + t * np.asarray(ax, float) * share for n, (ax, share) in chans.items()})

    def miss(t):
        return float(np.linalg.norm(point(mod, sk, trial(t), anchor) - target))
    best = miss(t)
    for step in steps:
        better = True
        while better:
            better = False
            for i in range(3):
                for d in (-step, step):
                    u = t.copy()
                    u[i] = np.clip(u[i] + d, -lim, lim)
                    e = miss(u)
                    if e < best - 1e-5:
                        best, t, better = e, u, True
    return trial(t)
