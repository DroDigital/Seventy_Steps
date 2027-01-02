"""
The bull-frog of Dunwich (docs/FAUNA_REALMS.md): "the fireflies come out in abnormal profusion to dance to the raucous, creepily insistent rhythms of stridently
piping bull-frogs" ("The Dunwich Horror"). An old male, and a great one, 24 centimetres from snout to vent (the largest there are have 20): broad and flat in the head, as
wide as he is deep; the back going up from the vent to a hump over the hips and then level to the eyes, which stand up out of the skull; an ear-drum larger than the eye;
knees at his flanks, the shank laid back along the thigh and the long webbed foot beside it, the hands turned in. His throat is yellow. He is made with it full, a
pouch as broad as the head; it is laid flat under the jaw by three bones, and all he does but pipe is done with it so.
The measures (of his length from snout to vent): head 0.36 long and 0.40 broad, thigh 0.45, shank 0.45, heel to toe-root 0.25, the longest toe 0.38, fore limb 0.40.
"""

from __future__ import annotations

import numpy as np

import mesh_ops as mo
import small
from bake import Kind
from coded import Body, Clay, Plate, fbm, mix, noise, ramp
from fourfoot import TAU, Frame, Stance
from small import beat, held, wander

EYE = (0.0300, 0.1085, 0.0780)
EYE_R = 0.0112
J = {
    'hips': (0.0, 0.054, -0.060), 'spine': (0.0, 0.066, -0.012), 'chest': (0.0, 0.066, 0.030), 'neck': (0.0, 0.080, 0.046), 'head': (0.0, 0.084, 0.052), 'jaw': (0.0, 0.074, 0.048),
    'thighL': (0.028, 0.044, -0.070), 'shinL': (0.123, 0.048, -0.030), 'hockL': (0.096, 0.018, -0.126), 'footL': (0.128, 0.008, -0.078),
    'armL': (0.036, 0.055, 0.034), 'foreL': (0.063, 0.034, 0.018), 'wristL': (0.049, 0.011, 0.048), 'pawL': (0.043, 0.006, 0.055),
}
# He is modelled with his legs out from his sides, so that no skin of them has run into his own; and sits with them folded: the foot so far in and forward, and turned so far in.
FOLDED, TURNED, AIM = (-0.0480, 0.0, 0.0560), -16.0, 0.588
MORE = [('sac', 'jaw', (0.0, 0.060, 0.072)), ('sacL', 'jaw', (0.020, 0.060, 0.070)), ('eyeL', 'head', (0.028, 0.096, 0.076)), ('flankL', 'spine', (0.044, 0.046, -0.014))]
FLAT = {'sac@': (0.0, 0.0470, -0.0080), 'sac L@': (-0.0330, 0.0330, -0.0060)}  # how the pouch's bones are carried for it to lie under the jaw


def frame():
    return Frame(J, poles={'foot': (0.35, 0.16, 0.92), 'paw': (0.70, -0.05, -0.74)}, more=MORE)


TOES = [(-0.62, 0.040), (-0.34, 0.056), (-0.08, 0.074), (0.16, 0.092), (0.42, 0.068)]  # of the hind foot, from within: how far each is turned out, and its length
FINGERS = [(-1.15, 0.026), (-0.62, 0.030), (-0.10, 0.033), (0.48, 0.026)]


def _toe(root, turn, long, aim):
    a = aim + turn
    return root + np.array([np.sin(a), 0.0, np.cos(a)]) * long


def clay():
    v = lambda *p: np.array(p, float)  # noqa: E731
    c = Clay()
    # the trunk: broad, soft, sagging a little to the ground; the hump over the hips, and the two ridges that go down from it to the vent
    c.cone('spine', (0, 0.060, -0.050), (0, 0.063, 0.026), 0.0340, 0.0350, k=0.02, squash=(1.34, 0.92), across=(1, 0, 0))
    c.ball('hips', (0, 0.046, -0.070), (0.0340, 0.0310, 0.0330), k=0.018)
    c.ball('hips', (0, 0.077, -0.040), (0.0270, 0.0170, 0.0240), k=0.016)
    c.ball('spine', (0, 0.038, -0.014), (0.0530, 0.0330, 0.0560), k=0.016)
    c.ball('chest', (0, 0.049, 0.034), (0.0430, 0.0330, 0.0330), k=0.018)
    # the head: a broad flat wedge, the mouth going back past the eye
    c.ball('head', (0, 0.0870, 0.0600), (0.0440, 0.0165, 0.0360), k=0.014)
    c.cone('head', (0, 0.0880, 0.0720), (0, 0.0845, 0.1030), 0.0195, 0.0125, k=0.014, squash=(1.60, 0.80), across=(1, 0, 0))
    c.ball('jaw', (0, 0.0730, 0.0640), (0.0450, 0.0125, 0.0390), k=0.010)
    c.cone('jaw', (0, 0.0735, 0.0720), (0, 0.0745, 0.1020), 0.0165, 0.0120, k=0.010, squash=(1.70, 0.62), across=(1, 0, 0))
    # the pouch, full
    c.ball('sac', (0, 0.0490, 0.0780), (0.0400, 0.0370, 0.0390), k=0.010)
    half = Clay()
    half.ball('sacL', (0.0260, 0.0540, 0.0720), (0.0330, 0.0300, 0.0350), k=0.012)
    half.ball('flankL', (0.0400, 0.0460, -0.0140), (0.0230, 0.0270, 0.0440), k=0.016)
    half.cone('hips', (0.0125, 0.0860, -0.0360), (0.0085, 0.0470, -0.0980), 0.0085, 0.0065, k=0.010)
    half.cone('head', (0.0270, 0.0960, 0.0540), (0.0200, 0.0930, 0.0960), 0.0080, 0.0045, k=0.010)  # the ridge from the eye to the nostril
    half.ball('eyeL', (0.0265, 0.1015, 0.0745), (0.0135, 0.0125, 0.0155), k=0.005)
    half.ball('eyeL', EYE, (0.0098, 0.0100, 0.0108), k=0.0015)
    half.ball('head', (0.0415, 0.0880, 0.0530), (0.0045, 0.0118, 0.0120), k=0.003)  # the ear-drum
    half.cone('chest', (0.0400, 0.0990, 0.0490), (0.0480, 0.0730, 0.0340), 0.0042, 0.0050, k=0.006)  # the fold that goes round behind it to the shoulder
    half.ball('head', (0.0085, 0.0925, 0.1085), (0.0032, 0.0026, 0.0032), k=0.003)  # a nostril's rim
    # the hind limb, folded: a thick thigh, a calf as long, the heel, and the foot laid along
    hip, knee, heel, toe = (v(*J[n]) for n in ('thighL', 'shinL', 'hockL', 'footL'))
    half.cone('thighL', hip + v(0.004, 0.000, 0.006), knee + v(-0.008, -0.002, -0.006), 0.0235, 0.0130, k=0.012, squash=(0.90, 1.0), across=v(1, 0, 0))
    half.cone('shinL', knee, heel, 0.0118, 0.0068, k=0.007)
    half.ball('shinL', knee + (heel - knee) * 0.34 + v(0.004, 0.0, 0.0), (0.0118, 0.0128, 0.0250), rot=_along(heel - knee), k=0.010)  # the calf
    half.cone('hockL', heel, toe, 0.0072, 0.0074, k=0.006, squash=(1.25, 0.85), across=v(1, 0, 0))
    for turn, long in TOES:
        end = _toe(toe, turn, long, AIM)
        mid = toe + (end - toe) * 0.5 + v(0, 0.0015, 0)
        half.cone('footL', toe + v(0, -0.0015, 0), mid, 0.0052, 0.0036, k=0.003)
        half.cone('footL', mid, end - v(0, 0.0042, 0), 0.0036, 0.0026, k=0.002)
    # the fore limb: short and thick, the elbow out, the hand turned in
    sh, el, wr, pw = (v(*J[n]) for n in ('armL', 'foreL', 'wristL', 'pawL'))
    half.cone('armL', sh, el, 0.0145, 0.0108, k=0.012)
    half.cone('foreL', el, wr, 0.0120, 0.0078, k=0.008)
    half.cone('wristL', wr, pw, 0.0080, 0.0070, k=0.004)
    for k, (turn, long) in enumerate(FINGERS):
        end = _toe(pw, turn, long, -0.20)
        half.cone('pawL', pw + v(0, -0.001, 0), end - v(0, 0.0032, 0), 0.0050 if k == 0 else 0.0042, 0.0028, k=0.003)
    return c.extend(half).extend(half.mirrored())


def _along(way):
    """An ellipsoid's axes with its third along `way`."""
    z = np.asarray(way, float) / np.linalg.norm(way)
    x = np.cross((0.0, 1.0, 0.0), z)
    x /= np.linalg.norm(x)
    return np.stack([x, np.cross(z, x), z], 1)


def web():
    """The skin between the toes of a hind foot, drawn in between each two: a plate on the ground."""
    toe = np.array(J['footL'])
    lines = []
    for k, (turn, long) in enumerate(TOES):
        lines.append((turn, long * 0.86))
        if k + 1 < len(TOES):
            lines.append((0.5 * (turn + TOES[k + 1][0]), 0.66 * min(long, TOES[k + 1][1]) + 0.1 * max(long, TOES[k + 1][1])))
    u = np.linspace(0.10, 1.0, 6)
    grid = np.array([[_toe(toe, turn, long * t, AIM) - (0, 0.0045 * t + 0.0005, 0) for turn, long in lines] for t in u])
    return Plate(grid, 0.0022, {'footL': np.ones(len(u))}, 'web')


OLIVE, GREEN, MUD, DARK = (0.285, 0.290, 0.165), (0.355, 0.410, 0.200), (0.310, 0.265, 0.165), (0.090, 0.090, 0.058)
BELLY, GOLD = (0.700, 0.680, 0.540), (0.830, 0.735, 0.390)


def paint(s):
    """Olive and mud above with dark blots, green about the lips, the legs barred, a white belly marbled with grey, and the throat yellow."""
    x, y, z = s.p.T
    ax = np.abs(x)
    up = s.n[:, 1]
    broad = fbm(s.p / 0.045, 3)
    wart = noise(s.p / 0.0042, 9)
    fine = noise(s.p / 0.0017, 15)
    rgb = mix(OLIVE, MUD, ramp(0.42, 0.66, broad))
    rgb = mix(rgb, GREEN, np.clip(0.85 * ramp(0.040, 0.095, z + 0.03 * (broad - 0.5)) * ramp(0.03, 0.06, y) + 0.30 * ramp(0.55, 0.35, broad), 0, 1))
    blots = ramp(0.60, 0.70, fbm(s.p * (1, 0.6, 1) / 0.021, 41, 3))
    rgb = mix(rgb, DARK, 0.80 * blots * ramp(-0.25, 0.25, up) * (1 - 0.7 * ramp(0.045, 0.080, z)))
    # the bars across thigh, shank and fore limb
    for bones, root, end, wide in (('thigh', J['thighL'], J['shinL'], 0.024), ('shin', J['shinL'], J['hockL'], 0.022), ('fore', J['foreL'], J['wristL'], 0.016)):
        a, b = np.array(root), np.array(end)
        m = np.stack([ax, y, z], 1)
        along = (m - a) @ (b - a) / np.linalg.norm(b - a) + 0.006 * (fbm(s.p / 0.014, 51) - 0.5)
        bar = ramp(0.25, 0.75, 0.5 + 0.5 * np.cos(TAU * along / wide))
        rgb = mix(rgb, DARK, 0.72 * bar * s.on(bones) * ramp(-0.5, 0.1, up))
    # below: white, marbled; the throat yellow, the more so the more it is stretched
    low = ramp(0.05, -0.50, up + 0.22 * (fbm(s.p / 0.012, 23) - 0.5)) * s.on('hips', 'spine', 'chest', 'flank', 'thigh', 'arm', 'jaw', 'sac')
    marbled = mix(np.array(BELLY), (0.42, 0.42, 0.33), 0.75 * ramp(0.55, 0.72, fbm(s.p / 0.013, 29)))
    rgb = mix(rgb, marbled, low)
    pouch = s.on('sac')
    throat = np.clip(pouch * ramp(0.088, 0.070, y) + 0.9 * s.on('jaw', 'chest') * ramp(0.0, -0.4, up) * ramp(0.035, 0.055, z), 0, 1)
    gold = mix(np.array(GOLD), (0.70, 0.66, 0.36), ramp(0.45, 0.7, fbm(s.p / 0.017, 61)))
    gold = mix(gold, (0.45, 0.43, 0.20), 0.45 * ramp(0.60, 0.72, fbm(s.p / 0.0075, 67)))
    rgb = mix(rgb, gold, throat)
    # the mouth's line, the lips pale under it; the drum of the ear
    lip = s.on('head', 'jaw', 'sac', 'chest') * ramp(0.040, 0.047, z) * ramp(0.3, 0.1, np.abs(up) - 0.55)
    line = 0.0785 - 0.0035 * ramp(0.085, 0.045, z) + 0.0010 * np.sin(z * 260)
    rgb = mix(rgb, (0.60, 0.63, 0.36), 0.60 * lip * ramp(0.0085, 0.0030, np.abs(y - line + 0.0040)))
    rgb = mix(rgb, (0.050, 0.045, 0.032), 0.92 * lip * ramp(0.0019, 0.0009, np.abs(y - line)))
    drum = np.linalg.norm((np.stack([ax, y, z], 1) - (0.0445, 0.0880, 0.0530)) * (0.35, 1, 1), axis=1)
    rgb = mix(rgb, (0.34, 0.26, 0.13), ramp(0.0130, 0.0115, drum))
    rgb = mix(rgb, (0.10, 0.08, 0.05), 0.8 * ramp(0.0022, 0.0008, np.abs(drum - 0.0118)))
    rgb = mix(rgb, (0.46, 0.38, 0.19), ramp(0.0040, 0.0020, drum))
    # wet skin: every wart with a light of its own, and a dark about it
    rgb = np.asarray(rgb) * (0.80 + 0.34 * ramp(0.30, 0.75, wart) + 0.10 * (fine - 0.5))[:, None] * (0.66 + 0.34 * s.ao)[:, None]
    wet = ramp(0.45, 0.95, up) * ramp(0.68, 0.84, wart) * (1 - throat)
    rgb = mix(rgb, (0.60, 0.64, 0.58), 0.34 * wet)
    rgb = mix(rgb, mix(np.array((0.20, 0.19, 0.10)), (0.30, 0.25, 0.13), broad), 0.85 * s.plate('web'))
    for m in (1.0, -1.0):  # an eye of dull gold, black about a pupil that lies level, with the sky in it
        d = (s.p - np.array((m * EYE[0], EYE[1], EYE[2]))) * (m, 1.0, 1.0)
        off = np.linalg.norm(d, axis=1)
        out = ramp(0.0010, 0.0042, d[:, 0])
        rgb = mix(rgb, (0.080, 0.080, 0.045), ramp(1.5 * EYE_R, 1.15 * EYE_R, off))
        ball = ramp(1.10 * EYE_R, 0.98 * EYE_R, off) * out
        rgb = mix(rgb, mix(np.array((0.47, 0.37, 0.165)), (0.20, 0.15, 0.07), ramp(0.45, 0.75, noise(s.p / 0.0011, 71))), ball)
        pupil = np.hypot(d[:, 1] / 0.0046, (d[:, 2] - 0.0006) / 0.0074)
        rgb = mix(rgb, (0.018, 0.016, 0.018), ball * ramp(1.05, 0.85, pupil))
        rgb = mix(rgb, (0.70, 0.72, 0.74), 0.9 * ramp(0.0030, 0.0015, np.linalg.norm(d - (0.0070, 0.0062, 0.0034), axis=1)))
    return rgb


class Frog(Body):
    """A body whose pouch is laid flat by three bones: each point of it is carried by as much of them as it stands out from the rest of him."""

    def weights(self, p, t, sk):
        w = super().weights(p, t, sk)
        self._held(p)
        sac = [i for i, n in enumerate(self.names) if n.startswith('sac')]
        rest = [i for i, n in enumerate(self.names) if not n.startswith('sac')]
        out = np.maximum(0.0, self._near[:, rest].min(1))
        near = np.exp(-np.maximum(0.0, self._near[:, sac].min(1)) / 0.006)
        share = np.clip(out / 0.0460, 0.0, 1.0) * near
        side = np.clip(np.abs(mo.normals(p, t)[:, 0]), 0, 1) ** 1.3
        at = [sk.index(n) for n in ('sac', 'sacL', 'sacR')]
        own = w[:, at].sum(1)
        w[:, at] = 0.0
        w[:, sk.index('jaw')] += own * 0.5
        w[:, sk.index('chest')] += own * 0.5
        w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        w *= (1 - share)[:, None]
        w[:, at[0]] += share * (1 - side)
        w[:, at[1]] += share * side * (p[:, 0] > 0)
        w[:, at[2]] += share * side * (p[:, 0] <= 0)
        return w


def made():
    return Frog(clay(), paint, plates=[web(), web().mirrored()], step=0.0021, base=17000, page=1024, soft=0.005, rounds=2, smooth=3,
                charts={'neck': 'trunk', 'chest': 'trunk', 'spine': 'trunk', 'hips': 'trunk', 'flankL': 'trunk', 'flankR': 'trunk', 'eyeL': 'head', 'eyeR': 'head', 'jaw': 'head', 'sacL': 'sac', 'sacR': 'sac', 'wrist?': 'fore?', 'paw?': 'fore?', 'foot?': 'hock?'},
                boost={'head': 1.6, 'eye': 1.8, 'jaw': 1.4})


# ---- what he does ----

def folded(s, share=1.0):
    """His hind legs as he sits: knees at his flanks, the shanks laid back along the thighs, the feet beside them."""
    for side, m in (('L', 1), ('R', -1)):
        s.add('foot' + side, np.multiply(FOLDED, (m, 1, 1)), share).add('rollfoot' + side, (0, TURNED, 0), share)
    return s


def throat(s, full):
    """How full his pouch is: 0 flat, 1 as full as it goes."""
    s.add('sac@', FLAT['sac@'], 1 - full)
    for side in 'LR':
        s.add(f'sac{side}@', FLAT['sac L@'], 1 - full)
    return s


def blink(s, f, when, far=1.0):
    """His eyes go down into his head and come up again: so he blinks, and so he swallows."""
    for side, late in (('L', 0), ('R', 1)):
        s.add(f'eye{side}@', (-0.0020, -0.0075, 0.0), far * beat(f - late, when, 15))


def lungs(s, f, n, times, deep=1.0):
    a = np.sin(TAU * times * f / n)
    b = np.sin(TAU * times * f / n - 0.7)
    s.add('flank@', (0.0022 * deep * a, 0.0008 * deep * a, 0.0)).add('at', (0.0, 0.0009 * deep * b, 0.0)).add('chest', (-0.7 * deep * b, 0, 0))


SIT = 900


def sit(f):
    """He sits. The skin of his throat is never still, and every so often he swallows, or lets his weight over, or is a little turned to something."""
    u = f / SIT
    s = folded(Stance())
    lungs(s, f, SIT, 14)
    quiet = held(f % 450, 300, 372, 8, 14)
    throat(s, 0.040 + 0.036 * (1 - quiet) * np.sin(TAU * f / 20.0) + 0.012 * wander(u, 0.4))
    s.add('at', (0.0012 * wander(u, 0.3), 0.0, 0.0010 * wander(u, 0.8))).add('hips', (0.8 * wander(u, 0.1), 1.0 * wander(u, 0.6), 0))
    turn = small.looks(f, SIT, [(70, (0, 0, 0)), (210, (7, -3, 2)), (420, (-9, 2, -2)), (610, (-2, -4, 0)), (830, (0, 0, 0))], 16)
    s.add('look', turn).add('neck', (0.0, 0.3 * turn[0], 0.0)).add('chest', (0.0, 0.25 * turn[0], 0.0))
    for when, far in ((34, 1.0), (214, 0.7), (424, 1.0), (445, 0.6), (700, 1.0)):
        blink(s, f, when, far)
    # a hand put right, and the hind end settled
    k = small.swing((f - 520) / 26.0)
    s.add('pawL', (0.003, 0.012, 0.004), k).add('rollpawL', (20.0, 0, 0), k).add('at', (-0.003, 0.001, 0.0), small.swing((f - 512) / 46.0))
    k = small.swing((f - 760) / 30.0)
    s.add('hips', (2.5, 0, 3.0), k).add('footR', (0.004, 0.006, -0.004), k).add('at', (0.002, 0.003, 0.0), k)
    return s


PIPE = 75


def pipe(f):
    """One note, a beat of the fireflies' long: the flanks draw in, the pouch is blown up in a fifth of a second with the whole of him rocked back by it, shakes as it sounds, and goes down."""
    s = folded(Stance())
    u = f / PIPE
    full = float(ramp(0.02, 0.19, u) * ramp(0.86, 0.50, u))
    shakes = 0.045 * np.sin(TAU * f / 4.0) * float(ramp(0.14, 0.24, u) * ramp(0.62, 0.42, u))
    throat(s, 0.040 + 0.960 * full + shakes)
    push = float(ramp(0.0, 0.16, u) * ramp(0.95, 0.45, u))
    s.add('flank@', (-0.0070, -0.0012, 0.0), push).add('flank@', (0.0035, 0.0008, 0.0), 1 - push)  # his breath is in his sides, or in his throat
    s.add('hips', (-2.6, 0, 0), push).add('chest', (-2.2, 0, 0), push).add('at', (0.0, 0.0030, -0.0032), push)
    s.add('look', (0.0, -6.0 * push + 3.0 * small.swing((u - 0.72) / 0.28), 0.0))
    s.add('eye@', (0.0, -0.0030, 0.0), push).add('hips', (0.35 * np.sin(TAU * f / 4.0), 0, 0), float(ramp(0.14, 0.24, u) * ramp(0.62, 0.42, u)))
    return s


ALERT = 480


def alert(f):
    """Somebody is there: not a sound, not a breath to be seen, up a little on his hands, and everything under him drawn in to go."""
    u = f / ALERT
    s = folded(Stance())
    throat(s, 0.02)
    lungs(s, f, ALERT, 5, 0.35)
    s.add('hips', (-5.0 + 0.4 * wander(u, 0.2), 0, 0)).add('chest', (-3.0, 0, 0)).add('at', (0.0, 0.0035, -0.0040)).add('look', (0.0, -3.0, 0.0))
    blink(s, f, 210, 0.7)
    return s


LEAP = 30
UP, DOWN = 0.18, 0.84  # of it: he leaves the ground, and is on it again (src/render/herdLife.ts carries him only between)


def _leap(f, into):
    fr = FRAME
    s = Stance()
    u = f / LEAP
    throat(s, 0.03)
    t = float(np.clip((u - UP) / (DOWN - UP), 0, 1))
    gone = float(ramp(0.02, UP, u))
    fall = -0.20 if into else 0.0
    rise = 0.050 * gone * (1 - t) ** 2 + 0.15 * 4 * t * (1 - t) + fall * t * t
    if into and u > DOWN:
        rise -= 0.20 * (u - DOWN) / (1 - DOWN)
    gather = small.swing(u / UP) * 0.4
    lands = 0.0 if into else small.swing((u - DOWN + 0.04) / 0.20)
    s.add('at', (0.0, rise - 0.006 * gather - 0.010 * lands, 0.045 * gone * (1 - t) - 0.008 * gather))
    pitch = -36.0 * gone * float(ramp(0.60, 0.22, u)) + (60.0 * float(ramp(0.36, 0.90, u)) if into else 14.0 * small.swing((u - 0.42) / 0.52))
    s.add('hips', (pitch, 0, 0)).add('chest', (4.0 * gone * (1 - t) - 9.0 * lands, 0, 0)).add('look', (0, 0.72 * pitch - 4.0, 0))
    # the hind limbs: down till he has gone from them, then drawn out straight behind him, and (to land) brought in under him again
    back = float(ramp(UP - 0.03, UP + 0.13, u)) * (1.0 if into else float(ramp(0.76, 0.48, u)))
    q = small.euler(pitch, 0, 0)
    hip = fr.at('hips') + s['at']
    folded(s, 1 - back)
    for side, m, late in (('L', 1, 0.0), ('R', -1, 0.02)):
        far = hip + small.qrot(q, np.array([m * (0.030 + 0.014 * small.swing(t - late)), -0.020, -0.222 - 0.012 * (m < 0)]))
        s.add('foot' + side, far - fr.at('foot' + side), back).add('heelfoot' + side, (150.0, 0, 0), back).add('rollfoot' + side, (152.0, -26.0, 0), back)
        push = float(ramp(0.03, UP, u)) * (1 - back) * (u < 0.4)
        s.add('heelfoot' + side, (62.0, 0, 0), push).add('rollfoot' + side, (26.0, 0, 0), push).add('foot' + side, (0, 0.010, 0), push)
        s.add('foot' + side, (0.0, rise, 0.0), (1 - back) * float(ramp(0.4, 0.5, u)) * (1 if into else float(ramp(DOWN + 0.02, DOWN - 0.06, u))))
    # the hands: swept back along him as he goes, and put out before him to land, or laid by his sides to go in
    reach = 0.0 if into else float(ramp(0.48, 0.76, u))
    for side, m, late in (('L', 1, 0.0), ('R', -1, 0.03)):
        sh = hip + small.qrot(q, fr.at('arm' + side) - fr.at('hips'))
        swept = sh + small.qrot(q, np.array([m * 0.012, -0.022, -0.056]))
        ahead = fr.at('paw' + side) + np.array([m * 0.002, max(0.0, rise - 0.008) * 0.8, 0.018])
        k = float(ramp(0.10, 0.24, u - late)) * (1.0 if into else 1 - float(ramp(DOWN, 1.0, u)))
        s.add('paw' + side, (swept * (1 - reach) + ahead * reach) - fr.at('paw' + side), k).add('rollpaw' + side, (118.0 * (1 - reach), 0, 0), k).add('heelpaw' + side, (96.0 * (1 - reach), 0, 0), k)
    s.add('eye@', (0.0, -0.005, 0.0), 1.0 if into and u > 0.6 else 0.3 * gone)
    return s


FRAME = None


def clips(sk):
    global FRAME
    FRAME = fr = frame()
    out = [small.solved(sk, name, n, lambda f, pose=pose: fr.posed(pose(f)), loop=True) for name, n, pose in (('sit', SIT, sit), ('pipe', PIPE, pipe), ('alert', ALERT, alert))]
    out += [small.solved(sk, name, LEAP, lambda f, into=into: fr.posed(_leap(f, into))) for name, into in (('leap', False), ('dive', True))]
    return out


ASIDE, OVER, AHEAD, BEHIND = (-1.35, 0.12), (-0.7, 0.55), (-0.45, 0.14), (2.5, 0.35)


def kind(name):
    sheet = [('sit', 0, ASIDE), ('sit', 0, AHEAD), ('sit', 0, OVER), ('sit', 0, BEHIND), ('alert', 60, ASIDE),
             *[('pipe', f, AHEAD) for f in (0, 4, 8, 12, 18, 30, 42, 50, 58, 68)],
             *[('dive', f, ASIDE) for f in (0, 3, 6, 9, 13, 17, 21, 25, 28, 30)], *[('leap', f, ASIDE) for f in (0, 3, 6, 9, 13, 17, 21, 25, 28, 30)]]
    return Kind(size=1.0, placed=None, skeleton=lambda: frame().sk, weights=None, clips=clips, sheet=sheet, limits=(7600, 2600, 700), made=made,
                anchors={'eyeL': ('eyeL', EYE), 'eyeR': ('eyeR', (-EYE[0], *EYE[1:]))})
