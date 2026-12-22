"""
What the gnorri's clips are keyed with (docs/creature_models/gnorri.md, Phase 16b): the carried pose with every channel in it, a point of its
body brought where it is asked, a hand faced where it should be (the author's rule: a palm leads what it strikes, bears on what it leans on
and is turned toward what it holds, within what a wrist can do) or the edge of its fan led into a cut, and the small life that no clip is
without: the barrel breathing, the sail lifting and settling with a ripple from the brow to the back, the fans working open and shut like
gills, the fingers. Bearings are the game's: degrees to its right of straight ahead. Its left is +x, it faces +z; metres and degrees.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

from gnorri_rig import LIMIT, SIGN, turn, yaw_of
from keykit import Channels
from motion import wander
from rig import qinv, qmul, qrot, quat

SHARE = {'roll': 0.62, 'twist': 0.38}  # how a hand's turn about the arm is shared by the forearm and the wrist
MOST = 84.0  # and how far it goes, degrees
THREE = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'jaw', 'clavL', 'clavR', 'wristL', 'wristR', 'rayL', 'rayR', 'waveL', 'waveR',
         'crest1', 'crest2', 'crest3', 'crest4', 'footL_rot', 'footR_rot')
ONE = tuple(k + s for k in ('roll', 'flap', 'spread', 'meta', 'curl', 'thumb', 'toe') for s in 'LR') + ('morph_breath', 'morph_throat')


def rest(b):
    """The carried pose `b` with every channel a clip keys: a key that leaves one out goes home in it."""
    out = {k: np.zeros(3) for k in THREE}
    out.update({k: np.zeros(1) for k in ONE})
    out.update({k + s: np.zeros(2) for k in ('pair', 'shank') for s in 'LR'})
    out.update({'pin' + s: np.zeros(4) for s in 'LR'})
    out.update({k: np.asarray(v, float).copy() for k, v in b.items()})
    return out


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def full(mod, sk, keys):
    return Channels({**mod.base(sk), **{k: np.asarray(v, float) for k, v in keys.items()}})


def point(mod, sk, keys, anchor):
    """Where `anchor` is in the pose `keys` make."""
    rot, pos, _ = mod.rig(sk).solve(full(mod, sk, keys))
    wq, wp = sk.world(rot, pos)
    bone, at = mod.ANCHORS[anchor]
    b = sk.index(bone)
    return wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b])


def _arm(mod, sk, keys, s):
    """The arm of a pose, to be turned again and again without the rest of the body: (its channels, a function that places it)."""
    rig = mod.rig(sk)
    ch = full(mod, sk, keys)
    wq, wp, _, _, place = rig.trunk(ch)

    def world(n, q):
        place(n, qmul(qinv(wq[rig.up[n]]), q))

    facing = turn(yaw_of(wq['chest']))

    def put():
        rig._arm(s, SIGN[s], ch, facing, wq, wp, place, world, [])
        return wq, wp
    return ch, put, facing


def bring(mod, sk, keys, s, anchor, target, rounds=5):
    """`keys` with the `s` wrist moved until `anchor`, on that arm, is at `target` in the world (or as near as the arm goes)."""
    out = dict(keys)
    rig = mod.rig(sk)
    bone, at = mod.ANCHORS[anchor]
    off = np.asarray(at, float) - rig.at[bone]
    ch, put, facing = _arm(mod, sk, keys, s)
    most = 0.985 * (rig.len[s]['arm'] + rig.len[s]['fore'])
    hang = ch.v('hang' + s).copy()
    for _ in range(rounds):
        ch['hang' + s] = hang
        wq, wp = put()
        if bone in wq:
            q, p = wq[bone], wp[bone]
        else:  # (a finger's: it goes with the hand)
            up = rig.up[bone]
            while up not in wq:
                up = rig.up[up]
            q, p = wq[up], wp[up] + qrot(wq[up], rig.at[bone] - rig.at[up])
        miss = np.asarray(target, float) - (p + qrot(q, off))
        if np.linalg.norm(miss) < 0.004:
            break
        hang = hang + qrot(qinv(facing), miss)
        hang = hang * min(1.0, most / max(np.linalg.norm(hang), 1e-6))
    out['hang' + s] = hang
    return out


def _apart(a, b):
    return np.degrees(np.arccos(np.clip(a @ b, -1.0, 1.0)))


def face(mod, sk, keys, s, palm=None, fingers=None, edge=None, ease=0.10, swivel=60.0):
    """`keys` with the `s` forearm turned, its wrist bent and its elbow swung about the line of the arm (`swivel` degrees at most) so that
    its palm faces `palm`, its fingers point `fingers`, and its fan's middle ray points `edge` (ways in the world, any of them left out), as
    near as a wrist can go; `ease` how dear a bend is."""
    rig = mod.rig(sk)
    ch, put, _ = _arm(mod, sk, keys, s)
    ask = [(np.asarray(w, float) / np.linalg.norm(w), k, v, c) for w, k, v, c in (
        (palm, 'hand', rig.palm[s], 1.0), (fingers, 'hand', rig.way['hand' + s], 0.55), (edge, 'fore', rig.way['fin2' + s], 1.0)) if w is not None]

    pole = ch.v('elbow' + s).copy()
    line = ch.v('hang' + s) / np.linalg.norm(ch.v('hang' + s))

    def lay(v):
        ch['roll' + s] = np.array([np.clip(v[0] * SHARE['roll'], *LIMIT['roll'])])
        ch['wrist' + s] = np.array([v[1], v[2], np.clip(v[0] * SHARE['twist'], *LIMIT['twist'])])
        ch['elbow' + s] = qrot(quat(line, v[3]), pole)

    def cost(v):
        lay(v)
        wq, _ = put()
        far = sum(c * _apart(qrot(wq[k + s], own), w) ** 2 for w, k, own, c in ask)
        return far + ease * (v[0] ** 2 * 0.4 + v[1] ** 2 + 4.0 * v[2] ** 2 + 0.8 * v[3] ** 2)

    best = min(((cost(np.array([t, 0.0, 0.0, 0.0])), t) for t in (-70.0, -35.0, 0.0, 35.0, 70.0)))
    v, c = np.array([best[1], 0.0, 0.0, 0.0]), best[0]
    lo = np.array([-MOST, LIMIT['flex'][0], LIMIT['dev'][0], -swivel])
    hi = np.array([MOST, LIMIT['flex'][1], LIMIT['dev'][1], swivel])
    for step in (32.0, 16.0, 8.0, 4.0, 2.0):
        for _ in range(3):
            moved = False
            for i in range(4):
                for d in (-step, step):
                    trial = v.copy()
                    trial[i] = np.clip(trial[i] + d, lo[i], hi[i])
                    e = cost(trial)
                    if e < c - 1e-6:
                        v, c, moved = trial, e, True
            if not moved:
                break
    lay(v)
    return dict(keys, **{k + s: ch[k + s].copy() for k in ('roll', 'wrist', 'elbow')})


def reach(mod, sk, keys, s, anchor, target, palm=None, fingers=None, edge=None, rounds=3, **more):
    """`bring` and `face` together: the point at its place and the hand (or the fan) facing its way."""
    out = dict(keys)
    for _ in range(rounds):
        out = bring(mod, sk, out, s, anchor, target)
        if palm is not None or fingers is not None or edge is not None:
            out = face(mod, sk, dict(out, **{'elbow' + s: keys.get('elbow' + s, mod.base(sk)['elbow' + s])}), s, palm, fingers, edge, **more)
    return bring(mod, sk, out, s, anchor, target)


def both(mod, sk, keys, anchor, target, palm=None, fingers=None, **more):
    """`reach` for the two hands alike: what is given is the left's, mirrored for the right."""
    out = dict(keys)
    for s, m in SIGN.items():
        way = lambda v, m=m: None if v is None else np.asarray(v, float) * [m, 1.0, 1.0]  # noqa: E731
        out = reach(mod, sk, out, s, anchor + s, way(target), way(palm), way(fingers), **more)
    return out


def hold(keys, channels):
    """Only some of a key's channels."""
    return {k: keys[k] for k in channels if k in keys}


def body(r, at=(0.0, 0.0, 0.0), pitch=0.0, yaw=0.0, roll=0.0, gaze=0.0, nod=0.0, share=(0.42, 0.26, 0.32), **more):
    """The carried pose `r` with its trunk bent as a whole: `pitch`, `yaw` and `roll` (degrees in all) shared by the hips, the loins and the
    chest, the head turned `gaze` against them and nodded; `more` any channels besides."""
    out = dict(r)
    for name, k in zip(('hips_rot', 'spine', 'chest'), share):
        out[name] = np.array([pitch * k, yaw * k, roll * k])
    out['hips'] = np.asarray(at, float)
    out['neck'] = np.array([0.5 * nod, 0.42 * gaze, -0.2 * roll])
    out['head'] = np.array([0.5 * nod, 0.58 * gaze, -0.35 * roll])
    out.update({k: np.asarray(v, float) for k, v in more.items()})
    return out


def alive(n, loop=False, depth=1.0, breaths=None, seed=0.0, sail=0.14, fan=0.12, fingers=1.0, begin=8, end=12):
    """What never rests, laid over a clip of `n` frames: the breath (`breaths` in the clip; a one-shot's comes and goes with it), the sail's
    ripple, the fans' working, the fingers'. A clip that begins and ends in the carried pose lets it in over `begin` frames and out over
    `end`."""
    beats = breaths or max(1, int(round(n / 95)))

    def layer(f, ch):
        u = f / n
        env = depth * (1.0 if loop else smooth(f / begin) * smooth((n - f) / end))
        if env <= 0.0:
            return
        air = 0.5 + 0.5 * wander(u, beats, seed)
        late = 0.5 + 0.5 * wander(u - 0.08, beats, seed) if loop else air
        ch.add('morph_breath', (0.75 * env * air,))
        ch.add('chest', (-1.6 * env * air, 0.0, 0.0))
        ch.add('neck', (1.1 * env * late, 0.0, 0.0))
        ch.add('clavL', (0.0, 0.0, 2.2 * env * late))
        ch.add('clavR', (0.0, 0.0, -2.2 * env * late))
        ch.add('jaw', (1.6 * env * (1.0 - air), 0.0, 0.0))
        ch.add('sail', [sail * env * wander(u, beats, seed + 1.9 - 0.75 * k) for k in range(4)])
        for i, s in enumerate('LR'):
            ch.add('fin' + s, (fan * env * wander(u, 2 * beats, seed + 2.3 * i, uneven=0.45),))
            ch.add('ray' + s, [2.4 * env * wander(u, 3 * beats, seed + 1.1 * k + 2.0 * i, uneven=0.4) for k in range(3)])
            ch.add('curl' + s, (3.5 * fingers * env * wander(u, beats + 1, seed + 2.6 * i + 0.7),))
            ch.add('pair' + s, [3.0 * fingers * env * wander(u, 2 * beats, seed + 1.4 * k + 1.3 * i) for k in range(2)])
            ch.add('thumb' + s, (3.0 * fingers * env * wander(u, beats, seed + 1.9 * i + 2.0),))
    return layer


def tremble(ch, f, amount, channels=('hangL', 'hangR'), rate=0.9):
    """A weight held too long: the hands and what bears them shake a little, not together."""
    for k, name in enumerate(channels):
        ch.add(name, amount * np.array([sin(rate * f + 2.1 * k), sin(1.37 * rate * f + 1.3 * k), sin(1.13 * rate * f + 0.6 * k)]))


def bump(t):
    """Up and down again once, 0..1 of the way."""
    return sin(pi * min(1.0, max(0.0, t)))
