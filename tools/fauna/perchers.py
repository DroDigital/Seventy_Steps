"""
The birds at rest (docs/FAUNA_MODELS.md): the crow, the gull and the whippoorwill as they sit, call and spring into the air, where the bodies of fliers.py
take over from them. Tripo gave two of them standing askew with the face to the camera: those are squared to their way and the head turned back to the
front, the turn eased in along the neck. Each hangs on the same few joints: a trunk in two parts over the feet, a neck in three, the breast that swells
as it breathes, the folded wings hinged at the shoulder with the long feathers a joint behind, the tail, and legs that are bent to wherever the body has
gone, for the feet stay where they stand. The head goes by itself, as a bird's does: a clip says where it looks in the world, and the neck takes up
whatever the body does under it. Numbers are in the sculpt's own units (its longest side is one) until the body is made its size.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

import small
from bake import Kind
from small import IDENT, TAU, Stance, beat, euler, held, qinv, qmul, qrot, ramp, rung, slerp, wander


@dataclass
class Turned:
    """A head that looked aside, turned back to the front."""
    degrees: float
    skull: tuple  # (x, z) of the upright axis it is turned about, once the body is square
    onto: float  # how far it is brought across, to stand over the line of the trunk
    root: tuple  # ((y, z), (up, ahead)): a point of the plane the neck leaves the body by, and the way out of it
    ease: tuple  # how far out of that plane the turn begins and is whole
    breast: float = 0.0  # ...and how much lower it begins on the breast, where there is more skin to take it


@dataclass
class Percher:
    size: float  # metres to a unit of the sculpt: larger than life, as the creatures are
    askew: float  # degrees it is turned to face ahead
    over: float  # how far it is brought across, to stand over x = 0
    stands: float  # how far ahead of the sculpt's middle its feet are: they are set at z = 0, and it is turned about them
    trunk: tuple  # (y, z) of the joints of body, chest, neck, nape and skull
    breast: tuple  # (y, z) of the middle of what swells, and how far it reaches
    tail: tuple  # (y, z) of its root and its end
    wing: tuple  # (x, y, z) of the shoulder, and of the joint the long feathers bend at
    outline: tuple  # (z, y) of the folded wing's edge, seen from the side
    inner: tuple  # (z, x) from the tail to the shoulder: how near the middle of the back the wing begins
    head: Turned | None = None
    straight: tuple | None = None  # (degrees, z from, z to): a tail sculpted bent, put in line
    feet: tuple = ()  # ((x, z) as sculpted, (x, z) as it stands, degrees it is turned)
    legs: tuple | None = None  # (x, y, z) of the knee inside the body, the hock and the ankle; none: it sits on its belly
    toes: float = 0.10  # from the ankle to the ends of them
    limits: tuple = (5200, 1900, 650)
    turns: tuple = (0.27, 0.34)  # the share of a look the neck and the nape take: the skull has the rest


PERCHERS = {
    'crow_perch': Percher(
        size=0.60, askew=-90.0, over=0.0, stands=0.118, trunk=((0.36, 0.055), (0.465, 0.165), (0.585, 0.262), (0.640, 0.305), (0.690, 0.338)), breast=(0.44, 0.33, 0.17),
        tail=((0.300, -0.170), (0.120, -0.500)), wing=((0.118, 0.535, 0.275), (0.095, 0.390, -0.060)),
        outline=((0.30, 0.575), (0.328, 0.53), (0.30, 0.47), (0.24, 0.395), (0.19, 0.375), (0.08, 0.333), (0.0, 0.303), (-0.10, 0.292), (-0.22, 0.268), (-0.36, 0.222), (-0.45, 0.198),
                 (-0.45, 0.225), (-0.21, 0.375), (-0.03, 0.51), (0.02, 0.55), (0.10, 0.58), (0.20, 0.62), (0.27, 0.615)),
        inner=((-0.45, 0.020), (-0.20, 0.030), (0.0, 0.055), (0.10, 0.085), (0.30, 0.080)), legs=((0.076, 0.285, 0.125), (0.077, 0.165, 0.076), (0.083, 0.032, 0.116))),
    'gull_perch': Percher(
        size=0.58, askew=61.3, over=0.0554, stands=0.195, trunk=((0.50, 0.070), (0.560, 0.230), (0.690, 0.345), (0.775, 0.372), (0.855, 0.388)), breast=(0.52, 0.42, 0.21),
        tail=((0.400, -0.190), (0.350, -0.500)), wing=((0.150, 0.645, 0.290), (0.100, 0.480, -0.130)),
        outline=((0.26, 0.715), (0.322, 0.668), (0.358, 0.61), (0.342, 0.56), (0.25, 0.485), (0.13, 0.420), (0.06, 0.402), (0.0, 0.405), (-0.10, 0.413), (-0.30, 0.411), (-0.45, 0.385),
                 (-0.60, 0.368), (-0.62, 0.40), (-0.57, 0.475), (-0.45, 0.51), (-0.32, 0.55), (-0.20, 0.605), (-0.10, 0.66), (0.0, 0.71), (0.10, 0.74), (0.20, 0.75)),
        inner=((-0.36, -0.040), (-0.30, 0.020), (-0.15, 0.055), (0.0, 0.070), (0.20, 0.100), (0.35, 0.110)),
        head=Turned(-61.0, (0.033, 0.400), -0.0205, ((0.76, 0.42), (0.90, 0.44)), (-0.10, 0.10)),
        feet=(((0.099, 0.147), (0.101, 0.157), -8.0), ((-0.103, 0.166), (-0.101, 0.157), -4.0)), legs=((0.101, 0.375, 0.195), (0.101, 0.225, 0.150), (0.101, 0.046, 0.162)), toes=0.17),
    'whippoorwill_perch': Percher(
        size=0.415, askew=80.0, over=0.0571, stands=0.200, trunk=((0.130, 0.020), (0.165, 0.200), (0.235, 0.315), (0.275, 0.345), (0.310, 0.370)), breast=(0.13, 0.40, 0.18),
        tail=((0.150, -0.150), (0.080, -0.500)), wing=((0.125, 0.215, 0.290), (0.145, 0.080, -0.030)),
        outline=((0.28, 0.255), (0.350, 0.21), (0.355, 0.16), (0.30, 0.10), (0.24, 0.06), (0.15, 0.030), (0.02, -0.03), (-0.20, -0.04), (-0.31, -0.02), (-0.275, 0.055), (-0.17, 0.085),
                 (-0.195, 0.125), (-0.17, 0.185), (-0.05, 0.260), (0.05, 0.300), (0.20, 0.320), (0.25, 0.290)),
        inner=((-0.28, 0.085), (-0.10, 0.070), (0.0, 0.075), (0.20, 0.090), (0.35, 0.100)),
        head=Turned(-70.8, (0.055, 0.365), -0.067, ((0.24, 0.50), (0.966, 0.26)), (-0.03, 0.05), 0.07), straight=(3.0, -0.05, -0.25)),
}


def placed(name):
    """The sculpt's points carried to where they are as it sits square, looking ahead, in metres."""
    k = PERCHERS[name]

    def put(p):
        p = small.turned(np.asarray(p, float), k.askew)
        p[:, 0] += k.over
        if k.straight:
            degrees, a, b = k.straight
            p = small.turned(p, degrees, (0.0, (a + b) / 2 + 0.05), ramp(a, b, p[:, 2]))
        if k.head:
            p = _fronted(k.head, p)
        for was, to, degrees in k.feet:
            mine = np.sign(p[:, 0]) == np.sign(was[0])
            p = small.turned(p, degrees, was, mine * ramp(0.16, 0.06, p[:, 1]))
            leg = mine * ramp(0.34, 0.27, p[:, 1]) * ramp(-0.05, 0.02, p[:, 2])
            p[:, 0] += leg * (to[0] - was[0])
            p[:, 2] += leg * (to[1] - was[1])
        return (p - (0.0, 0.0, k.stands)) * k.size
    return put


def _fronted(h, p):
    (y, z), (up, ahead) = h.root
    out = (p[:, 1] - y) * up + (p[:, 2] - z) * ahead
    begins = h.ease[0] - h.breast * ramp(0.32, 0.46, p[:, 2]) * ramp(0.15, 0.08, np.abs(p[:, 0]))
    share = ramp(begins, h.ease[1], out)
    p = small.turned(p, h.degrees, h.skull, share)
    p[:, 0] += share * h.onto
    return p


def skeleton(name):
    k = PERCHERS[name]
    at = lambda v: tuple((np.asarray(v) - (0.0, 0.0, k.stands)) * k.size)  # noqa: E731
    mid = lambda v: at((0.0, v[0], v[1]))  # noqa: E731
    body, chest, neck, nape, head = k.trunk
    joints = [('stand', None, (0.0, 0.0, 0.0)), ('body', 'stand', mid(body)), ('chest', 'body', mid(chest)), ('breast', 'chest', mid(k.breast)), ('neck', 'chest', mid(neck)),
              ('nape', 'neck', mid(nape)), ('head', 'nape', mid(head)), ('tail', 'body', mid(k.tail[0])), ('wingL', 'chest', at(k.wing[0])), ('quillL', 'wingL', at(k.wing[1]))]
    if k.legs:
        knee, hock, ankle = k.legs
        joints += [('legL', 'body', at(knee)), ('shankL', 'legL', at(hock)), ('footL', 'stand', at(ankle))]
    return small.skeleton(joints)


def _past(p, here, there, half):
    """0..1 as points go past `here` (y, z) on the way to `there`."""
    way = np.subtract(there, here) / np.hypot(*np.subtract(there, here))
    return ramp(-half, half, (p[:, 1] - here[0]) * way[0] + (p[:, 2] - here[1]) * way[1])


def folded(k, p):
    """0..1: how much of the folded wing each point is, its lower edge sharp and its upper one lost in the feathers of the back."""
    z, x = np.array(k.inner).T
    off = np.abs(p[:, 0]) - np.interp(p[:, 2], z, x)
    return ramp(-0.012, 0.022, small.within(k.outline, p[:, [2, 1]])) * ramp(-0.015, 0.035, off)


def weights(name, p, tris, sk):
    k = PERCHERS[name]
    p = p / k.size + (0.0, 0.0, k.stands)
    x, y, z = p.T
    body, chest, neck, nape, head = k.trunk
    s = small.Shares(sk, len(p))
    s.take('body', np.ones(len(p)))
    s.take('chest', _past(p, chest, neck, 0.11))
    swells = 1 - np.sqrt((x / 1.1) ** 2 + (y - k.breast[0]) ** 2 + (z - k.breast[1]) ** 2) / k.breast[2]
    s.take('breast', ramp(0.0, 0.75, swells))
    s.take('neck', _past(p, neck, nape, 0.075))
    s.take('nape', _past(p, nape, head, 0.050))
    s.take('head', _past(p, head, np.add(head, np.subtract(head, nape)), 0.040))
    s.take('tail', _past(p, k.tail[0], k.tail[1], 0.06) * ramp(0.0, -0.08, z))
    wing = folded(k, p)
    behind = _past(p, k.wing[1][1:], np.add(k.wing[1][1:], np.subtract(k.wing[1][1:], k.wing[0][1:])), 0.10)
    for side, mine in (('L', x > 0), ('R', x < 0)):
        s.take('wing' + side, wing * mine)
        s.take('quill' + side, wing * mine * behind)
        if k.legs:
            _leg(s, k, side, mine, x, y, z)
    return s.mixed(tris, 4, ramp(-0.004, 0.06, y) if k.legs else 1.0)


def _leg(s, k, side, mine, x, y, z):
    knee, hock, ankle = k.legs
    below = mine * ramp(-0.10, -0.04, z)
    s.take('leg' + side, below * ramp(knee[1] + 0.035, knee[1] - 0.075, y) * ramp(0.015, 0.045, np.abs(x)))
    s.take('shank' + side, below * ramp(hock[1] + 0.022, hock[1] - 0.022, y))
    s.take('foot' + side, below * ramp(ankle[1] + 0.022, ankle[1] - 0.004, y))


def posed(k, sk, s, still=0.75):
    """
    The joints' turns for a stance. `at`: its body is carried so far; `body`, `chest`, `tail`, `lean` (the neck, before it looks) and the wings (`wings`
    both, `wingL`; `quills` their long feathers) are turned, a wing's turns as the left has them: tip up, tip in, side up; `look`: where the head is turned
    in the world (yaw, pitch, tilt); `reach`: how far it is carried; `breast`: how far it swells. `still`: how much of what the body does under it the
    head does not share.
    """
    out, off = {}, {}
    out['body'], out['chest'], out['tail'] = euler(*s['body']), euler(*s['chest']), euler(*s['tail'])
    off['body'], off['breast'] = s['at'] * k.size, s['breast'] * k.size
    trunk = qmul(out['body'], out['chest'])
    rest = {b: sk.head[sk.index(b)] for b in ('body', 'chest', 'neck')}
    hips = rest['body'] + off['body']
    chest = hips + qrot(out['body'], rest['chest'] - rest['body'])
    moved = chest + qrot(trunk, rest['neck'] - rest['chest']) - rest['neck']
    lean = euler(*s['lean'])
    yaw, pitch, tilt = s['look']
    look = qmul(qinv(qmul(trunk, lean)), euler(pitch, yaw, tilt))
    a, b = k.turns
    out['neck'], out['nape'], out['head'] = qmul(lean, slerp(IDENT, look, a)), slerp(IDENT, look, b), slerp(IDENT, look, 1 - a - b)
    by, more = trunk, s['reach'] * k.size - still * moved  # (the neck is drawn out or in by as much as the head stays behind)
    for bone, share in (('neck', 0.30), ('nape', 0.35), ('head', 0.35)):
        off[bone] = qrot(qinv(by), more * share)
        by = qmul(by, out[bone])
    for side, m in (('L', 1.0), ('R', -1.0)):
        for bone, both in (('wing', 'wings'), ('quill', 'quills')):
            pitch, yaw, roll = s[both] + s[bone + side]
            out[bone + side] = (pitch, m * yaw, m * roll)
        if k.legs:
            _stood(k, sk, s, side, hips, out, off)
    out['at'] = off
    return out


OUT = 0.988  # of its whole length, how far a leg is straightened


def _stood(k, sk, s, side, hips, out, off):
    """A leg bent between the body and the foot, which stays where it stands until the leg is out: then it goes up onto its toes, and off."""
    bones = ('leg' + side, 'shank' + side, 'foot' + side)
    knee, hock, ankle = (sk.head[sk.index(b)] for b in bones)
    root = hips + qrot(out['body'], knee - sk.head[sk.index('body')])
    longest = OUT * (np.linalg.norm(hock - knee) + np.linalg.norm(ankle - hock))
    far = np.linalg.norm(ankle - root)
    target = root + (ankle - root) * min(1.0, longest / far)
    out[bones[0]], out[bones[1]], _, tip = small.reached(sk, bones, out['body'], root, target, qrot(out['body'], np.array([0.0, 0.0, -1.0])))
    off[bones[2]] = tip - ankle
    risen = off[bones[2]][1] / (k.toes * k.size)
    out[bones[2]] = (min(72.0, np.degrees(np.arcsin(np.clip(risen, 0.0, 1.0)))), 0.0, 0.0)


@dataclass
class Rest:
    """How a bird passes the time: a loop of `N` frames."""
    looks: list  # (frame, (yaw, pitch, tilt))
    turn: float  # frames a look takes
    shifts: list = field(default_factory=list)  # (frame, which foot its weight goes to: 1 the left)
    flicks: list = field(default_factory=list)  # (frame, degrees) of the tail
    shrugs: list = field(default_factory=list)  # frames at which it settles its wings
    rouse: tuple = ()  # frames at which it shakes itself out
    preen: tuple | None = None  # (from, to, (yaw, pitch, tilt)) its head goes round into a shoulder
    stretch: tuple | None = None  # (from, to, how far up)
    breaths: int = 12
    depth: float = 0.011


N = 900
RESTS = {
    'crow_perch': Rest(
        looks=[(46, (38, 4, 10)), (78, (30, 16, -18)), (120, (-12, -4, 4)), (160, (-50, 2, -8)), (188, (-64, 8, 14)), (234, (-18, 0, 0)), (272, (14, 26, -24)), (312, (8, 28, 18)),
               (356, (26, -8, 0)), (402, (72, 0, 6)), (438, (52, -4, -10)), (474, (8, 0, 0)), (716, (-18, -8, 0)), (752, (-44, 8, 12)), (786, (12, 0, -14)), (826, (30, 10, 8)), (866, (6, 0, 0))],
        turn=5, shifts=[(130, 1.0), (338, -0.2), (450, -1.0), (690, 0.6), (850, 0.0)], flicks=[(206, 15), (430, 11), (800, 14)], shrugs=[248, 838], rouse=(692,), preen=(512, 672, (128, 40, -20)),
        breaths=12, depth=0.010),
    'gull_perch': Rest(
        looks=[(70, (34, -3, 0)), (150, (-28, -7, 0)), (222, (-54, 0, 5)), (286, (-6, -10, 0)), (344, (20, -10, 0)), (420, (10, 3, -4)), (474, (62, -3, 0)), (538, (18, 0, 0)), (776, (-20, -7, 0)), (846, (3, -3, 0))],
        turn=12, shifts=[(110, -1.0), (300, 0.0), (440, 0.9), (740, -0.4), (840, 0.0)], flicks=[(262, 7), (752, 10)], shrugs=[448], rouse=(738,), preen=(566, 718, (-122, 46, 16)), stretch=(306, 400, 0.055),
        breaths=9, depth=0.012),
    'whippoorwill_perch': Rest(
        looks=[(190, (30, 0, 3)), (430, (16, -3, 0)), (560, (-22, 2, -3)), (820, (0, 0, 0))], turn=46, shrugs=[668], rouse=(650,), breaths=10, depth=0.014),
}


def eased(f, steps, turn):
    """Where something that goes by steps [(frame, value)] is: held, each reached in `turn` frames; closed over the loop."""
    return float(small.looks(f, N, [(at, (v, 0, 0)) for at, v in steps], turn)[0]) if steps else 0.0


def resting(name, f):
    """The stance at frame `f` of the loop."""
    r = RESTS[name]
    f = f % N
    u = f / N
    s = Stance()
    s.add('look', small.looks(f, N, r.looks, r.turn))
    s.add('chest', (0.0, 0.16 * small.looks(f - 5, N, r.looks, r.turn * 3 + 8)[0], 0.0))  # (the shoulders come after the head, a little)
    s.add('reach', (0.0, -0.010, 0.004), sum(beat(f, at, r.turn * 1.8) for at, _ in r.looks) if r.turn < 20 else 0.0)
    s.add('look', (1.2 * wander(u, 0.3, ((5, 1.0), (7, 0.8), (11, 0.6))), 1.0 * wander(u, 1.9, ((4, 1.0), (9, 0.7))), 0.0))
    _breathes(s, r, u)
    _weight(s, r, f)
    for at, far in r.flicks:
        s.add('tail', (-far, 0.0, far * 0.25), rung(f, at, 13, 8))
    for at in r.shrugs:
        _shrugs(s, f - at)
    for at in r.rouse:
        _shakes(s, name, f - at)
    if r.preen:
        _preens(s, r, f)
    if r.stretch:
        a, b, up = r.stretch
        w = held(f, a, b, 26, 34)
        s.add('reach', (0.0, up, 0.012), w).add('body', (-3.0, 0.0, 0.0), w).add('breast', (0.0, 0.008, -0.010), w)
    return s


def _breathes(s, r, u):
    """In, and more slowly out: the breast first, then the back and the wings that lie on it."""
    air = lambda late: (0.5 - 0.5 * np.cos(TAU * ((r.breaths * u - late) % 1.0) ** 0.8)) * (1 + 0.25 * wander(u, 0.7))  # noqa: E731
    first, then = air(0.0), air(0.12)
    s.add('breast', (0.0, -0.15 * r.depth, r.depth), first).add('chest', (-0.8, 0.0, 0.0), then).add('wings', (0.4, -0.6, 1.3), then).add('tail', (0.9, 0.0, 0.0), air(0.25))


def _weight(s, r, f):
    """Its weight goes over one foot and stays there; the tail and the wings follow after."""
    now, late = eased(f, r.shifts, 24), eased(f - 7, r.shifts, 26)
    dip = sum(small.swing((f - at) / 26.0) for at, _ in r.shifts)
    s.add('at', (0.026 * now, -0.004 * abs(now) - 0.012 * dip, 0.004 * dip)).add('body', (1.5 * dip, 2.5 * now, -4.0 * now)).add('chest', (0.0, -1.0 * late, 2.2 * late))
    s.add('tail', (1.5 * dip, 4.0 * (late - now) + 1.5 * late, 3.0 * late)).add('wings', (0.0, -1.0, 2.0), dip)


def _shrugs(s, t):
    """The wings are lifted off the back, one a little after the other, shuffled, and laid down again."""
    for side, late, far in (('L', 0.0, 1.0), ('R', 5.0, 0.85)):
        up, again = beat(t, late, 26), beat(t, 24 + late * 0.6, 18)
        s.add('wing' + side, (9.0, -9.0, 15.0), far * up + 0.4 * again)
        s.add('quill' + side, (5.0, -8.0, 4.0), far * beat(t, late + 4, 28) + 0.5 * again)
    whole = beat(t, 2, 30)
    s.add('chest', (-4.0, 0.0, 2.0 * rung(t, 20, 14, 10)), whole).add('body', (3.0, 0.0, 0.0), whole).add('at', (0.0, 0.008, 0.0), whole).add('tail', (3.0, 0.0, 0.0), beat(t, 10, 34))


def _shakes(s, name, t):
    """Every feather is raised, the whole bird shakes from the head back to the tail, and it is all laid down."""
    slow = name == 'whippoorwill_perch'
    swell = held(t, 0, 60, 24, 60) if slow else held(t, 0, 30, 10, 22)
    s.add('breast', (0.0, 0.0, 0.030), swell).add('wings', (2.0, -6.0, 9.0), swell).add('reach', (0.0, -0.022, 0.0), swell).add('chest', (-3.0, 0.0, 0.0), swell)
    far = 0.35 if slow else 1.0
    s.add('look', (0.0, 0.0, 22.0), far * rung(t, 8, 7, 9)).add('chest', (0.0, 0.0, 9.0), far * rung(t, 11, 7, 10)).add('body', (0.0, 5.0, 0.0), far * rung(t, 14, 7, 9))
    s.add('tail', (0.0, 13.0, 0.0), far * rung(t, 18, 7, 11)).add('wings', (0.0, -5.0, 6.0), far * abs(rung(t, 12, 9, 10)))


def _preens(s, r, f):
    """Its head goes round into the feathers of a shoulder, works down them in small quick bites, and comes out."""
    a, b, (yaw, pitch, tilt) = r.preen
    side = 'L' if yaw > 0 else 'R'
    m = np.sign(yaw)
    w = held(f, a, b, 16, 14)
    t = f - a
    works = max(0.0, np.sin(TAU * t / 58.0)) ** 0.5 * w  # (bites, and stops between)
    along = float(ramp(30, b - a, t))
    s.to('look', (yaw + m * 16 * along, pitch + 9 * np.sin(TAU * t / 9.0) * works + 5 * along, tilt + 6 * np.sin(TAU * t / 41.0)), w)
    s.add('lean', (-4.0, m * 30.0, -m * 6.0), w).add('chest', (-3.0, m * 8.0, -m * 5.0), held(f, a + 4, b, 22, 20)).add('body', (0.0, m * 4.0, 0.0), held(f, a + 8, b, 26, 24))
    s.add('wing' + side, (7.0, -6.0, 13.0), held(f, a + 10, b - 4, 18, 26)).add('quill' + side, (3.0, -4.0, 5.0), held(f, a + 16, b, 18, 26))
    s.add('reach', (0.0, -0.012, -0.012), w)


def caws(s, f):
    """The crow: it bows into each caw from the hips, throat out and shoulders up, its tail pressed down under it."""
    bowed = held(f, 0, 56, 7, 13)
    s.to('look', (0.0, 0.0, 0.0), bowed)
    s.add('body', (9.0, 0.0, 0.0), bowed).add('at', (0.0, -0.022, -0.012), bowed).add('tail', (-6.0, 0.0, 0.0), bowed).add('quills', (-3.0, 0.0, 0.0), bowed)
    for at, far in ((5, 0.9), (26, 0.8), (45, 1.1)):
        draws, cries = small.swing((f - at + 5) / 9.0), beat(f, at, 20) * far
        s.add('reach', (0.0, 0.004, -0.030), draws).add('look', (0.0, 7.0, 0.0), draws).add('chest', (-3.0, 0.0, 0.0), draws)
        s.add('body', (13.0, 0.0, 0.0), cries).add('chest', (3.0, 0.0, 0.0), cries).add('at', (0.0, -0.016, 0.0), cries).add('look', (0.0, -13.0, 0.0), cries)
        s.add('reach', (0.0, 0.010, 0.040), cries).add('breast', (0.0, 0.018, 0.024), cries)
        s.add('wings', (3.0, -8.0, 15.0), beat(f, at + 1, 22) * far).add('quills', (-7.0, -5.0, 0.0), beat(f, at + 3, 22) * far)
        s.add('tail', (-15.0, 0.0, 0.0), beat(f, at + 2, 22) * far)
    return 0.75 - 0.5 * bowed


def long_call(s, f):
    """The gull: its neck goes down before its feet, is flung up until the bill is at the sky, and it calls as it comes slowly down from there."""
    down, up = held(f, 0, 13, 12, 7), held(f, 14, 54, 9, 24)
    s.to('look', (0.0, 62.0, 0.0), down).add('lean', (46.0, 0.0, 0.0), down).add('body', (13.0, 0.0, 0.0), down).add('reach', (0.0, -0.060, 0.050), down).add('at', (0.0, -0.020, 0.0), down)
    s.add('tail', (-9.0, 0.0, 0.0), held(f, 3, 14, 10, 8))
    falls = float(ramp(24, 62, f))
    s.to('look', (0.0, -64.0 + 34.0 * falls, 0.0), up).add('body', (-8.0, 0.0, 0.0), up).add('at', (0.0, -0.018, 0.010), up).add('reach', (0.0, 0.070, 0.030 + 0.030 * falls), up).add('lean', (6.0, 0.0, 0.0), up)
    s.add('breast', (0.0, 0.014, 0.018), up).add('wings', (3.0, -5.0, 9.0), held(f, 17, 52, 10, 26)).add('tail', (-7.0, 0.0, 0.0), held(f, 19, 54, 9, 22))
    for at, far in ((23, 1.0), (33, 0.9), (43, 0.8), (53, 0.55)):
        s.add('look', (0.0, 13.0, 0.0), beat(f, at, 10) * far).add('reach', (0.0, -0.014, 0.024), beat(f, at, 10) * far).add('breast', (0.0, 0.0, 0.014), beat(f, at + 1, 10) * far)
        s.add('wings', (0.0, -3.0, 5.0), beat(f, at + 2, 11) * far).add('tail', (-6.0, 0.0, 0.0), beat(f, at + 3, 11) * far).add('chest', (2.5, 0.0, 0.0), beat(f, at, 11) * far)
    return 0.75 - 0.6 * down


def names_itself(s, f):
    """The whippoorwill: a jerk of the head for each of its three notes, the last the hardest, the body swelling with them."""
    full = held(f, 0, 52, 9, 18)
    s.to('look', (0.0, -6.0, 0.0), full).add('breast', (0.0, 0.0, 0.018), full).add('wings', (1.0, -4.0, 6.0), full).add('body', (-1.5, 0.0, 0.0), full)
    for at, far in ((8, 0.9), (25, 0.7), (40, 1.25)):
        draws, cries = small.swing((f - at + 6) / 10.0), beat(f, at, 17) * far
        s.add('look', (0.0, 9.0, 0.0), draws).add('reach', (0.0, -0.012, -0.018), draws)
        s.add('look', (0.0, -21.0, 0.0), cries).add('reach', (0.0, 0.034, 0.030), cries).add('chest', (-2.5, 0.0, 0.0), cries).add('breast', (0.0, 0.0, 0.026), beat(f, at + 1, 18) * far)
        s.add('wings', (1.0, -5.0, 8.0), beat(f, at + 2, 18) * far).add('tail', (4.0, 0.0, 0.0), beat(f, at + 3, 18) * far)
    return 0.75 - 0.45 * full


@dataclass
class Leap:
    """How it leaves its perch, in sculpt units and degrees: down first, then away."""
    down: tuple  # (y, z)
    bow: float  # degrees its breast goes down as it crouches
    away: tuple  # (y, z) it has gone by the last frame
    level: float  # degrees its body has come down toward its flight by then
    glance: float  # degrees up it looks first
    lift: tuple  # the wings' turn by the last frame, and...
    spread: tuple  # ...their long feathers'


LEAPS = {
    'crow_perch': Leap((-0.105, -0.015), 11, (0.215, 0.200), 6, -20, (13, -19, 35), (8, -18, 8)),
    'gull_perch': Leap((-0.120, -0.010), 10, (0.225, 0.210), -4, -16, (12, -15, 31), (7, -14, 6)),
    'whippoorwill_perch': Leap((-0.004, -0.020), 3, (0.230, 0.210), -10, -14, (12, -15, 34), (7, -13, 7)),
}


def springs(name, s, f):
    """A glance up, a deep crouch, and off: the legs push it up and forward until they are out, and the wings are already coming away from its back."""
    way = LEAPS[name]
    down = float(ramp(0, 7, f))
    push = float(np.clip((f - 6.5) / 7.5, 0.0, 1.0)) ** 1.6
    opens, trails = float(ramp(4, 14, f)), float(ramp(6, 15, f))
    left = down * (1 - ramp(6.5, 11, f))
    s.to('look', (0.0, way.glance, 0.0), ramp(0, 4, f))
    s.add('at', (0.0, *way.down), left).add('at', (0.0, *way.away), push)
    s.add('body', (way.bow, 0.0, 0.0), left).add('body', (way.level, 0.0, 0.0), push).add('chest', (-4.0, 0.0, 0.0), left)
    s.add('look', (0.0, 10.0, 0.0), push).add('reach', (0.0, -0.012, -0.016), left).add('reach', (0.0, 0.004, 0.040), push)
    s.add('wings', (0.0, -4.0, 7.0), left).add('wings', way.lift, opens).add('quills', way.spread, trails)
    s.add('tail', (7.0, 0.0, 0.0), left).add('tail', (5.0, 0.0, 0.0), push)
    return 0.75 * (1 - push)


CALLS = {'crow_perch': (70, caws), 'gull_perch': (80, long_call), 'whippoorwill_perch': (70, names_itself)}
SPRING = 14


def clips(name, sk):
    k = PERCHERS[name]
    frames, calls = CALLS[name]

    def call(f):
        s = resting(name, 0)
        still = calls(s, f)
        return posed(k, sk, s, still)

    def spring(f):
        s = resting(name, 0)
        still = springs(name, s, f)
        return posed(k, sk, s, still)

    return [small.solved(sk, 'sit', N, lambda f: posed(k, sk, resting(name, f)), loop=True), small.solved(sk, 'call', frames, call), small.solved(sk, 'spring', SPRING, spring)]


ASIDE, OVER, AHEAD, BEHIND = (-1.35, 0.10), (-0.7, 0.75), (-0.35, 0.10), (2.6, 0.25)
SHEETS = {
    'crow_perch': [('sit', 0, ASIDE), ('sit', 0, AHEAD), ('sit', 0, BEHIND), ('sit', 0, OVER), ('sit', 95, AHEAD), ('sit', 205, AHEAD), ('sit', 256, BEHIND), ('sit', 300, ASIDE), ('sit', 580, ASIDE), ('sit', 580, AHEAD),
                   ('sit', 580, OVER), ('sit', 706, AHEAD), ('call', 4, ASIDE), ('call', 11, ASIDE), ('call', 52, ASIDE), ('call', 52, AHEAD)],
    'gull_perch': [('sit', 0, ASIDE), ('sit', 0, AHEAD), ('sit', 0, BEHIND), ('sit', 0, OVER), ('sit', 240, AHEAD), ('sit', 350, ASIDE), ('sit', 456, BEHIND), ('sit', 640, AHEAD), ('sit', 640, BEHIND), ('sit', 752, AHEAD),
                   ('call', 6, ASIDE), ('call', 13, ASIDE), ('call', 25, ASIDE), ('call', 40, ASIDE), ('call', 40, AHEAD)],
    'whippoorwill_perch': [('sit', 0, ASIDE), ('sit', 0, AHEAD), ('sit', 0, BEHIND), ('sit', 0, OVER), ('sit', 300, AHEAD), ('sit', 300, ASIDE), ('sit', 700, AHEAD), ('sit', 700, ASIDE), ('sit', 686, BEHIND),
                           ('call', 4, ASIDE), ('call', 14, ASIDE), ('call', 46, ASIDE), ('call', 46, AHEAD)],
}


def sheet(name):
    return SHEETS[name] + [('spring', f, ASIDE) for f in (3, 7, 9, 11, 14)] + [('spring', 14, AHEAD), ('spring', 14, BEHIND)]


# The whippoorwill's eyes shine, as a nightjar's do (src/render/models/lifeShine.ts): where its left one is in its head, metres.
EYES = {'whippoorwill_perch': (0.0286, 0.1429, 0.1006)}


def kind(name):
    k = PERCHERS[name]
    at = EYES.get(name)
    anchors = {'eyeL': ('head', at), 'eyeR': ('head', (-at[0], *at[1:]))} if at else {}
    return Kind(size=1.0, placed=placed(name), skeleton=lambda: skeleton(name), weights=lambda p, t, sk: weights(name, p, t, sk), clips=lambda sk: clips(name, sk), sheet=sheet(name), limits=k.limits, anchors=anchors)
