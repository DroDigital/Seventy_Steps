"""
The bodies on the wing (docs/FAUNA_MODELS.md): the crow, the gull, the whippoorwill, the bat and the moth, each sculpted with its wings spread, hung on
one wing's joints: shoulder, elbow, wrist, and the ends of the feathers (the bat's fingers), that lag and bend against the air. Each has a clip of beats
(`flap`), none quite like the last: the wing goes down spread and turned into the air, and comes up folded at the elbow and wrist, the body lifting on
each stroke under a head that is held still. The birds glide too, and `rise` is the first stroke off a perch. The body's middle is at the origin.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

import small
from bake import Kind
from small import TAU, ramp, wander

PRONE = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)  # noqa: E731  (sculpted upright, its belly to the eye: laid along its flight)
BACK = lambda p: np.stack([-p[:, 0], p[:, 2], p[:, 1]], 1)  # noqa: E731  (sculpted upright, its back to the eye)
AS_IS = lambda p: p  # noqa: E731


@dataclass
class Flier:
    span: float  # metres, tip to tip, as it is drawn: larger than life, as the creatures are
    laid: object  # how the sculpt is turned to fly along +z
    middle: tuple  # (y, z) of the body's middle, in spans, once laid
    wing: tuple  # the wing's joints in spans from the middle: shoulder, elbow, wrist, feather ends (x, y, z)
    root: tuple  # |x| in spans between which the body gives over to the wing
    body: tuple  # z in spans: the tail's root, the neck's root, the skull's
    beat: int  # frames to a beat
    beats: int  # beats to the clip
    lift: float  # degrees the wing goes up and down from the level it beats about...
    level: float  # ...and that level
    fold: float  # degrees the wrist folds back on the way up
    glide: tuple | None = None  # (arm, hand, ends) degrees up as it glides
    twist: float = 14.0  # degrees the wing is turned into the air on the way down
    heave: float = 0.02  # spans the body rises on each beat
    uneven: float = 0.12  # how far one beat differs from another
    head_up: float = 0.0  # degrees the head is bent up from where the sculpt has it
    pitch: float = 0.0  # degrees the whole is tilted up once laid
    limits: tuple = (5200, 1900, 650)
    legs: tuple | None = None  # (y, z) in spans, below and behind which its legs are; and how far they are tucked, degrees
    fan: tuple | None = None  # its spread tail, in spans: behind this z, and within this |x|, the skin is the tail's and not the wing's
    hind: tuple | None = None  # the moth's: the line (at x = 0 and x = 0.5, z in spans) behind which the hind wing is
    bending: float = 1.0  # how far the wing gives along its length: a feathered one by its joints, a moth's hardly


FLIERS = {
    'crow_fly': Flier(span=1.34, laid=PRONE, middle=(0.0, 0.235), wing=((0.045, 0.012, 0.075), (0.150, 0.022, 0.060), (0.275, 0.028, 0.085), (0.395, 0.045, 0.030)),
                      root=(0.030, 0.075), body=(-0.105, 0.085, 0.135), beat=16, beats=6, lift=36, level=8, fold=34, glide=(4, 3, 8), head_up=46, legs=(-0.052, -0.055, 78), fan=(-0.100, 0.080)),
    'gull_fly': Flier(span=1.66, laid=AS_IS, middle=(0.105, -0.005), wing=((0.040, 0.050, 0.050), (0.165, 0.075, 0.045), (0.265, 0.072, 0.040), (0.400, 0.030, -0.060)),
                      root=(0.028, 0.072), body=(-0.105, 0.055, 0.115), beat=23, beats=5, lift=30, level=7, fold=26, glide=(6, -4, -2), heave=0.026, fan=(-0.150, 0.095)),
    'whippoorwill_fly': Flier(span=0.96, laid=PRONE, middle=(0.0, 0.305), wing=((0.055, 0.018, 0.105), (0.165, 0.024, 0.105), (0.275, 0.030, 0.095), (0.400, 0.045, 0.045)),
                              root=(0.042, 0.090), body=(-0.105, 0.105, 0.145), beat=14, beats=7, lift=40, level=16, fold=30, glide=(24, 6, 6), uneven=0.2, head_up=66, fan=(-0.085, 0.120)),
    'bat': Flier(span=0.78, laid=PRONE, middle=(-0.030, 0.185), wing=((0.060, 0.035, 0.040), (0.140, 0.040, 0.030), (0.240, 0.045, 0.115), (0.380, 0.040, 0.070)),
                 root=(0.050, 0.098), body=(-0.095, 0.045, 0.080), beat=10, beats=9, lift=46, level=10, fold=40, twist=20, heave=0.045, uneven=0.3, head_up=62, pitch=22, limits=(4200, 1600, 560), legs=(-0.030, -0.055, 24)),
    'moth': Flier(span=0.27, laid=BACK, middle=(0.0, 0.300), wing=((0.055, 0.004, 0.060), (0.175, 0.004, 0.120), (0.300, 0.004, 0.150), (0.420, 0.004, 0.170)),
                  root=(0.060, 0.100), body=(-0.040, 0.095, 0.120), beat=6, beats=14, lift=66, level=12, fold=6, twist=22, heave=0.09, uneven=0.3, pitch=26, limits=(1800, 800, 320),
                  hind=(0.018, -0.070), bending=0.25),
}


def placed(name):
    """The sculpt's points carried to where they are as it flies, in metres."""
    k = FLIERS[name]

    def put(p):
        p = k.laid(np.asarray(p, float)) - (0.0, *k.middle)
        if k.head_up:
            share = ramp(k.body[1] - 0.015, k.body[2] + 0.01, p[:, 2]) * ramp(k.root[1] + 0.06, k.root[1], np.abs(p[:, 0]))
            p = small.tilted(p, k.head_up, (0.0, k.body[1] + 0.01), share)
        if k.legs:
            low = _legs(k, p)
            p = small.tilted(p, -k.legs[2], (k.legs[0] + 0.012, k.legs[1] + 0.03), low)
        return small.tilted(p, k.pitch) * k.span
    return put


def _legs(k, p):
    return ramp(k.legs[0] + 0.012, k.legs[0] - 0.008, p[:, 1]) * ramp(k.legs[1] + 0.055, k.legs[1] + 0.03, p[:, 2]) * (np.abs(p[:, 0]) < 0.08)


def _level(k, p):
    """Points in metres, as laid before the whole was tilted, in spans."""
    return small.tilted(p / k.span, -k.pitch)


def skeleton(name):
    k = FLIERS[name]
    at = lambda *p: tuple(small.tilted(np.array([p]), k.pitch)[0] * k.span)  # noqa: E731
    s, e, w, t = k.wing
    joints = [('body', None, (0, 0, 0)), ('tail', 'body', at(0, 0, k.body[0])), ('neck', 'body', at(0, 0, k.body[1])), ('head', 'neck', at(0, 0, k.body[2])),
              ('armL', 'body', at(*s)), ('foreL', 'armL', at(*e)), ('handL', 'foreL', at(*w)), ('endsL', 'handL', at(*t))]
    if k.hind:
        joints.append(('hindL', 'body', at(s[0], s[1], s[2] - 0.07)))
    return small.skeleton(joints)


def weights(name, p, tris, sk):
    k = FLIERS[name]
    q = _level(k, p)
    x, z = np.abs(q[:, 0]), q[:, 2]
    s = small.Shares(sk, len(p))
    narrow = ramp(k.root[1] + 0.02, k.root[0], x)
    wide = ramp(*k.root, x)
    if k.fan:
        fan = ramp(k.fan[0] + 0.02, k.fan[0] - 0.02, z) * ramp(k.fan[1] + 0.012, k.fan[1] - 0.004, x)
        s.take('tail', fan)
        wide = wide * (1 - fan)
    else:
        s.take('tail', ramp(k.body[0] + 0.03, k.body[0] - 0.03, z) * narrow)
    s.take('neck', ramp(k.body[1] - 0.02, k.body[1] + 0.02, z) * narrow)
    if k.hind:  # (its feelers go with its head, wide of it as they are)
        feelers = ramp(0.140, 0.160, z) * ramp(0.180, 0.165, x)
        narrow = np.maximum(narrow, feelers)
        wide = wide * (1 - feelers)
        split = k.hind[0] + (k.hind[1] - k.hind[0]) * x / 0.5
        behind = ramp(split + 0.008, split - 0.008, z)
    s.take('head', ramp(k.body[2] - 0.02, k.body[2] + 0.015, z) * narrow)
    for side, mine in (('L', q[:, 0] > 0), ('R', q[:, 0] < 0)):
        on = wide * mine
        s.take('arm' + side, on)
        for bone, joint in (('fore', k.wing[1]), ('hand', k.wing[2]), ('ends', k.wing[3])):
            half = 0.035 if bone != 'ends' else 0.06
            s.take(bone + side, on * ramp(joint[0] - half, joint[0] + half, x))
        if k.hind:
            s.take('hind' + side, on * behind)
    return s.mixed(tris, 3)


def _wings(out, up, elbow, wrist, ends, sweep, bend, fold, twist):
    """Both wings: degrees up at the shoulder, elbow, wrist and ends; the arm swept back, the elbow bent forward, the wrist folded back; the arm turned."""
    for side, m in (('L', 1.0), ('R', -1.0)):
        out['arm' + side] = (twist, m * sweep, m * up)
        out['fore' + side] = (twist * 0.3, -m * bend, m * elbow)
        out['hand' + side] = (twist * 0.4, m * fold, m * wrist)
        out['ends' + side] = (0.0, m * fold * 0.25, m * ends)
    return out


def _stroke(u):
    """How high the wing is (-1..1) `u` beats in, from the top: it takes a little longer coming down than going up."""
    u = u % 1.0
    return np.cos(TAU * (u / 1.12 if u < 0.56 else 0.5 + (u - 0.56) / 0.88))


def flap(k, sk, more=None):
    """`more`(its stance, beats, place in the loop 0..1): what else of it moves, where it has more to move than these have (fowl.py)."""
    n = k.beat * k.beats

    def pose(f):
        u = f / k.beat
        own = 1 + k.uneven * wander(f / n, 0.3, ((1, 1.0), (2, 0.8), (3, 0.5)))
        level = k.level + k.lift * k.uneven * 0.8 * wander(f / n, 1.7)
        rising = max(0.0, np.sin(TAU * ((u % 1.0) - 0.56) / 0.88)) if u % 1.0 > 0.56 else 0.0
        falling = max(0.0, np.sin(TAU * (u % 1.0) / 1.12)) if u % 1.0 < 0.56 else 0.0
        out = {}
        a, give = k.lift * own, k.bending
        _wings(out, up=level + a * 0.72 * _stroke(u), elbow=a * give * 0.30 * _stroke(u - 0.07) - 0.24 * k.fold * rising, wrist=a * give * 0.34 * _stroke(u - 0.13), ends=a * give * 0.36 * _stroke(u - 0.22),
               sweep=3 - 8 * falling + 5 * rising, bend=k.fold * 0.75 * rising, fold=k.fold * rising, twist=k.twist * (falling - 0.8 * rising))
        lift = _stroke(u + 0.30)  # (it is lifted by the stroke, a little after it)
        pitch = 2.6 * _stroke(u + 0.12) * (1 if not k.hind else 2.2)
        out['body'] = (-pitch, 2.5 * wander(f / n, 2.1), 3.0 * wander(f / n, 0.9))
        out['neck'] = (pitch * 0.5, -1.0 * wander(f / n, 2.1), -1.4 * wander(f / n, 0.9))
        out['head'] = (pitch * 0.5, 4.0 * wander(f / n, 3.3), -1.6 * wander(f / n, 0.9))
        out['tail'] = (4.0 * _stroke(u - 0.05) - 2.0, 3.0 * wander(f / n, 1.1), 5.0 * wander(f / n, 2.7))
        if k.hind:
            for side, m in (('L', 1.0), ('R', -1.0)):
                out['hind' + side] = (k.twist * 0.8 * (falling - 0.8 * rising), m * 2, m * (level + a * 0.80 * _stroke(u - 0.035)))
        out['at'] = {'body': (0.0, k.heave * k.span * lift * own, 0.0)}
        if more:
            more(out, u, f / n)
        return out
    return small.solved(sk, 'flap', n, pose, loop=True)


def glide(k, sk, more=None):
    n = 300
    arm, hand, ends = k.glide

    def pose(f):
        u = f / n
        tip = wander(u, 0.4)  # it rocks on the air, and each wing gives by itself
        out = {}
        for side, m in (('L', 1.0), ('R', -1.0)):
            own = wander(u, 1.3 + m, ((2, 1.0), (3, 0.7), (5, 0.5), (9, 0.2)))
            out['arm' + side] = (2.0 * own, m * 3, m * (arm + 2.5 * own))
            out['fore' + side] = (0.0, -m * 3, m * (1.5 * own))
            out['hand' + side] = (1.5 * own, m * 6, m * (hand + 3.0 * own))
            out['ends' + side] = (0.0, m * 2, m * (ends + 4.0 * wander(u, 2.6 + m, ((3, 1.0), (7, 0.8), (11, 0.5)))))
        out['body'] = (1.5 * wander(u, 2.2), 0.0, 4.0 * tip)
        out['neck'] = (0.0, 5.0 * wander(u, 3.1), -2.0 * tip)
        out['head'] = (-1.5 * wander(u, 2.2), 9.0 * wander(u, 3.1), -2.0 * tip)
        out['tail'] = (2.0 * wander(u, 4.1), 0.0, 9.0 * wander(u, 5.2, ((1, 1.0), (3, 0.8))))
        if more:
            more(out, 0.0, u)
        return out
    return small.solved(sk, 'glide', n, pose, loop=True)


def rise(k, sk, beat, more=None):
    """The first strokes off a perch: out of the fold, down hard and far, and up into the beat at its top."""
    n = 16
    first = beat['rot'][0]

    def pose(f):
        out = {}
        down, up = ramp(0, 9, f), ramp(9, n, f)
        folded = 1 - ramp(0, 5, f)
        high = 62 * (1 - down) - 52 * down * (1 - up)
        _wings(out, up=high * (1 - 0.35 * folded), elbow=(16 * (1 - down) - 14 * down) * (1 - up), wrist=(26 * (1 - ramp(1, 10, f)) - 16 * down) * (1 - up), ends=(20 * swing_of(f, 2, 11)) * (1 - up),
               sweep=14 * folded - 14 * down * (1 - up), bend=52 * folded + 18 * swing_of(f, 9, n), fold=78 * folded + 30 * swing_of(f, 9, n), twist=20 * swing_of(f, 1, 9) - 10 * swing_of(f, 9, n))
        out['tail'] = (-16 * (1 - up), 0, 0)
        out['neck'] = (-6 * (1 - up), 0, 0)
        out['head'] = (10 * (1 - up), 0, 0)
        if more:
            more(out, 0.0, 0.0)
        return out

    c = small.solved(sk, 'rise', n, pose)
    for f in range(9, n + 1):  # (into the beat's own first pose)
        t = float(ramp(9, n, f))
        for b in range(len(sk.names)):
            c['rot'][f, b] = small.slerp(c['rot'][f, b], first[b], t)
        c['pos'][f] = c['pos'][f] * (1 - t) + beat['pos'][0] * t
    return c


def swing_of(f, a, b):
    return float(np.sin(np.pi * np.clip((f - a) / (b - a), 0.0, 1.0)))


def clips(name, sk):
    k = FLIERS[name]
    beat = flap(k, sk)
    return [beat] + ([glide(k, sk), rise(k, sk, beat)] if k.glide else [])


ASIDE, OVER, AHEAD = (-1.35, 0.12), (-0.6, 0.75), (-0.25, 0.08)


def sheet(name):
    k = FLIERS[name]
    b = k.beat
    at = [('flap', 0, AHEAD)] + [('flap', round(b * u), AHEAD) for u in (0.2, 0.4, 0.56, 0.7, 0.85)] + [('flap', 0, OVER), ('flap', round(b * 0.3), ASIDE), ('flap', round(b * 0.7), OVER), ('flap', round(b * 0.75), ASIDE)]
    if k.glide:
        at += [('glide', 0, AHEAD), ('glide', 100, OVER), ('glide', 60, ASIDE)] + [('rise', f, AHEAD) for f in (0, 3, 6, 9, 12, 16)] + [('rise', 2, ASIDE)]
    return at


def kind(name):
    k = FLIERS[name]
    put = placed(name)
    return Kind(size=1.0, placed=put, skeleton=lambda: skeleton(name), weights=lambda p, t, sk: weights(name, p, t, sk), clips=lambda sk: clips(name, sk), sheet=sheet(name),
                limits=k.limits, height=round(k.span / 2, 3), grounded=False)
