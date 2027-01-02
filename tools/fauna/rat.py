"""
The rat (docs/FAUNA_MODELS.md): it sits hunched with its nose at work and its tail along the ground, gets up on its haunches to try the air, trots with
its nose low, and bounds. The sculpt stands as it should but for its forepaws, one before the other, which are set side by side; its whiskers, thick
as straws and standing straight out, are made less and swept back along the cheeks. Its paws are placed, and its legs bent to reach them (small.reached): so they stand where they are put, and in the
clips that carry it along they go back under it at the very pace the ground does. Numbers are in the sculpt's own units (nose to tail tip is one) until
the body is made its size; +z ahead, +x its left.
"""

from __future__ import annotations

import numpy as np

import small
from bake import Kind
from small import IDENT, TAU, Stance, beat, euler, held, qinv, qmul, qrot, ramp, rung, slerp, wander

LONG = 0.66  # metres from its nose to the end of its tail, as it is drawn: larger than life, as the creatures are
MIDDLE = 0.128  # how far ahead of the sculpt's middle the middle of its feet is: they are set about z = 0
PAWS = {'L': (0.045, 0.272, 0.286), 'R': (-0.045, 0.300, 0.286)}  # each wrist (x, z) as sculpted, and the z it is set at

J = {  # the joints, (x, y, z); the limbs' are the left's
    'hips': (0.0, 0.175, -0.020), 'spine': (0.0, 0.205, 0.065), 'chest': (0.0, 0.200, 0.160), 'neck': (0.0, 0.195, 0.275), 'head': (0.0, 0.200, 0.345), 'snout': (0.0, 0.185, 0.440),
    'earL': (0.052, 0.222, 0.366),
    'thighL': (0.040, 0.172, -0.035), 'shinL': (0.052, 0.112, 0.045), 'footL': (0.034, 0.038, -0.030),
    'armL': (0.040, 0.165, 0.290), 'foreL': (0.050, 0.105, 0.246), 'pawL': (0.045, 0.032, 0.286),
}
TAIL = [(0.0, 0.178, -0.118), (0.0, 0.173, -0.172), (0.0, 0.169, -0.227), (0.0, 0.166, -0.282), (0.0, 0.162, -0.337), (0.0, 0.1575, -0.392), (0.0, 0.153, -0.447), (0.0, 0.1505, -0.500)]
THICK = np.interp(np.arange(8), (0, 1, 4, 7), (0.022, 0.018, 0.011, 0.005))  # half as thick as it is at each joint of the tail
N_TAIL = 7


MUZZLE = np.array([(0.395, 0.050, 0.140, 0.247), (0.42, 0.042, 0.142, 0.236), (0.44, 0.034, 0.143, 0.226), (0.46, 0.029, 0.148, 0.216), (0.47, 0.025, 0.150, 0.210), (0.48, 0.021, 0.155, 0.205),
                   (0.49, 0.013, 0.165, 0.196)])  # its face without the whiskers, along z: half its width, and from what height to what
WHISKERS = (0.024, 0.184, 0.466)  # where they grow from
SWEPT, LESS = 40.0, (0.66, 0.52, 0.66)  # degrees back, and how much is left of their length


def _swept(p):
    """The whiskers, which are all that stands out of the face, drawn in and laid back."""
    z, wide, low, high = MUZZLE.T
    off = np.hypot(p[:, 0] / np.interp(p[:, 2], z, wide), (2 * p[:, 1] - np.interp(p[:, 2], z, low + high)) / np.interp(p[:, 2], z, high - low))
    share = ramp(1.12, 1.6, off) * ramp(0.398, 0.415, p[:, 2]) * ramp(0.500, 0.488, p[:, 2]) * (p[:, 1] < 0.26)
    for m in (1.0, -1.0):
        root = np.array(WHISKERS) * (m, 1.0, 1.0)
        laid = small.turned((p - root) * LESS, m * SWEPT) + root
        p = p + (laid - p) * (share * (p[:, 0] * m > 0))[:, None]
    return p


def placed(p):
    p = _swept(small.turned(np.asarray(p, float), -90.0))
    for m, (x, was, to) in ((1.0, PAWS['L']), (-1.0, PAWS['R'])):
        p[:, 2] += (to - was) * (p[:, 0] * m > 0) * ramp(0.115, 0.045, p[:, 1]) * ramp(0.17, 0.22, p[:, 2])
    return (p - (0.0, 0.0, MIDDLE)) * LONG


def skeleton():
    at = lambda v: tuple((np.asarray(v) - (0.0, 0.0, MIDDLE)) * LONG)  # noqa: E731
    joints = [('stand', None, (0.0, 0.0, 0.0))]
    for name, parent in (('hips', 'stand'), ('spine', 'hips'), ('chest', 'spine'), ('neck', 'chest'), ('head', 'neck'), ('snout', 'head'), ('earL', 'head'), ('thighL', 'hips'), ('shinL', 'thighL'),
                         ('footL', 'stand'), ('armL', 'chest'), ('foreL', 'armL'), ('pawL', 'stand')):
        joints.append((name, parent, at(J[name])))
    for i in range(N_TAIL):
        joints.append((f'tail{i + 1}', f'tail{i}' if i else 'hips', at(TAIL[i])))
    return small.skeleton(joints)


def _along(p, a, b):
    """How far along the line from `a` to `b` each point is (0..1), and how far off it."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0.0, 1.0)
    return t, np.linalg.norm(p - a - t[:, None] * d, axis=1)


def _limb(s, p, side, bones, reach, inner, top):
    """A limb of three joints: what lies near its two bones, given over from one to the next; its foot whole."""
    m = 1.0 if side == 'L' else -1.0
    q = p * (m, 1.0, 1.0)
    a, b, c = (np.asarray(J[n + 'L']) for n in bones)
    _, upper = _along(q, a, b)
    _, lower = _along(q, b, c)
    near = np.minimum(upper, lower)
    mine = ramp(reach[1], reach[0], near) * ramp(*inner, q[:, 0]) * ramp(*top, p[:, 1])
    s.take(bones[0] + side, mine)
    s.take(bones[1] + side, mine * ramp(-0.024, 0.024, upper - lower) * ramp(b[1] + 0.03, b[1] - 0.03, p[:, 1]))
    s.take(bones[2] + side, (q[:, 0] > 0) * ramp(0.09, 0.06, np.hypot(q[:, 0] - c[0], q[:, 2] - c[2] - 0.03)) * ramp(c[1] + 0.016, c[1] - 0.008, p[:, 1]))


def weights(p, tris, sk):
    p = p / LONG + (0.0, 0.0, MIDDLE)
    x, y, z = p.T
    s = small.Shares(sk, len(p))
    s.take('hips', np.ones(len(p)))
    for name, half in (('spine', 0.055), ('chest', 0.050), ('neck', 0.045), ('head', 0.028)):
        s.take(name, ramp(-half, half, z - J[name][2] + (0.25 * (y - J[name][1]) if name in ('neck', 'head') else 0.0)))
    s.take('snout', ramp(J['snout'][2] - 0.025, J['snout'][2] + 0.030, z))
    for i in range(N_TAIL):
        half = 0.020 if i == 0 else 0.026
        s.take(f'tail{i + 1}', ramp(TAIL[i][2] + half - 0.012 * (i == 0), TAIL[i][2] - half - 0.012 * (i == 0), z) * (ramp(0.045, 0.026, np.hypot(x, y - TAIL[0][1])) if i == 0 else 1.0))
    for side, m in (('L', 1.0), ('R', -1.0)):
        _limb(s, p, side, ('thigh', 'shin', 'foot'), (0.045, 0.088), (0.006, 0.036), (0.225, 0.150))
        _limb(s, p, side, ('arm', 'fore', 'paw'), (0.030, 0.062), (0.006, 0.030), (0.185, 0.125))
        ear = ramp(0.047, 0.038, np.hypot(y - 0.240, z - 0.372)) * ramp(0.046, 0.058, x * m)
        s.take('ear' + side, ear)
    return s.mixed(tris, 5, ramp(0.0, 0.045, y))


# ---- how it is posed ----

def posed(sk, s):
    """
    The joints' turns for a stance. `at`: its hips are carried so far; `hips`, `spine`, `chest`, `lean` (the neck, before it looks), `snout` and the ears
    (`ears` both, `earL`) are turned; `look`: where its head is turned in the world (yaw, pitch, tilt); `footL`, `pawL`..: a foot is carried so far from where
    it stands, and `roll` + its name turns it (toes down above zero); `hold`: how far (first number) its forepaws are taken off the ground to the breast,
    and how far up toward the face; `tail1`..: which way each length of the tail goes in the world (up, to its right), and `ground`: how far it lies down.
    """
    out, off = {}, {}
    head_of = lambda b: sk.head[sk.index(b)]  # noqa: E731
    off['hips'] = s['at'] * LONG
    q, at = {}, {}
    q['hips'], at['hips'] = euler(*s['hips']), head_of('hips') + off['hips']
    out['hips'] = q['hips']
    for bone, above in (('spine', 'hips'), ('chest', 'spine')):
        out[bone] = euler(*s[bone])
        q[bone], at[bone] = qmul(q[above], out[bone]), at[above] + qrot(q[above], head_of(bone) - head_of(above))
    lean = euler(*s['lean'])
    yaw, pitch, tilt = s['look']
    look = qmul(qinv(qmul(q['chest'], lean)), euler(pitch, yaw, tilt))
    out['neck'], out['head'], out['snout'] = qmul(lean, slerp(IDENT, look, 0.45)), slerp(IDENT, look, 0.55), euler(*s['snout'])
    for bone, above in (('neck', 'chest'), ('head', 'neck')):
        q[bone], at[bone] = qmul(q[above], out[bone]), at[above] + qrot(q[above], head_of(bone) - head_of(above))
    for side, m in (('L', 1.0), ('R', -1.0)):
        pitch, yaw, roll = s['ears'] + s['ear' + side]
        out['ear' + side] = (pitch, m * yaw, m * roll)
        _paw(sk, s, side, m, q, at, out, off)
        _foot(sk, s, side, m, q, at, out, off)
    _tail(sk, s, q, at, out)
    out['at'] = off
    return out


def _bent(sk, bones, by, at, above, target, turn, bends, out, off):
    """A limb bent to its foot's place. `bends`: which way its middle joint goes, out from the middle and ahead (a knee) or behind (an elbow) of the limb."""
    root = at[above] + qrot(by, sk.head[sk.index(bones[0])] - sk.head[sk.index(above)])
    way = (target - root) / np.linalg.norm(target - root)
    aside, ahead = bends
    pole = np.array([aside, ahead * way[2], -ahead * way[1]])
    out[bones[0]], out[bones[1]], _, tip = small.reached(sk, bones, by, root, target, pole)
    off[bones[2]] = tip - sk.head[sk.index(bones[2])]
    out[bones[2]] = turn


def _foot(sk, s, side, m, q, at, out, off):
    bones = ('thigh' + side, 'shin' + side, 'foot' + side)
    target = sk.head[sk.index(bones[2])] + s[bones[2]] * LONG
    _bent(sk, bones, q['hips'], at, 'hips', target, euler(*s['roll' + bones[2]]), (0.15 * m, 1.0), out, off)


BREAST, FACE = np.array([0.020, 0.112, 0.345]), np.array([0.024, 0.150, 0.425])  # where the forepaws are held, before the chest, and where they wash, at the jaw


def _paw(sk, s, side, m, q, at, out, off):
    bones = ('arm' + side, 'fore' + side, 'paw' + side)
    up, face, _ = s['hold'] + s['hold' + side]
    target = sk.head[sk.index(bones[2])] + s[bones[2]] * LONG
    turn = euler(*s['roll' + bones[2]])
    if up > 0:
        own = [at[b] + qrot(q[b], (v * (m, 1.0, 1.0) - (0.0, 0.0, MIDDLE)) * LONG - sk.head[sk.index(b)]) for b, v in (('chest', BREAST), ('head', FACE))]
        target = target * (1 - up) + (own[0] * (1 - face) + own[1] * face) * up + np.array([0.0, 0.0, 0.05 * LONG * 4 * up * (1 - up)])  # (out in front of it, on the way)
        turn = slerp(turn, qmul(q['chest'], euler(78.0 - 30.0 * face, 0.0, -m * 26.0)), up)
    _bent(sk, bones, q['chest'], at, 'chest', target, turn, (0.25 * m, -1.0), out, off)


def _tail(sk, s, q, at, out):
    """Each length of the tail turned to go its way in the world; as far as it lies down, it comes down to the ground and then along it."""
    lies = float(s['ground'][0])
    by = q['hips']
    here = at['hips'] + qrot(by, sk.head[sk.index('tail1')] - sk.head[sk.index('hips')])
    for i in range(N_TAIL):
        way = (np.asarray(TAIL[i + 1]) - TAIL[i]) * LONG
        long = np.linalg.norm(way)
        up, aside, twist = s[f'tail{i + 1}']
        over = here[1] - THICK[i + 1] * LONG
        down = -np.degrees(np.arcsin(np.clip(0.62 * over / long, -0.35, (0.66, 0.76, 0.70, 0.60, 0.5, 0.5, 0.5)[i])))
        up = up * (1 - lies) + (down + 0.15 * up) * lies
        rest = np.degrees(np.arcsin(way[1] / long))
        turn = euler(up - rest, aside, twist)
        out[f'tail{i + 1}'] = qmul(qinv(by), turn)
        here = here + qrot(turn, way)
        by = turn


# ---- at rest ----

SIT = 600
LOOKS = [(34, (-14, 16, 0)), (84, (6, -17, 4)), (128, (38, -14, 9)), (170, (-42, -10, -8)), (214, (-10, 12, 0)), (262, (12, 18, 5)), (330, (22, -26, 0)), (372, (-24, -30, -5)), (452, (4, -12, 0)),
         (500, (-16, 14, 0)), (560, (8, 8, 0))]
SNIFFS = [(6, 40), (52, 76), (96, 112), (218, 256), (268, 292), (326, 368), (376, 396), (506, 556), (572, 592)]  # when its nose is at work


def sit(f):
    f = f % SIT
    u = f / SIT
    s = Stance()
    s.add('look', small.looks(f, SIT, LOOKS, 9)).add('ground', (1.0, 0.0, 0.0))
    s.add('at', (0.0, -0.016, -0.004)).add('hips', (-9.0, 0.0, 0.0)).add('spine', (13.0, 0.0, 0.0)).add('chest', (3.0, 0.0, 0.0))
    turn = small.looks(f - 4, SIT, LOOKS, 26)[0]  # (the shoulders come after the head)
    s.add('chest', (0.0, 0.13 * turn, 0.0)).add('spine', (0.0, 0.05 * turn, 0.0))
    breath = np.sin(TAU * 19 * u) * (1 + 0.3 * wander(u, 0.4))
    s.add('at', (0.0, 0.0022, 0.0), breath).add('spine', (0.9, 0.0, 0.0), breath).add('chest', (-0.7, 0.0, 0.0), np.sin(TAU * 19 * u - 0.9)).add('look', (0.0, 0.5, 0.0), breath)
    lean = small.looks(f, SIT, [(64, (0.010, 0, 0)), (196, (-0.012, 0, 0)), (306, (0, 0, 0)), (520, (0.008, 0, 0)), (586, (0, 0, 0))], 20)[0]
    s.add('at', (lean, -0.25 * abs(lean), 0.0)).add('hips', (0.0, 0.0, -190.0 * lean)).add('chest', (0.0, 0.0, 60.0 * lean))
    for a, b in SNIFFS:
        _sniffs(s, f, a, b)
    _listens(s, f)
    _shuffles(s, f)
    _haunches(s, f)
    _lying(s, f, u)
    return s


def _sniffs(s, f, a, b):
    """The nose going up and down eight times a second, the whole face a little with it, and the head let down toward what is smelt."""
    w = held(f, a, b, 6, 6)
    if w > 0:
        t = np.sin(TAU * f / 7.5)
        s.add('snout', (7.0 * t, 1.5 * np.sin(TAU * f / 17.0), 0.0), w).add('look', (3.0 * np.sin(TAU * (f - a) / 38.0), 1.8 * t, 0.0), w).add('lean', (1.2 * t, 0.0, 0.0), w)


def _listens(s, f):
    """Its head up and still, and the ears going to what it hears, one before the other."""
    up = held(f, 80, 206, 10, 14)
    s.add('chest', (-5.0, 0.0, 0.0), up).add('lean', (-12.0, 0.0, 0.0), up).add('at', (0.0, 0.004, 0.006), up)
    s.add('ears', (-10.0, -9.0, 6.0), up)
    for at, side, far in ((104, 'L', 1.0), (112, 'R', 0.7), (134, 'L', 0.9), (176, 'R', 1.0), (183, 'L', 0.6), (404, 'R', 0.8), (538, 'L', 0.8)):
        s.add('ear' + side, (6.0, 24.0, -10.0), far * beat(f, at, 20)).add('ear' + side, (0.0, 12.0, 0.0), far * rung(f, at + 8, 6, 6))


def _shuffles(s, f):
    """A forepaw picked up and set down again, twice, and the hind end settled."""
    for at, side in ((60, 'R'), (72, 'L'), (516, 'L')):
        up = small.swing((f - at) / 11.0)
        s.add('paw' + side, (0.0, 0.026, 0.010), up).add('rollpaw' + side, (28.0, 0.0, 0.0), up).add('chest', (0.0, 0.0, 3.0 if side == 'L' else -3.0), small.swing((f - at + 3) / 17.0))
    settles = small.swing((f - 548) / 26.0)
    s.add('at', (0.006 * np.sin(TAU * f / 9.0), -0.006, 0.0), settles).add('hips', (0.0, 6.0 * np.sin(TAU * (f - 548) / 13.0), 0.0), settles)


def _haunches(s, f):
    """Up on its haunches, the forepaws at its breast, to try the air one way and the other; it washes its face; and it comes down on its paws."""
    gather = small.swing((f - 290) / 26.0)
    s.add('at', (0.0, -0.012, -0.006), gather).add('spine', (6.0, 0.0, 0.0), gather).add('look', (0.0, -8.0, 0.0), gather)
    hips, back, fore = held(f, 300, 462, 24, 20), held(f, 303, 464, 26, 20), held(f, 306, 466, 24, 18)
    sway = np.sin(TAU * (f - 320) / 62.0)
    s.add('at', (0.003 * sway, -0.034, -0.020), hips).add('hips', (-30.0, 1.5 * sway, 1.2 * sway), hips).add('spine', (-29.0, 1.0 * sway, 0.0), back).add('chest', (-14.0, 0.0, -1.5 * sway), fore)
    s.add('at', (0.0, 0.008, 0.0), rung(f, 324, 22, 12))
    s.add('lean', (24.0, 0.0, 0.0), fore)
    s.add('holdL', (1.0, 0.0, 0.0), held(f, 303, 462, 15, 15)).add('holdR', (1.0, 0.0, 0.0), held(f, 307, 459, 15, 15))
    s.add('ears', (-6.0, -8.0, 4.0), fore)
    washing = held(f, 400, 444, 8, 8)
    rubs = np.sin(TAU * (f - 400) / 11.0)
    s.to('look', (5.0 * np.sin(TAU * (f - 400) / 22.0), 26.0 + 7.0 * rubs, 6.0 * np.sin(TAU * (f - 400) / 22.0)), washing).add('hold', (0.0, 0.72 + 0.28 * rubs, 0.0), washing)
    s.add('lean', (8.0, 0.0, 0.0), washing).add('chest', (4.0, 0.0, 0.0), washing).add('ears', (14.0, 0.0, 0.0), washing)


def _lying(s, f, u):
    """The tail along the ground in a curve that is never quite the same, moved over now and then from its root to its end."""
    for i in range(N_TAIL):
        late = f - 5.0 * i
        side = small.looks(late, SIT, [(150, (-1.0, 0, 0)), (318, (0.35, 0, 0)), (470, (1.0, 0, 0))], 34)[0]
        curl = np.interp(i, (0, 2, 4, 6), (8.0, 22.0, 40.0, 62.0))
        s.add(f'tail{i + 1}', (0.0, side * curl + 5.0 * wander(u - 0.012 * i, 0.7) * (0.3 + 0.2 * i), 0.0))
        s.add(f'tail{i + 1}', (0.0, 16.0 * (i / 6.0) ** 2, 0.0), rung(late, 236, 24, 16) + rung(late, 480, 26, 16))


# ---- going along ----

TOES = {'foot': (0.075, 0.094, 0.032), 'paw': (0.055, 0.080, 0.030)}  # from the joint to the ball of the foot, which it goes up on; to its claws; to its sole


def _step(s, bone, p, duty, middle, half, lift, heel, trails=0.0, flung=0.0):
    """
    A foot at `p` (0..1) of its stride. On the ground it goes back as fast as the ground does, `half` ahead of `middle` to as far behind, and goes up on
    its toes; off it, it hangs behind for a while (`trails`; `flung`: so much further) and is brought forward, its claws clear of the ground.
    """
    p = p % 1.0
    ball, claws, sole = TOES[bone[:-1]]
    if p < duty:
        t = p / duty
        roll = heel * float(ramp(0.45, 1.0, t))
        a = np.radians(roll)
        s.add(bone, (0.0, ball * np.sin(a), middle + half * (1 - 2 * t) + ball * (1 - np.cos(a))))
    else:
        t = (p - duty) / (1 - duty)
        a, hangs = np.radians(heel), float(ramp(0.5, 0.0, t))
        roll = heel * float(ramp(0.7, 0.1, t)) * (1 + 0.4 * small.swing(t * 1.6)) - 14.0 * float(ramp(0.5, 0.8, t) * ramp(1.0, 0.85, t))
        way = float(ramp(trails, 1.0, t))
        b = np.radians(max(0.0, roll))
        clear = claws * np.sin(b) - sole * (1 - np.cos(b)) + 0.004 * np.sin(np.pi * t)
        height = max(clear, ball * np.sin(a) * hangs + lift * np.sin(np.pi * t))
        s.add(bone, (0.0, height, middle + half * (2 * way - 1) + ball * (1 - np.cos(a)) * hangs - flung * small.swing(t * 1.7)))
    s.add('roll' + bone, (roll, 0.0, 0.0))


RUN, BOUNDS, RUNS = 16, 4, 3.5  # frames to a bound, bounds to the loop, metres a second
WALK, STEPS, WALKS = 18, 5, 0.9


def run(f):
    """A bound: both hind feet thrown past the forepaws and the back bent like a bow, then the whole of it flung out straight."""
    n = RUN * BOUNDS
    u = f / n
    p = f / RUN
    own = 1 + 0.14 * wander(u, 0.3, ((1, 1.0), (2, 0.7)))
    s = Stance()
    pace = RUNS / LONG / 60 * RUN  # (in its own lengths, a bound)
    bow = lambda late: np.cos(TAU * (p - 0.90 - late))  # noqa: E731
    rears = lambda late: np.sin(TAU * (p - 0.35 - late))  # noqa: E731
    rise = np.cos(2 * TAU * (p - 0.335))
    s.add('at', (0.004 * wander(u, 1.2), -0.026 + 0.017 * rise * own, 0.034 * bow(0.0)))
    s.add('hips', (4.0 * rears(0.0) - 21.0 * bow(0.0) * own, 2.5 * wander(u, 0.8), 2.0 * np.sin(TAU * p)))
    s.add('spine', (3.0 + 23.0 * bow(0.03) * own, 0.0, 0.0)).add('chest', (3.0 + 13.0 * bow(0.07) * own + 3.0 * rears(0.05), -2.0 * wander(u, 0.8), -2.0 * np.sin(TAU * p)))
    first = np.radians(s['hips'][0])
    then = first + np.radians(s['spine'][0])
    falls = 0.025 - (0.030 * np.cos(first) - 0.085 * np.sin(first)) + (0.005 * np.cos(then) + 0.095 * np.sin(then))
    s.add('at', (0.0, 0.55 * falls, 0.0))  # (it bends about its middle, not about its hips)
    s.add('lean', (4.0, 0.0, 0.0)).add('look', (3.0 * wander(u, 2.2), 3.0 + 5.0 * rears(0.12) + 3.0 * bow(0.1), 2.0 * wander(u, 1.4)))
    s.add('ears', (26.0 + 5.0 * bow(0.2), -10.0, -6.0)).add('snout', (2.0 * np.sin(TAU * f / 8.0), 0.0, 0.0))
    for side, late, out in (('L', 0.0, 0.010), ('R', 0.045, -0.010)):
        _step(s, 'foot' + side, p - late, 0.19, 0.045, 0.095 * pace, 0.030 * own, 44.0, 0.16, 0.055)
        s.add('foot' + side, (out, 0.0, 0.0))
    for side, late in (('L', 0.0), ('R', 0.075)):
        _step(s, 'paw' + side, p - 0.47 - late, 0.16, 0.010, 0.080 * pace, 0.040 * own, 44.0, 0.05)
    for i in range(N_TAIL):
        late = 0.095 * i
        s.add(f'tail{i + 1}', (-7.0 + 2.6 * i + (9.0 + 2.6 * i) * np.sin(TAU * (p - 0.22 - late)) * own, (3.0 + 2.2 * i) * np.sin(TAU * (p / 2 - 0.4 - late * 0.6)) + 6.0 * wander(u - 0.02 * i, 2.4), 0.0))
    return s


def walk(f):
    """A quick trot, a forepaw and the hind foot across from it together, the nose down at the ground and casting from side to side."""
    n = WALK * STEPS
    u = f / n
    p = f / WALK
    own = 1 + 0.12 * wander(u, 0.6, ((1, 1.0), (2, 0.7)))
    s = Stance().add('ground', (1.0, 0.0, 0.0))
    pace = WALKS / LONG / 60 * WALK
    swing = lambda late: np.sin(TAU * (p - late))  # noqa: E731
    twice = lambda late: np.cos(2 * TAU * (p - 0.12 - late))  # noqa: E731
    s.add('at', (0.006 * swing(0.12), -0.022 + 0.006 * twice(0.0) * own, 0.0)).add('hips', (-3.0 + 1.6 * twice(0.05), 7.0 * swing(0.02), 3.5 * swing(0.10)))
    s.add('spine', (6.0 + 1.2 * twice(0.1), -6.0 * swing(0.06), -1.5 * swing(0.1))).add('chest', (4.0 - 1.6 * twice(0.12), -6.0 * swing(0.12), -4.0 * swing(0.14)))
    cast = wander(u, 1.1, ((1, 1.0), (2, 0.7)))
    s.add('lean', (15.0, 3.0 * cast, 0.0)).add('look', (13.0 * cast + 2.0 * swing(0.25), 19.0 + 2.2 * twice(0.22) + 4.0 * wander(u, 0.2), 3.0 * cast))
    s.add('snout', (5.0 * np.sin(TAU * f / 7.5), 0.0, 0.0)).add('ears', (2.0 * twice(0.3), 4.0 * wander(u, 2.0), 0.0))
    for side, late in (('L', 0.0), ('R', 0.5)):
        _step(s, 'foot' + side, p - late, 0.52, 0.012, 0.26 * pace, 0.022 * own, 34.0)
        _step(s, 'paw' + side, p - late - 0.47, 0.52, 0.010, 0.26 * pace, 0.028 * own, 34.0)
    for i in range(N_TAIL):
        s.add(f'tail{i + 1}', (0.0, (4.0 + 2.6 * i) * swing(0.18 + 0.11 * i) + (3.0 + 2.5 * i) * wander(u - 0.03 * i, 1.6), 0.0))
    return s


def clips(sk):
    out = [small.solved(sk, 'sit', SIT, lambda f: posed(sk, sit(f)), loop=True)]
    for name, frames, pose, pace in (('run', RUN * BOUNDS, run, RUNS), ('walk', WALK * STEPS, walk, WALKS)):
        out.append(small.solved(sk, name, frames, lambda f, pose=pose: posed(sk, pose(f)), loop=True, stride=round(pace * frames / 60, 4)))
    return out


ASIDE, OVER, AHEAD, BEHIND = (-1.4, 0.10), (-0.7, 0.75), (-0.45, 0.12), (2.5, 0.35)
SHEET = [('sit', 0, ASIDE), ('sit', 0, AHEAD), ('sit', 0, BEHIND), ('sit', 0, OVER), ('sit', 140, AHEAD), ('sit', 190, OVER), ('sit', 310, ASIDE), ('sit', 350, ASIDE), ('sit', 350, AHEAD), ('sit', 422, ASIDE),
         *[('run', f, ASIDE) for f in (0, 3, 6, 9, 12)], ('run', 6, AHEAD), ('run', 0, AHEAD), ('run', 6, OVER), ('run', 0, OVER), ('run', 10, BEHIND),
         *[('walk', f, ASIDE) for f in (0, 4, 9, 13)], ('walk', 4, AHEAD), ('walk', 4, OVER)]
CHAINS = [{'bones': ['tail5', 'tail6', 'tail7'], 'stiff': 110.0, 'damp': 11.0, 'weight': 0.02, 'sway': [1.0, 0.7]}]


EYE = (0.0215, 0.1406, 0.2008)  # its left one, on the sculpt: what throws the lantern back (data/lifeModels.ts shine)


def kind(_name):
    return Kind(size=1.0, placed=placed, skeleton=skeleton, weights=weights, clips=clips, sheet=SHEET, limits=(6400, 2300, 750), chains=CHAINS,
                anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
