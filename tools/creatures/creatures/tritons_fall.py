"""
The triton's reeling and his death (docs/creature_models/tritons.md, Phase 21a). Reeling he is flung back and half round, the tail thrown up before
him, and beats himself upright. Dying, "he comes down slowly as if through water and lies along the ground, and the conch rolls a little way": his
back arches, all the strength goes out of him, and he sinks backward turning a little, his arms, his curls and the fluke borne up after him by
what he sinks through; the hips touch, then the shoulders, then the tail lies down along the ground and the fluke folds over; the hand opens and
the shell goes from it. The game draws him `HOVER` up still, so the ground is that far under his frame. Metres, degrees.
"""

from __future__ import annotations

import numpy as np

import motion
import tritons_conch as conch
from keykit import Clip
from rig import qmul, qrot, quat
from swim_poses import body, rest, smooth
from swim_trail import Trail
from tritons_clips import MOVES
from tritons_poses import lobes, tail

FREE = 52  # the frame his hand lets the shell go


def stagger(sk, mod):
    n = MOVES['stagger']['frames']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('stagger', n, base=b)
    c.key(0, **r)
    c.key(5, ease='out', **body(r, (0.0, 0.05, -0.20), -20.0, 12.0, 6.0, -6.0, -20.0, swim=(12.0, -30.0, 16.0), hangL=(0.36, -0.10, 0.10), hangR=(-0.30, -0.16, 0.14),
                                curlL=(6.0,), curlR=(60.0,), clavL=(0.0, 0.0, 12.0), clavR=(0.0, 0.0, -10.0)))
    c.key(7, ease='out', tail=tail(-46.0, 4.0, -34.0, side=(0.0, 10.0, 16.0)), **lobes(-14.0, 5.0))
    c.key(14, ease='smooth', **body(r, (0.04, -0.09, -0.14), 14.0, -10.0, -7.0, 8.0, 14.0, swim=(-10.0, 9.0, -10.0), hangL=(0.31, -0.20, 0.22), hangR=(-0.22, -0.24, 0.24),
                                    tail=tail(4.0, 70.0, 14.0, side=(0.0, -10.0, -14.0)), curlL=(28.0,), **lobes(10.0)))
    c.key(23, ease='smooth', **body(r, (-0.01, 0.03, -0.03), -5.0, 5.0, 3.0, -4.0, -4.0, swim=(4.0, -5.0, 4.0), hangL=r['hangL'] + [0.05, 0.06, 0.0],
                                    tail=tail(-20.0, 48.0, -34.0, side=(0.0, 5.0, 6.0)), curlL=(14.0,), **lobes(-6.0)))
    c.key(n, ease='smooth', **r)
    c.layer(Trail(mod, sk, c, home=10))
    return c


def _rolls(mod, sk, clip):
    """The shell let go at FREE: it leaves the hand as it lay in it, comes to the ground on its side and rolls once about its own length."""
    kept = {}

    def held():
        rot, pos, _ = mod.solve(sk, motion.channels(mod, clip, FREE))
        wq, wp = sk.world(rot, pos)
        i = sk.index('conch')
        return np.array(wp[i]), np.array(wq[i])

    def layer(f, ch):
        if f <= FREE or kept.get('busy'):
            return
        if 'from' not in kept:
            kept['busy'] = True
            kept['from'] = held()
            kept['busy'] = False
        at, q = kept['from']
        ground = -mod.HOVER
        long = np.asarray(conch.at(conch.POINT)) - conch.at(conch.FOOT)
        long = long / np.linalg.norm(long)
        way = qrot(q, long)
        flat = np.array([way[0], 0.10, way[2]])  # (it lies on its great whorl, the spire a little up)
        flat = flat / np.linalg.norm(flat)
        axis = np.cross(way, flat)
        lay = quat(axis, np.degrees(np.arccos(np.clip(way @ flat, -1.0, 1.0)))) if np.linalg.norm(axis) > 1e-6 else quat((0.0, 1.0, 0.0), 0.0)
        t = (f - FREE) / (clip.frames - FREE)
        fall = min(1.0, (t / 0.42) ** 2)
        go = 1.0 - (1.0 - t) ** 2
        side = np.cross([0.0, 1.0, 0.0], flat)
        side = side / np.linalg.norm(side)
        side = side * (1.0 if side @ [-1.0, 0.0, 0.3] > 0 else -1.0)
        roll = quat(flat, 200.0 * go * (1.0 if np.cross([0.0, 1.0, 0.0], side) @ flat > 0 else -1.0))
        some = quat(axis, np.degrees(np.arccos(np.clip(way @ flat, -1.0, 1.0))) * smooth(t / 0.42)) if np.linalg.norm(axis) > 1e-6 else lay
        turn = qmul(roll, qmul(some, q))
        place = at + side * 0.30 * go
        place[1] = at[1] + (ground + 0.085 - at[1]) * fall
        w = float(np.clip(turn[3], -1.0, 1.0))
        far = 2.0 * np.arccos(w)
        v = turn[:3] / max(np.sin(far / 2.0), 1e-6)
        ch['laid_conch'] = np.concatenate([place, v * np.degrees(far)])
    return layer


def death(sk, mod):
    n = MOVES['death']['frames']
    ground = -mod.HOVER - mod.J['hips'][1]
    b = mod.base(sk)
    r = rest(b)
    c = Clip('death', n, base=b)
    c.key(0, **r)
    c.key(7, ease='out', **body(r, (0.0, 0.05, -0.08), -30.0, 6.0, 4.0, 0.0, -34.0, swim=(4.0, -16.0, 0.0), tail=tail(6.0, 70.0, 20.0), hangL=(0.36, -0.12, 0.02),
                                hangR=(-0.32, -0.16, 0.06), curlL=(2.0,), curlR=(58.0,), **lobes(10.0)))
    c.key(20, ease='smooth', **body(r, (0.02, -0.22, -0.10), 10.0, -6.0, -8.0, -8.0, 26.0, swim=(12.0, -30.0, 8.0), tail=tail(-34.0, 20.0, -20.0), hangL=(0.33, 0.02, 0.20),
                                    hangR=(-0.27, -0.05, 0.24), curlL=(26.0,), curlR=(44.0,), **lobes(-10.0)))
    c.key(36, ease='smooth', **body(r, (0.05, ground + 0.44, -0.16), 14.0, -8.0, -10.0, -10.0, 26.0, swim=(18.0, -58.0, 14.0), tail=tail(-26.0, -22.0, -26.0),
                                    hangL=(0.34, 0.10, 0.22), hangR=(-0.28, 0.06, 0.25), curlL=(30.0,), curlR=(40.0,), **lobes(-14.0)))
    c.key(48, ease='in', **body(r, (0.06, ground + 0.135, -0.20), 12.0, -6.0, -6.0, -8.0, 12.0, swim=(22.0, -80.0, 12.0), tail=tail(-10.0, -18.0, -24.0),
                                hangL=(0.36, 0.0, 0.18), hangR=(-0.33, -0.02, 0.16), curlL=(30.0,), curlR=(34.0,), **lobes(-10.0)))
    c.key(58, ease='smooth', **body(r, (0.06, ground + 0.125, -0.21), 2.0, -4.0, -3.0, 6.0, -8.0, swim=(22.0, -87.0, 8.0), tail=tail(4.0, -4.0, -10.0, twist=-6.0),
                                    hangL=(0.37, -0.10, 0.0), hangR=(-0.36, -0.08, 0.0), curlL=(26.0,), curlR=(16.0,), **lobes(-6.0)))
    lies = body(r, (0.06, ground + 0.12, -0.21), 0.0, -4.0, -3.0, 24.0, -6.0, swim=(22.0, -88.0, 6.0), tail=tail(6.0, 1.0, -2.0, twist=-6.0),
                hangL=(0.38, -0.12, -0.02), hangR=(-0.37, -0.10, -0.02), curlL=(30.0,), curlR=(22.0,), rollL=(-30.0,), rollR=(-30.0,), **lobes(3.0, -3.0))
    c.key(68, ease='smooth', **lies)
    c.key(n, ease='smooth', **dict(lies, head=lies['head'] + [0.0, 5.0, 2.0], curlL=(34.0,)))
    c.layer(Trail(mod, sk, c, home=20))
    c.layer(_rolls(mod, sk, c))
    return c


def clips(sk, mod):
    return [stagger(sk, mod), death(sk, mod)]


__all__ = ['clips']
