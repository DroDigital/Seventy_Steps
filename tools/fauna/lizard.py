"""
The lizard of Pnakotus (docs/FAUNA_REALMS.md; The Shadow Out of Time has its old swamps "constantly alive with snakes, lizards"; that one lives in this desert now is ours): a dragon of the Great Sandy
Desert, flat and broad when it lies to the warmth of a stone, its head up on a thorny neck, its tail as long again as the rest of it. It does its push-ups, cocks its head at what comes, and is gone.
Forty-six centimetres: a hand larger than life, or nobody would see it.
"""

from __future__ import annotations

import numpy as np

import small
from bake import Kind
from coded import Body, Clay, fbm, mix, noise, ramp
from crawlers import Crawler, Stance, stepped
from small import TAU, beat, held, wander

LEGS = {
    'AL': ((0.030, 0.036, 0.074), (0.066, 0.046, 0.066), (0.088, 0.0, 0.098)),  # the fore ones: shoulder, elbow, hand
    'BL': ((0.024, 0.034, -0.050), (0.070, 0.050, -0.026), (0.096, 0.0, -0.062)),
}
TAIL = [('tail1', -0.072, 0.0300), ('tail2', -0.122, 0.0250), ('tail3', -0.176, 0.0190), ('tail4', -0.232, 0.0140), ('tail5', -0.288, 0.0100)]
IT = Crawler(body=(0, 0.034, -0.030), legs=LEGS, on={'AL': 'fore'}, lift=(0.7, 1.0, 0.0), more=[
    ('fore', 'body', (0, 0.038, 0.040)), ('neck', 'fore', (0, 0.044, 0.088)), ('head', 'neck', (0, 0.050, 0.118)), ('jaw', 'head', (0, 0.044, 0.122)), ('beard', 'neck', (0, 0.038, 0.108)),
    *[(n, 'body' if k == 0 else TAIL[k - 1][0], (0, y, z)) for k, (n, z, y) in enumerate(TAIL)]])
EYE = (0.0165, 0.0605, 0.1420)


def clay():
    c = Clay()
    c.cone('body', (0, 0.034, -0.066), (0, 0.036, 0.010), 0.024, 0.036, k=0.014, squash=(1.0, 0.56), across=(1, 0, 0))
    c.cone('fore', (0, 0.036, 0.008), (0, 0.040, 0.076), 0.037, 0.028, k=0.014, squash=(1.0, 0.60), across=(1, 0, 0))
    c.cone('neck', (0, 0.042, 0.078), (0, 0.048, 0.116), 0.024, 0.019, k=0.012, squash=(1.0, 0.80), across=(1, 0, 0))
    c.cone('head', (0, 0.053, 0.112), (0, 0.050, 0.170), 0.0225, 0.0095, k=0.010, squash=(1.0, 0.66), across=(1, 0, 0))
    c.cone('jaw', (0, 0.043, 0.120), (0, 0.0435, 0.166), 0.0170, 0.0080, k=0.004, squash=(1.0, 0.42), across=(1, 0, 0))
    c.ball('beard', (0, 0.0365, 0.112), (0.0155, 0.0100, 0.0200), k=0.008)
    at = (0, 0.033, -0.060)
    for k, (n, z, y) in enumerate(TAIL):
        to = (0, TAIL[k + 1][2], TAIL[k + 1][1]) if k + 1 < len(TAIL) else (0, 0.0060, -0.352)
        big, end = [0.0195, 0.0150, 0.0112, 0.0082, 0.0060, 0.0030][k:k + 2]
        c.cone(n, at, to, big, end, k=0.008, squash=(1.0, 0.85), across=(1, 0, 0))
        at = to
    half = Clay()
    half.ball('head', (0.0125, 0.0615, 0.1390), (0.0080, 0.0070, 0.0110), k=0.006)  # the brow over its eye
    half.ball('head', (0.0190, 0.0500, 0.1180), (0.0090, 0.0100, 0.0120), k=0.006)  # its cheek
    for name, r in (('AL', (0.0112, 0.0085, 0.0058)), ('BL', (0.0155, 0.0110, 0.0065))):
        hip, knee, foot = (np.array(v, float) for v in LEGS[name])
        foot = foot + (0, 0.0055, 0)
        half.cone('hip' + name, tuple(hip), tuple(knee), r[0], r[1], k=0.010)
        half.cone('leg' + name, tuple(knee), tuple(foot), r[1], r[2], k=0.004)
        ahead = np.array((0.5, 0.0, 1.0)) if name == 'AL' else np.array((0.72, 0.0, 0.85))
        ahead = ahead / np.linalg.norm(ahead)
        aside = np.array((ahead[2], 0.0, -ahead[0]))
        for k, (spread, long) in enumerate(((-0.75, 0.017), (-0.35, 0.023), (0.0, 0.026 if name == 'AL' else 0.032), (0.40, 0.023), (0.95, 0.015))):
            way = ahead * np.cos(spread) + aside * np.sin(spread)
            half.cone('leg' + name, tuple(foot + (0, -0.001, 0)), tuple(foot + way * long + (0, -0.0035, 0)), 0.0044, 0.0019, k=0.003)
    for z, x, y, bone, long in ((0.104, 0.0225, 0.052, 'neck', 0.0115), (0.113, 0.0265, 0.050, 'head', 0.0125), (0.095, 0.0245, 0.046, 'neck', 0.0100), (0.100, 0.0125, 0.060, 'neck', 0.0090), (0.0845, 0.0275, 0.044, 'fore', 0.0085)):
        half.cone(bone, (x - 0.004, y, z), (x + long * 0.75, y + long * 0.35, z - long * 0.85), 0.0042, 0.0010, k=0.003)  # the thorns of its neck
    for z in np.linspace(-0.050, 0.060, 7):
        half.cone('body' if z < 0.008 else 'fore', (0.0320, 0.035, z), (0.0430, 0.038, z - 0.008), 0.0036, 0.0008, k=0.003)  # and along its flank
    c.extend(half).extend(half.mirrored())
    for z in np.linspace(0.066, 0.100, 5):
        c.cone('neck' if z > 0.080 else 'fore', (0, 0.0575, z), (0, 0.0700, z - 0.007), 0.0036, 0.0008, k=0.003)
    return c


SAND, ROSE, RUST, PALE, DARK = (0.650, 0.490, 0.330), (0.560, 0.370, 0.240), (0.390, 0.215, 0.130), (0.800, 0.690, 0.520), (0.120, 0.085, 0.070)


def coat(s):
    x, y, z = s.p.T
    flat = ramp(0.10, 0.60, s.n[:, 1])
    rgb = mix(ROSE, SAND, fbm(s.p / 0.022, 3))
    bars = np.sin(z * 208 + 1.6 * np.abs(x) / 0.03 + 1.2 * fbm(s.p / 0.03, 5))
    trunk = s.on('body', 'fore', *[n for n, _, _ in TAIL])
    rgb = mix(rgb, RUST, 0.88 * ramp(0.05, 0.60, bars) * trunk)
    rgb = mix(rgb, PALE, 0.90 * ramp(0.0052, 0.0030, np.abs(np.abs(x) - 0.0135)) * flat * ramp(-0.16, -0.06, z))  # two pale lines down its back
    rgb = mix(rgb, PALE, 0.75 * ramp(0.0042, 0.0018, np.abs(x)) * flat * ramp(-0.10, -0.04, z) * ramp(0.10, 0.08, z))
    rgb = mix(rgb, PALE, ramp(-0.10, -0.65, s.n[:, 1]))
    limbs = s.on('hipAL', 'hipAR', 'legAL', 'legAR', 'hipBL', 'hipBR', 'legBL', 'legBR')
    rgb = mix(rgb, RUST, 0.6 * limbs * ramp(0.45, 0.72, noise(s.p / 0.008, 17)))
    head = s.on('head', 'jaw', 'neck')
    rgb = mix(rgb, (0.700, 0.560, 0.395), 0.75 * head * flat)
    rgb = mix(rgb, DARK, 0.80 * ramp(0.0042, 0.0022, np.abs(y - 0.0560 + 0.16 * (0.142 - z))) * ramp(0.098, 0.108, z) * ramp(0.160, 0.152, z) * ramp(0.006, 0.010, np.abs(x)))  # the bar through its eye
    rgb = mix(rgb, (0.170, 0.105, 0.085), 0.85 * s.on('beard'))
    scale = noise(s.p / 0.0030, 11)
    rgb = np.asarray(rgb) * (0.80 + 0.36 * scale)[:, None] * (0.50 + 0.50 * s.ao)[:, None]
    gape = np.abs(y - 0.0463) < 0.0011
    rgb = mix(rgb, (0.100, 0.060, 0.050), 0.8 * (gape & (z > 0.128)))
    p = np.stack([np.abs(x), y, z], 1)
    d = np.linalg.norm(p - EYE, axis=1)
    rgb = mix(rgb, (0.820, 0.560, 0.200), ramp(0.0066, 0.0054, d))
    rgb = mix(rgb, (0.020, 0.015, 0.015), ramp(0.0042, 0.0034, d))
    return mix(rgb, (0.90, 0.88, 0.80), 0.9 * ramp(0.0017, 0.0009, np.linalg.norm(p - np.array(EYE) - (0.0030, 0.0030, 0.0010), axis=1)))


def flat_out(s, u=1.0):
    """Let down on the stone, its ribs spread to the warmth."""
    return s.add('at', (0, -0.0105, 0), u).add('fore', (1.5, 0, 0), u)


def breath(s, f, period, much=1.0):
    b = float(np.sin(TAU * f / period))
    return s.add('at', (0, 0.0009 * b, 0), much).add('fore', (-0.9 * b, 0, 0), much).add('beard', (5.0 * max(0.0, float(np.sin(TAU * f / 13.0))), 0, 0), much)


CURL = (7.0, 9.0, 8.0, -6.0, -13.0)  # how its tail lies


def tail(s, turns, share=1.0):
    for k, deg in enumerate(turns):
        s.add(f'tail{k + 1}', (0, deg, 0), share)
    return s


BASK = 720


def bask(f):
    s = breath(tail(flat_out(Stance()), CURL), f, BASK / 8.0)
    s.add('neck', (-9.0, 0, 0)).add('head', (4.0, 0, 0))
    look = held(f, 130, 290, 5, 6) * 26.0 - held(f, 430, 560, 5, 6) * 31.0  # (its head goes round at a jerk, and stays)
    s.add('neck', (0, 0.45 * look, 0)).add('head', (0, 0.55 * look, 0.28 * look))
    s.add('tail4', (0, 12.0 * held(f, 470, 620, 30, 40), 0)).add('tail5', (0, 16.0 * held(f, 480, 640, 24, 40), 0))
    return s


def raised(s, h, u=1.0):
    """Its fore part pressed up off the stone, its hands where they were."""
    return s.add('at', (0, 0.0120 * h, 0), u).add('body', (-7.5 * h, 0, 0), u).add('fore', (-17.0 * h, 0, 0), u).add('neck', (-6.0 * h, 0, 0), u).add('head', (9.0 * h, 0, 0), u).add('tail1', (7.5 * h, 0, 0), u)


BOB = 264


def bob(f):
    """Its push-ups: two slow and high, then quick ones, smaller and smaller; its beard goes dark and down as it does them."""
    s = tail(flat_out(Stance()), CURL)
    breath(s, f, 88.0, 0.5)
    s.add('neck', (-9.0, 0, 0)).add('head', (4.0, 0, 0))
    up = sum(h * beat(f, at, w) for at, w, h in ((42, 17, 1.35), (82, 17, 1.35), (118, 11, 1.1), (141, 10, 1.10), (162, 9, 0.85), (181, 9, 0.55), (199, 8, 0.38)))
    on = held(f, 16, 214, 14, 26)
    raised(s, 0.30 * on + up)
    s.add('beard', (20.0, 0, 0), on).add('tail1', (-7.0 * on, 0, 0)).add('tail3', (6.0 * on, 0, 0)).add('tail5', (0, 22.0 * np.sin(TAU * f / 44.0) * on, 0))
    return s


COCK = 192


def cock(f):
    """It looks at something with one eye, and then with the other."""
    s = tail(flat_out(Stance()), CURL)
    breath(s, f, 64.0, 0.7)
    s.add('neck', (-9.0, 0, 0)).add('head', (4.0, 0, 0))
    a, b = held(f, 14, 84, 4, 4), held(f, 88, 164, 5, 9)
    raised(s, 0.55 * max(a, b))
    return s.add('head', (0, 17.0 * a - 15.0 * b, 27.0 * a - 30.0 * b)).add('neck', (-5.0 * max(a, b), 8.0 * a - 9.0 * b, 0))


ALERT = 180


def alert(f):
    s = tail(Stance(), CURL, 0.6)
    u = f / ALERT
    breath(s, f, 36.0, 0.9)
    raised(s, 0.95 + 0.05 * wander(u, 0.3))
    jerk = held(f, 50, 110, 3, 3)
    return s.add('head', (0, 5.0 * jerk, 9.0 * jerk)).add('beard', (11.0, 0, 0)).add('tail1', (-5.0, 0, 0)).add('tail2', (5.0, 0, 0))


RUN, STRIDE = 16, 0.205


def run(f):
    p = f / RUN
    s = Stance()
    s.add('at', (0, 0.0065 + 0.0020 * np.sin(2 * TAU * p), 0))
    bend = float(np.sin(TAU * p))
    s.add('body', (-2.0, 13.0 * bend, 3.0 * bend)).add('fore', (-4.0, -24.0 * bend, 0)).add('neck', (-9.0, 7.0 * bend, 0)).add('head', (9.0, 6.0 * bend, 0))
    for k in range(5):
        s.add(f'tail{k + 1}', (5.0 - 1.6 * k, (17.0 + 3.0 * k) * np.sin(TAU * (p - 0.13 * (k + 1)) + np.pi), 0))
    for leg, at in (('AL', 0.0), ('BR', 0.04), ('AR', 0.5), ('BL', 0.54)):
        stepped(s, leg, p + at, (0, STRIDE), duty=0.46, lift=0.020)
    return s


def clips(sk):
    make = lambda name, frames, fn, **k: small.solved(sk, name, frames, lambda f: IT.posed(fn(f)), **k)  # noqa: E731
    return [make('bask', BASK, bask, loop=True), make('bob', BOB, bob), make('cock', COCK, cock), make('alert', ALERT, alert, loop=True), make('run', RUN, run, loop=True, stride=STRIDE)]


def kind(name):
    side, three, top = (-1.5, 0.12), (-0.7, 0.45), (-0.5, 1.2)
    return Kind(size=1.0, placed=None, skeleton=lambda: IT.sk, weights=None, clips=clips, limits=(4600, 1700, 460),
                sheet=[('bask', 0, side), ('bask', 200, three), ('bask', 0, top), ('bob', 0, side), ('bob', 42, side), ('bob', 62, side), ('bob', 118, three), ('cock', 50, three), ('cock', 130, three), ('alert', 20, side), *[('run', k, top) for k in (0, 4, 8, 12)], ('run', 2, side), ('run', 8, side)],
                made=lambda: Body(clay(), coat, step=0.0029, base=12000, page=1024, soft=0.012, rounds=5, smooth=3, boost={'head': 1.7}), anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
