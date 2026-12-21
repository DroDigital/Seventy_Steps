"""
How the Man of Leng's fists turn what they hold (man_of_leng_arms.py: the spear and the torch run through the fist, out of the thumb
side, so a shaft lies across the hand and never along it). biped_blow.place searches a wrist's three turns up to 80 degrees each, which
a held shaft drives to a broken wrist; here the wrist is kept within a man's: biped.py's wrist channel turns the hand about the axes it
had hanging at rest, palm inward and thumb forward, so its first turn bends it toward the thumb or the little finger (a man's wrist
gives some twenty degrees, a little more toward the little finger), its second twists it about its own length (the forearm's turning
of the palm up or down: some eighty), its third bends it toward the palm or the back of the hand (some sixty-five). The search is done
on the forearm as the pose leaves it, without solving the pose again for each trial.
"""

from __future__ import annotations

import numpy as np

from biped_blow import place, pose_of
from rig import euler, qinv, qrot

LIMITS = ((-22.0, 30.0), (-80.0, 80.0), (-65.0, 65.0))  # toward the thumb or the little finger, the twist, toward the palm or its back
_GRID = [np.linspace(a, b, n) for (a, b), n in zip(LIMITS, (5, 13, 11))]


def turned(mod, sk, keys, s, bone, toward, cost=0.0006, near=None, score_too=False):
    """The `s` wrist, within LIMITS, that turns `bone` (held in that hand) nearest `toward`: a little favour (`cost` a degree) to a wrist
    near straight and, given `near` (the wrist a frame before), to one near it, so that a turn never flips the hand over."""
    zero = {**keys, 'wrist' + s: (0.0, 0.0, 0.0)}
    wq, _ = pose_of(mod, sk, zero)
    fore, b = wq[sk.index('fore' + s)], sk.index(bone)
    rest = sk.tail[bone] - sk.head[b]
    local = qrot(qinv(fore), qrot(wq[b], rest / np.linalg.norm(rest)))  # the bone's way in the forearm's frame, the wrist straight
    want = np.asarray(toward, float) / np.linalg.norm(toward)

    def score(w):
        way = qrot(fore, qrot(euler(*w), local))
        out = -float(way @ want) + cost * (abs(w[0]) * 1.5 + abs(w[1]) * 0.5 + abs(w[2]))
        return out if near is None else out + 0.004 * float(np.abs(np.asarray(w) - near).sum())

    best = min(((p, y, r) for p in _GRID[0] for y in _GRID[1] for r in _GRID[2]), key=score)
    best = np.array(best)
    for step in (8.0, 4.0, 2.0, 1.0):
        moved = True
        while moved:
            moved = False
            for i in range(3):
                for d in (-step, step):
                    trial = best.copy()
                    trial[i] = np.clip(trial[i] + d, *LIMITS[i])
                    if score(trial) < score(best) - 1e-9:
                        best, moved = trial, True
    return (best, score(best)) if score_too else best


def hold(mod, sk, keys, s, anchor, target, bone, toward, rounds=3, lean=0.0, within=0.0, room=0.0, cost=0.0006, near=None):
    """`keys` with the `s` hand moved so that `anchor` lands on `target` and its wrist, within a man's, turned so that `bone` points as
    near `toward` as it can (each settles the other: a few rounds). Given `room`, the target may give that far each way, for the
    hand that holds it most easily (a fist held up, out or back twists the forearm: a hand's breadth can spare a wrist)."""
    target = np.asarray(target, float)
    if room > 0.0:
        best = None
        for d in np.stack(np.meshgrid(*[[-room, 0.0, room]] * 3), -1).reshape(-1, 3):
            trial = place(mod, sk, dict(keys), s, anchor, target + d)
            _, sc = turned(mod, sk, trial, s, bone, toward, cost=cost, near=near, score_too=True)
            sc += 0.3 * float(np.linalg.norm(d))
            if best is None or sc < best[0]:
                best = (sc, target + d)
        target = best[1]
    out = dict(keys)
    for k in range(rounds):
        out['wrist' + s] = turned(mod, sk, out, s, bone, toward, cost=cost, near=near)
        out = place(mod, sk, out, s, anchor, target, rounds=8, lean=lean if k == 0 else 0.0, within=within)
    return out


def head_of(mod, sk, keys, bone):
    """Where `bone`'s head (a held shaft's grip) is in the pose `keys` make."""
    _, wp = pose_of(mod, sk, keys)
    return wp[sk.index(bone)]


def aim(mod, sk, keys, s, bone, anchor, target, hand=None, rounds=4, lean=0.0):
    """`keys` with the `s` wrist at `hand` (else where `keys` has it) and turned, within a man's, so that `bone` points from the fist at
    `target`; then the fist carried along that line until `anchor` (a point on the shaft) is on it: first the hips (up to `lean`
    metres across the ground, a body leaning into a thrust), then the arm. A fist set where the shaft's length from the target is
    natural to the arm moves little."""
    import biped
    from biped_blow import arm, point
    out = dict(keys)
    if hand is not None:
        out['hand' + s] = np.asarray(hand, float)
    target = np.asarray(target, float)
    leant = 0.0
    for _ in range(rounds):
        out['wrist' + s] = turned(mod, sk, out, s, bone, target - head_of(mod, sk, out, bone))
        miss = target - point(mod, sk, out, anchor)
        if lean > leant:
            go = miss * [1.0, 0.0, 1.0]
            n = float(np.linalg.norm(go))
            if n > 1e-6:
                go *= min(1.0, (lean - leant) / n)
                out['hips'] = np.asarray(out.get('hips', (0.0, 0.0, 0.0)), float) + go
                leant += float(np.linalg.norm(go))
                miss = target - point(mod, sk, out, anchor)
        out['hand' + s] = biped.reach(mod, sk, out, s, np.asarray(out['hand' + s], float) + miss, most=arm(mod) * 0.995, palm=0.0)
    out['wrist' + s] = turned(mod, sk, out, s, bone, target - head_of(mod, sk, out, bone))
    return out


def facing(keys):
    """How far the chest is turned to its left (degrees): the trunk's yaws summed."""
    return sum(float(np.asarray(keys.get(k, (0.0, 0.0, 0.0)), float)[1]) for k in ('hips_rot', 'spine', 'chest'))


def low_fist(mod, sk, keys, s='R', forward=0.2, out=0.04, down=0.55, turn=0.0):
    """Where the `s` wrist is with the arm hung nearly straight from its shoulder and swung `forward` metres ahead of it and `out` to
    its side, as the trunk faces (plus `turn` degrees to its left): the underhand hold a shaft through the fist is levelled from."""
    import biped
    from math import cos, radians, sin
    a = radians(facing(keys) + turn)
    side = -1.0 if s == 'R' else 1.0
    ahead, across = np.array([sin(a), 0.0, cos(a)]), np.array([cos(a), 0.0, -sin(a)])  # (its left, as the chest faces)
    return biped.shoulder(mod, sk, keys, s) + ahead * forward + across * out * side + [0.0, -down, 0.0]


def _as_chest(keys, s, v):
    """`v` given for the left side (x to its left, y up, z ahead), mirrored for `s` and turned as the chest faces."""
    from math import cos, radians, sin
    a = radians(facing(keys))
    o = np.asarray(v, float) * [1.0 if s == 'L' else -1.0, 1.0, 1.0]
    return np.array([o[0] * cos(a) + o[2] * sin(a), o[1], -o[0] * sin(a) + o[2] * cos(a)])


def rides(mod, sk, keys, s, offset, pole=None):
    """`keys` with the `s` wrist at `offset` from its shoulder as the chest carries it (x to its left, y up, z ahead, turned as the chest
    faces): the hand not striking rides the trunk, as a held arm does, not left where it was while the body leans past it (an arm left
    so swings through its elbow's pole and flips over). With `pole` (given as for the left arm) the elbow's pole turns with the chest
    too, for a trunk that swings far round."""
    import biped
    out = dict(keys, **{'hand' + s: biped.shoulder(mod, sk, keys, s) + _as_chest(keys, s, offset)})
    if pole is not None:
        out['elbow' + s] = tuple(_as_chest(keys, s, pole))
    return out


def kept(mod, sk, frm, to, sides='LR'):
    """`to` with each of `sides`' wrists where `frm` held it as the chest carries it: its place from its shoulder turned with the trunk
    (a hand held still in the body's frame while the trunk crouches or swings round brings the head down or round into what it holds)."""
    import biped
    from math import cos, radians, sin
    out = dict(to)
    a = radians(facing(to) - facing(frm))
    for s in sides:
        o = np.asarray(frm['hand' + s], float) - biped.shoulder(mod, sk, frm, s)
        o = np.array([o[0] * cos(a) + o[2] * sin(a), o[1], -o[0] * sin(a) + o[2] * cos(a)])
        out['hand' + s] = biped.shoulder(mod, sk, to, s) + o
    return out
