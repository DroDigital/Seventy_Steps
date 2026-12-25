"""
How Pickman's hands are set in a key (docs/creature_models/pickman.md): the wrist's three turns and the way the javelin lies in his palm, found for where
it is to point; a palm turned to what it does; a hand or a claw brought to a place. A man's wrist is what it is held to (`LIMITS`), and past that the
shaft slants in his fist, as a pencil does.
"""

from __future__ import annotations

import numpy as np

from keykit import Channels
from pickman_rig import unit
from rig import cross, qrot

FIST = (72.0, 26.0)  # the fingers and the thumb closed on the shaft
LIMITS = ((-85.0, 85.0), (-38.0, 24.0), (-62.0, 66.0))  # twisted, toward the thumb, toward the palm
SLANT = 42.0  # how far off square the shaft may lie in the fist


def _channels(keys):
    return Channels({k: np.asarray(v, float) for k, v in keys.items()})


def world(sk, keys):
    """Every bone's world turn and place for a whole pose's keys."""
    import pickman as mod
    rot, pos, _ = mod.solve(sk, _channels(keys))
    return sk.world(rot, pos)


def _fore(sk, keys, s):
    """(The forearm's way, its untwisted turn) in the pose, the wrist set aside."""
    import pickman as mod
    ch = _channels(keys)
    ch['wrist' + s] = np.zeros(3)
    if s == 'L':
        ch['onL'] = np.zeros(1)
    wq, _ = world(sk, ch)
    fore = wq[sk.index('fore' + s)]
    return qrot(fore, mod.rig(sk).hands[s].f), fore


def _about(axis, a, b):
    """How far a turns about `axis` to lie over b, degrees."""
    a, b = a - (a @ axis) * axis, b - (b @ axis) * axis
    return float(np.degrees(np.arctan2(cross(a, b) @ axis, a @ b)))


def near(angle, was):
    """An angle, the same round the circle, nearest to `was`."""
    return was + (angle - was + 180.0) % 360.0 - 180.0


def shaft(sk, keys, way, thumb=True, was=None):
    """`keys` with his right wrist, and the javelin's lie in his palm, such that its longer head points `way`: out past the thumb, or (`thumb` False:
    turned over in his fingers, as he throws) out past the little finger. `was`: the wrist to stay near."""
    import pickman as mod
    hand = mod.rig(sk).hands['R']
    f, fore = _fore(sk, keys, 'R')
    d = unit(way) * (1.0 if thumb else -1.0)
    w = qrot(fore, qrot(hand.straight, hand.w))
    twist = _about(f, w, d) * -hand.m
    out = _channels(keys)
    twist = near(twist, 0.0 if was is None else float(np.asarray(was)[0]))
    twist = float(np.clip(twist, *LIMITS[0]))
    square = 90.0 - np.degrees(np.arccos(np.clip(f @ d, -1.0, 1.0)))  # how far the shaft leans toward the forearm's way
    slant = float(np.clip(0.6 * square, -SLANT, SLANT))
    bend = float(np.clip(slant - square, LIMITS[1][0], LIMITS[1][1]))
    slant = float(np.clip(square + bend, -SLANT, SLANT))
    out['wristR'] = np.array([twist, bend, 0.0])
    out['spin'] = np.array([slant if thumb else 180.0 + slant])
    return out


def pointing(sk, keys):
    """The way the javelin's longer head points in a pose."""
    import pickman as mod
    wq, _ = world(sk, keys)
    return qrot(wq[sk.index('spear')], mod.rig(sk).hands['R'].w)


def palm(sk, keys, s, toward, bend=1.0, thumb=0.0):
    """`keys` with the `s` palm turned to face `toward`: the forearm rolled to it, and the hand then closed or opened the rest of the way (`bend` of it)."""
    import pickman as mod
    hand = mod.rig(sk).hands[s]
    f, fore = _fore(sk, keys, s)
    d = unit(toward)
    n = qrot(fore, qrot(hand.straight, hand.n))
    twist = float(np.clip(near(_about(f, n, d) * -hand.m, 0.0), *LIMITS[0]))
    ahead = -float(np.degrees(np.arcsin(np.clip(f @ d, -1.0, 1.0)))) * bend
    out = _channels(keys)
    out['wrist' + s] = np.array([twist, thumb, float(np.clip(ahead, *LIMITS[2]))])
    return out


def at(sk, keys, anchor):
    """Where a named point of him is in a pose."""
    import pickman as mod
    bone, p = mod.ANCHORS[anchor]
    wq, wp = world(sk, keys)
    b = sk.index(bone)
    return wp[b] + qrot(wq[b], np.asarray(p, float) - sk.head[b])


def bring(sk, keys, s, anchor, target, set_wrist=None, rounds=5, most=0.99):
    """`keys` with the `s` hand moved so that `anchor` lies on `target`, its wrist found again as it goes (`set_wrist(keys)`), within the arm's reach."""
    import pickman as mod
    rig = mod.rig(sk)
    long = (rig.long['arm' + s] + rig.long['fore' + s]) * most
    out = _channels(keys)
    if set_wrist is not None:
        out = set_wrist(out)
    for _ in range(rounds):
        miss = np.asarray(target, float) - at(sk, out, anchor)
        if np.linalg.norm(miss) < 0.003:
            break
        root = rig.shoulder(out, s)
        to = np.asarray(out['hand' + s], float) + miss - root
        far = float(np.linalg.norm(to))
        out['hand' + s] = root + to * min(1.0, long / far)
        if set_wrist is not None:
            out = set_wrist(out)
    return out


def shoulder(sk, keys, s):
    """Where his `s` shoulder is in a pose."""
    import pickman as mod
    return mod.rig(sk).shoulder(_channels(keys), s)


def rides(sk, keys, s, offset):
    """`keys` with the `s` wrist so far from its shoulder (to his left, up, ahead), turned with the way his chest faces."""
    import pickman as mod
    a = np.radians(sum(float(np.asarray(keys.get(k, np.zeros(3)))[1]) for k in ('hips_rot', 'belly', 'spine', 'chest')))
    x, y, z = np.asarray(offset, float) * [1.0 if s == 'L' else -1.0, 1.0, 1.0]
    out = _channels(keys)
    out['hand' + s] = mod.rig(sk).shoulder(out, s) + [x * np.cos(a) + z * np.sin(a), y, -x * np.sin(a) + z * np.cos(a)]
    return out


def lifted(sk, keys, s, clear=0.0, down=True):
    """`keys` with the `s` hand raised (or, `down`, let down too) until the lowest of its fingers is `clear` off the ground."""
    import pickman as mod
    out = _channels(keys)
    for _ in range(3):
        wq, wp = world(sk, out)
        low = []
        for name in ('f1', 'f2', 'f3', 'f4', 'th'):
            for bone, k in ((f'{name}2{s}', 1), (f'{name}2{s}', 2)):
                b = sk.index(bone)
                low.append((wp[b] + qrot(wq[b], np.asarray(mod.digit(name, s)[k]) - sk.head[b]))[1] - (0.014 if k == 1 else 0.004))
        rise = clear - min(low)
        if abs(rise) < 0.002 or (rise < 0.0 and not down):
            break
        root, most = mod.rig(sk).shoulder(out, s), (mod.rig(sk).long['arm' + s] + mod.rig(sk).long['fore' + s]) * 0.99
        to = out['hand' + s] + [0.0, rise, 0.0] - root
        out['hand' + s] = root + to * min(1.0, most / float(np.linalg.norm(to)))
    return out


def drive(sk, keys, anchor, target, way=None, was=None, thumb=True, firm=0.012, near=0.22):
    """`keys` with the javelin's `anchor` (its point, or a place along it) brought to `target` (`firm`: about how near, metres; `near`: how far his hand
    may stray for it), the shaft lying along `way` as near as it goes: the hand's
    place, the wrist and the shaft's lie in the palm found together, the hand kept near where `keys` put it and the wrist near easy (`was`: or near another
    key's, that the arm does not turn over between two)."""
    from scipy.optimize import least_squares

    import pickman as mod
    rig = mod.rig(sk)
    out = _channels(keys)
    if was is None:
        out = shaft(sk, out, way if way is not None else np.asarray(target, float) - out['handR'], thumb=thumb)
    else:
        out.update({k: np.asarray(was[k], float) for k in ('wristR', 'spin')})
    flat = 0.0 if thumb else 180.0
    root, long = rig.shoulder(out, 'R'), (rig.long['armR'] + rig.long['foreR']) * 0.985
    place, easy = np.array(out['handR']), np.array(out['wristR'])
    b, spear_b = sk.index(mod.ANCHORS[anchor][0]), sk.index('spear')
    lies = mod.rig(sk).hands['R'].w
    target = np.asarray(target, float)
    want = None if way is None else unit(way)

    def pose(v):
        ch = Channels(out)
        ch['handR'], ch['wristR'], ch['spin'] = v[:3], v[3:6] * 100.0, v[6:7] * 100.0 + flat
        return ch

    def off(v):
        ch = pose(v)
        wq, wp = world(sk, ch)
        tip = wp[b] + qrot(wq[b], np.asarray(mod.ANCHORS[anchor][1], float) - sk.head[b])
        miss = [(tip - target) / firm, (v[:3] - place) / near, (v[3:6] * 100.0 - easy) / 55.0, v[6:7] * 100.0 / 60.0]
        miss.append([max(0.0, float(np.linalg.norm(v[:3] - root)) - long) / 0.004])
        if want is not None:
            miss.append((qrot(wq[spear_b], lies) - want) / 0.30)
        return np.concatenate(miss)
    lo = np.concatenate([place - 0.6, [LIMITS[0][0] / 100, LIMITS[1][0] / 100, -0.45, -SLANT / 100]])
    hi = np.concatenate([place + 0.6, [LIMITS[0][1] / 100, LIMITS[1][1] / 100, 0.50, SLANT / 100]])
    first = np.clip(np.concatenate([place, easy / 100.0, (np.asarray(out['spin'], float) - flat) / 100.0]), lo + 1e-4, hi - 1e-4)
    return pose(least_squares(off, first, bounds=(lo, hi), diff_step=1e-4, max_nfev=25).x)
