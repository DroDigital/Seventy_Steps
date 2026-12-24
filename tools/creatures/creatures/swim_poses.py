"""
What the clips of those who come with Nodens are keyed with (Phase 21a: tritons.py, nodens.py): the carried pose with every channel in it, a
point of the body brought where it is asked, a hand faced where it should be (the author's rule: a palm leads what it strikes, bears on what
it leans on and is turned toward what it holds, within what a wrist can do), and the small life no clip is without: the breath, the fingers, the
arms riding on the water. The same tools as the gnorri's (gnorri_poses.py), for a man's hand and an arm that rides the whole trunk. Bearings are
the game's: degrees to the right of straight ahead. Left +x, ahead +z; metres and degrees.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

from keykit import Channels
from motion import wander
from rig import qinv, qmul, qrot, quat
from swim_rig import LIMIT, SIGN

SHARE = {'roll': 0.66, 'twist': 0.34}  # how a hand's turn about the arm is shared by the forearm and the wrist
MOST = 88.0  # and how far it goes, degrees
THREE = ('swim', 'hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'clavL', 'clavR', 'wristL', 'wristR')
ONE = tuple(k + s for k in ('roll', 'spread', 'curl', 'thumb') for s in 'LR') + ('morph_breath',)


def rest(b, more=()):
    """The carried pose `b` with every channel a clip keys: a key that leaves one out goes home in it. `more`: other channels at nought, three each."""
    out = {k: np.zeros(3) for k in (*THREE, *more)}
    out.update({k: np.zeros(1) for k in ONE})
    out.update({'grip' + s: np.zeros(4) for s in 'LR'})
    out.update({'pin' + s: np.zeros(4) for s in 'LR'})
    out.update({k: np.asarray(v, float).copy() for k, v in b.items()})
    return out


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def bump(t):
    """Up and down again once, 0..1 of the way."""
    return sin(pi * min(1.0, max(0.0, t)))


def full(mod, sk, keys):
    return Channels({**mod.base(sk), **{k: np.asarray(v, float) for k, v in keys.items()}})


def points(mod, sk, keys, anchors):
    """Where each of `anchors` is in the pose `keys` make: (N, 3)."""
    rot, pos, _ = mod.rig(sk).solve(full(mod, sk, keys))
    wq, wp = sk.world(rot, pos)
    out = []
    for a in anchors:
        bone, at = mod.ANCHORS[a]
        b = sk.index(bone)
        out.append(wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b]))
    return np.array(out)


def point(mod, sk, keys, anchor):
    return points(mod, sk, keys, [anchor])[0]


def _arm(mod, sk, keys, s):
    """The arm of a pose, to be turned again and again without the rest of the body: (its channels, what places it, the chest's turn)."""
    rig = mod.rig(sk)
    ch = full(mod, sk, keys)
    wq, wp, _, _, place = rig.trunk(ch)

    def world(n, q):
        place(n, qmul(qinv(wq[rig.up[n]]), q))

    def put():
        rig.arm(s, ch, wq, wp, place, world, [])
        for n in rig.free:  # (what the hand holds)
            if rig.up[n] == 'hand' + s:
                place(n, quat((0.0, 0.0, 1.0), 0.0))
        return wq, wp
    return ch, put, wq['chest']


def bring(mod, sk, keys, s, anchor, target, rounds=6):
    """`keys` with the `s` wrist moved until `anchor`, on that arm, is at `target` in the model (or as near as the arm goes)."""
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
        miss = np.asarray(target, float) - (wp[bone] + qrot(wq[bone], off))
        if np.linalg.norm(miss) < 0.004:
            break
        hang = hang + qrot(qinv(facing), miss)
        hang = hang * min(1.0, most / max(np.linalg.norm(hang), 1e-6))
    out['hang' + s] = hang
    return out


def _apart(a, b):
    return np.degrees(np.arccos(np.clip(a @ b, -1.0, 1.0)))


def face(mod, sk, keys, s, palm=None, fingers=None, ease=0.10, swivel=60.0, held=None, near=False):
    """`keys` with the `s` forearm turned, its wrist bent and its elbow swung about the line of the arm (`swivel` degrees at most) so that its
    palm faces `palm` and its fingers point `fingers` (ways in the model, either left out), or so that what it holds points as `held` says
    ((bone, its own way at rest, the way asked), ...), as near as a wrist can go; `ease` how dear a bend is; `near`: sought only from how the arm
    is already held in `keys` (the pose before it), so that two keys of one act are never two ways of holding."""
    rig = mod.rig(sk)
    ch, put, _ = _arm(mod, sk, keys, s)
    unit = lambda w: np.asarray(w, float) / np.linalg.norm(w)  # noqa: E731
    ask = [(unit(w), 'hand' + s, own, c) for w, own, c in ((palm, rig.palm[s], 1.0), (fingers, rig.way['hand' + s], 0.55)) if w is not None]
    ask += [(unit(w), bone, unit(own), 1.0) for bone, own, w in held or ()]
    pole = ch.v('elbow' + s).copy()
    line = ch.v('hang' + s) / np.linalg.norm(ch.v('hang' + s))

    def lay(v):
        ch['roll' + s] = np.array([np.clip(v[0] * SHARE['roll'], *LIMIT['roll'])])
        ch['wrist' + s] = np.array([v[1], v[2], np.clip(v[0] * SHARE['twist'], *LIMIT['twist'])])
        ch['elbow' + s] = qrot(quat(line, v[3]), pole)

    def cost(v):
        lay(v)
        wq, _ = put()
        far = sum(c * _apart(qrot(wq[bone], own), w) ** 2 for w, bone, own, c in ask)
        return far + ease * (v[0] ** 2 * 0.4 + v[1] ** 2 + 4.0 * v[2] ** 2 + 0.8 * v[3] ** 2)

    held_so = np.array([ch.v('roll' + s)[0] / SHARE['roll'], *ch.v('wrist' + s)[:2], 0.0])
    starts = [held_so] if near else [np.array([t, flex, 0.0, w]) for t in (-80.0, -40.0, 0.0, 40.0, 80.0) for flex in (-30.0, 0.0, 30.0) for w in (-0.8 * swivel, 0.0, 0.8 * swivel)]
    c, v = min(((cost(v), tuple(v)) for v in starts))  # (from many sides: the nearest bend from one may be a bad one)
    v = np.array(v)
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


def reach(mod, sk, keys, s, anchor, target, palm=None, fingers=None, rounds=3, held=None, near=False, **more):
    """`bring` and `face` together: the point at its place and the hand facing its way."""
    out = dict(keys)
    pole = keys.get('elbow' + s, mod.base(sk)['elbow' + s])
    for _ in range(rounds):
        out = bring(mod, sk, out, s, anchor, target)
        if palm is not None or fingers is not None or held:
            out = face(mod, sk, out if near else dict(out, **{'elbow' + s: pole}), s, palm, fingers, held=held, near=near, **more)
    return bring(mod, sk, out, s, anchor, target)


def fit(mod, sk, keys, s, anchor, target, held, ease=0.4, near=None, metre=600.0):
    """`keys` with the whole `s` arm solved at once: `anchor`, on what the hand holds, at `target`, and each (bone, its own way at rest, the way asked)
    of `held` turned as asked. `reach` places and faces by turns, and goes astray where the two pull against each other (a shell held to an ear). `near`: a
    guess at where the wrist is, in the model (from the shoulder the arm hangs as `keys` have it); `metre`: what a metre's miss is in degrees."""
    from scipy.optimize import least_squares
    rig = mod.rig(sk)
    bone, at = mod.ANCHORS[anchor]
    off = np.asarray(at, float) - rig.at[bone]
    ch, put, facing = _arm(mod, sk, keys, s)
    most = 0.955 * (rig.len[s]['arm'] + rig.len[s]['fore'])
    ask = [(b, np.asarray(own, float) / np.linalg.norm(own), np.asarray(w, float) / np.linalg.norm(w)) for b, own, w in held]
    pole = ch.v('elbow' + s).copy()
    wrist = np.asarray(target if near is None else near, float)
    wq, wp = put()
    first = ch.v('hang' + s) + qrot(qinv(facing), wrist - wp['hand' + s])

    def lay(v):
        hang = v[:3] * min(1.0, most / max(np.linalg.norm(v[:3]), 1e-6))
        ch['hang' + s] = hang
        ch['roll' + s] = np.array([np.clip(v[3] * SHARE['roll'], *LIMIT['roll'])])
        ch['wrist' + s] = np.array([np.clip(v[4], *LIMIT['flex']), np.clip(v[5], *LIMIT['dev']), np.clip(v[3] * SHARE['twist'], *LIMIT['twist'])])
        ch['elbow' + s] = qrot(quat(hang / np.linalg.norm(hang), v[6]), pole)
        return hang

    def miss(v):
        hang = lay(v)
        wq, wp = put()
        far = metre * (wp[bone] + qrot(wq[bone], off) - np.asarray(target, float))
        turn = [np.degrees(1.0) * (qrot(wq[b], own) - w) for b, own, w in ask]
        return np.concatenate([far, *turn, ease * np.array([0.6 * v[3], v[4], 1.6 * v[5], 0.5 * v[6]]), 200.0 * (v[:3] - hang)])

    lo = np.array([-1.0, -1.0, -1.0, -MOST, LIMIT['flex'][0], LIMIT['dev'][0], -110.0])
    hi = np.array([1.0, 1.0, 1.0, MOST, LIMIT['flex'][1], LIMIT['dev'][1], 110.0])
    scale = np.array([0.1, 0.1, 0.1, 40.0, 30.0, 15.0, 40.0])
    best = min((least_squares(miss, np.clip([*first, t, 0.0, 0.0, w], lo + 1e-6, hi - 1e-6), bounds=(lo, hi), x_scale=scale, diff_step=1e-4, max_nfev=40)
                for t in (-60.0, 0.0, 60.0) for w in (-60.0, 0.0, 60.0)), key=lambda got: got.cost)
    lay(best.x)
    return dict(keys, **{k + s: ch[k + s].copy() for k in ('hang', 'roll', 'wrist', 'elbow')})


def hold(keys, channels):
    """Only some of a key's channels."""
    return {k: keys[k] for k in channels if k in keys}


def body(r, at=(0.0, 0.0, 0.0), pitch=0.0, yaw=0.0, roll=0.0, gaze=0.0, nod=0.0, share=(0.0, 0.5, 0.5), **more):
    """The carried pose `r` with its trunk bent past it: `pitch`, `yaw` and `roll` (degrees in all) shared by the hips, the loins and the chest,
    the head turned `gaze` and nodded; `more` any channels besides (`hips_rot`: the whole body turned in the water)."""
    out = dict(r)
    for name, k in zip(('hips_rot', 'spine', 'chest'), share):
        out[name] = r[name] + np.array([pitch * k, yaw * k, roll * k])
    out['hips'] = r['hips'] + np.asarray(at, float)
    out['neck'] = r['neck'] + np.array([0.45 * nod, 0.42 * gaze, -0.2 * roll])
    out['head'] = r['head'] + np.array([0.55 * nod, 0.58 * gaze, -0.35 * roll])
    out.update({k: np.asarray(v, float) for k, v in more.items()})
    return out


def alive(n, loop=False, depth=1.0, breaths=None, seed=0.0, fingers=1.0, float_=1.0, begin=8, end=12, free='LR'):
    """What never rests, laid over a clip of `n` frames: the breath (`breaths` in the clip; a one-shot's comes and goes with it), the fingers, and
    the arms and the head borne on the water, no two together. A clip that begins and ends in the carried pose lets it in over `begin` frames
    and out over `end`; `free` the arms that float."""
    beats = breaths or max(1, int(round(n / 105)))

    def layer(f, ch):
        u = f / n
        env = depth * (1.0 if loop else smooth(f / begin) * smooth((n - f) / end))
        if env <= 0.0:
            return
        air = 0.5 + 0.5 * wander(u, beats, seed)
        late = 0.5 + 0.5 * wander(u - 0.07, beats, seed) if loop else air
        ch.add('morph_breath', (0.8 * env * air,))
        ch.add('chest', (-1.8 * env * air, 0.8 * env * wander(u, beats + 1, seed + 0.9), 0.9 * env * wander(u, beats, seed + 2.2)))
        ch.add('neck', (1.2 * env * late, 0.0, 0.0))
        ch.add('head', (0.0, 1.4 * env * wander(u, beats + 1, seed + 2.9), 1.0 * env * wander(u, beats, seed + 1.2)))
        for i, s in enumerate('LR'):
            m = SIGN[s]
            ch.add('clav' + s, (0.0, 0.0, 2.0 * m * env * late))
            if s in free:
                drift = [wander(u, beats + k % 2, seed + 1.3 * k + 2.4 * i) for k in range(3)]
                ch.add('hang' + s, 0.016 * float_ * env * np.array(drift))
                ch.add('wrist' + s, (4.0 * env * wander(u - 0.05, beats, seed + 2.4 * i), 2.0 * env * drift[1], 0.0))
                ch.add('curl' + s, (3.5 * fingers * env * wander(u, beats + 1, seed + 2.6 * i + 0.7),))
                ch.add('grip' + s, [3.0 * fingers * env * wander(u - 0.03 * k, 2 * beats, seed + 1.3 * i) for k in range(4)])
                ch.add('thumb' + s, (3.0 * fingers * env * wander(u, beats, seed + 1.9 * i + 2.0),))
    return layer
