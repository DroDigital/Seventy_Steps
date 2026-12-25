"""
What Nodens's clips are keyed with (docs/creature_models/nodens.md, Phase 21a) besides swim_poses.py: a hand put out toward a thing as far as his arm
goes, his two dolphins at work, and his flames. A dolphin is keyed in its own axes (`own`): nose down +, to its left +, rolled to its left +; it
swims with its tail up and down, its back answering and its head held still. The two never keep time. Degrees, metres; his left +x, ahead +z.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import nodens_plan as plan
from motion import wander
from rig import qrot
from swim_poses import bring, face, full, smooth
from swim_rig import SIGN

BEND = np.array([0.10, 0.22, 0.34, 0.50, 0.85])  # how the tail's stroke is shared, root to flukes
LATE = np.array([0.10, 0.16, 0.23, 0.31, 0.42])  # and how late each part of it comes, of a beat


def own(s, pitch=0.0, yaw=0.0, roll=0.0):
    """A small turn in the `s` dolphin's own axes, in the model's."""
    return plan._rolled(s) @ np.array([pitch, yaw, roll], float)


def bent(s, *each):
    """Its tail: each of the five parts bent (up +, down -) or (up or down, to its left)."""
    rows = [own(s, *((v,) if np.isscalar(v) else v)) for v in each]
    return np.concatenate(rows)


def beats(s, turns, size=1.0, heave=0.035, seed=0.0, slow=0.0):
    """The `s` dolphin at a point of its stroke (`turns`, in beats): the channels to add. `size` 1: at ease, holding its load up. `slow`: where it is in
    the longer swaying to and fro that runs under the beat, in turns of its own."""
    a, sway = tau * turns, tau * slow + seed
    out = {'dol' + s: own(s, 2.6 * size * cos(a), 1.0 * size * sin(sway), 1.6 * size * sin(a + 0.8 + seed)),
           'dol' + s + '_at': np.array([0.006 * size * sin(sway), heave * sin(a), 0.010 * size * cos(a)]),
           'dhead' + s: own(s, -2.4 * size * cos(a - 0.5), -0.8 * size * sin(sway), 0.0),
           'dtail' + s: np.concatenate([own(s, 13.0 * size * b * sin(a - tau * t), 2.0 * size * b * sin(sway - t), 0.0) for b, t in zip(BEND, LATE)])}
    m = 1.0 if s == 'L' else -1.0
    out['dfa' + s] = own(s, 3.0 * size * sin(a - 0.8), 0.0, m * (3.0 + 5.0 * size * sin(a - 0.4)))
    out['dfb' + s] = own(s, 0.0, 0.0, m * 6.0 * size * sin(a - 1.2))
    return out


def swimming(n, loop=False, rate=(4, 5), size=1.0, heave=0.035, begin=8, end=14, surge=None, seed=0.0):
    """The two of them under him through a clip of `n` frames, `rate` beats of the right one and the left one; `surge` (u) -> how hard they work then."""
    def layer(f, ch):
        u = f / n
        env = 1.0 if loop else smooth(f / begin) * smooth((n - f) / end)
        if env <= 0.0:
            return
        hard = surge(u) if surge else 1.0 + 0.18 * wander(u, 2, seed)
        for s, b, late in (('R', rate[0], 0.0), ('L', rate[1], 0.37)):
            pace = b * u + 0.05 * sin(tau * u + seed + late)
            for name, v in beats(s, pace + late, size * hard, heave, seed + 2.0 * late, max(1, round(b / 2)) * u).items():
                ch.add(name, env * v)
    return layer


def burning(n, loop=False, size=0.10, seed=0.0):
    """The flames about his locks: they never hold one height, and lean as they please."""
    def layer(f, ch):
        u = f / n
        env = 1.0 if loop else smooth(f / 6.0) * smooth((n - f) / 8.0)
        k = max(1, int(round(n / 24.0)))
        high = float(np.ravel(ch['morph_flames'])[0])
        ch['morph_flames'] = np.array([max(0.0, high + env * (size + 0.22 * high) * wander(u, k, seed))])
        ch.add('morph_flick', (env * (0.55 * wander(u, k + 1, seed + 1.0) + 0.35 * wander(u, 2 * k + 1, seed + 2.0)),))
    return layer


def rocked(n, loop=False, size=1.0, begin=10, end=14, count=(3, 2), seed=0.0):
    """The shell on the water, past what the dolphins do to it, and him upright in it."""
    def layer(f, ch):
        u = f / n
        env = size * (1.0 if loop else smooth(f / begin) * smooth((n - f) / end))
        ch.add('shell', env * np.array([1.1 * wander(u, count[0], seed), 1.4 * wander(u, count[1], seed + 1.7), 1.0 * wander(u, count[0], seed + 0.9)]))
        ch.add('hips', env * np.array([0.010 * wander(u - 0.04, count[0], seed + 0.9), -0.008 * (0.5 + 0.5 * wander(u, count[0], seed)), 0.010 * wander(u - 0.05, count[0], seed + 2.0)]))
        ch.add('spine', env * np.array([0.8 * wander(u - 0.05, count[0], seed), 1.0 * wander(u, count[1], seed + 0.4), 0.9 * wander(u - 0.06, count[0], seed + 0.9)]))
    return layer


def shoulder(mod, sk, keys, s):
    """Where the `s` arm hangs from in a pose."""
    rig = mod.rig(sk)
    wq, wp, _, _, _ = rig.trunk(full(mod, sk, keys))
    return wp['clav' + s] + qrot(wq['clav' + s], rig.off['arm' + s])


def toward(mod, sk, keys, s, anchor, target, share=0.93, palm=None, fingers=None, rounds=3, **more):
    """`keys` with the `s` arm put out toward `target`: there, or as far on the way as `share` of the arm goes, the palm and the fingers facing as asked."""
    rig = mod.rig(sk)
    root = shoulder(mod, sk, keys, s)
    way = np.asarray(target, float) - root
    bone, at = mod.ANCHORS[anchor]
    past = float(np.linalg.norm(np.asarray(at, float) - rig.at['hand' + s]))
    most = share * (rig.len[s]['arm'] + rig.len[s]['fore']) + 0.8 * past
    goal = root + way * min(1.0, most / max(np.linalg.norm(way), 1e-6))
    out, pole = dict(keys), keys.get('elbow' + s, mod.base(sk)['elbow' + s])
    for _ in range(rounds):
        out = _within(rig, bring(mod, sk, out, s, anchor, goal), s, share)
        if palm is not None or fingers is not None:
            out = face(mod, sk, dict(out, **{'elbow' + s: pole}), s, palm, fingers, **more)
    return _within(rig, bring(mod, sk, out, s, anchor, goal), s, share)


def counters(mod, sk, keys, s, way, curl=10.0, share=0.86):
    """The arm that does not strike, borne low out from him against the other (`way`, from its shoulder), the palm down on the air."""
    m = SIGN[s]
    keys = dict(keys, **{'elbow' + s: np.array([0.80 * m, 0.0, -0.60]), 'curl' + s: np.array([curl])})
    return toward(mod, sk, keys, s, 'palm' + s, shoulder(mod, sk, keys, s) + np.asarray(way, float), share=share, palm=(-0.15 * m, -0.92, 0.25), fingers=(0.55 * m, -0.45, 0.45))


def _within(rig, keys, s, share):
    hang = np.asarray(keys['hang' + s], float)
    most = share * (rig.len[s]['arm'] + rig.len[s]['fore'])
    return dict(keys, **{'hang' + s: hang * min(1.0, most / np.linalg.norm(hang))})
