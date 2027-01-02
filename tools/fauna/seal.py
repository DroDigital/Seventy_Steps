"""
The seal (docs/FAUNA_REALMS.md; At the Mountains of Madness: "many fat seals were visible on the water, swimming or sprawling across large cakes of slowly drifting ice"): a Weddell seal, the fat one of
that coast, with a small mild head on a great bag of a body, dark above and dappled pale below. It sleeps, and breathes so seldom that one waits for it; it wakes, looks about, scratches, yawns and
lies down again; frightened it goes over the ice like a caterpillar, all of it moving, and slides in. Two metres and a half.
"""

from __future__ import annotations

import numpy as np

import small
from bake import Kind
from coded import Body, Clay, Plate, fbm, mix, noise, ramp
from small import Stance, beat, euler, held, wander
from swimmers import chain, sail, spindle

TAU = 2 * np.pi
SPINE = [('head', 0.178, 0.985), ('neck', 0.175, 0.780), ('fore', 0.215, 0.500), ('body', 0.285, 0.050), ('mid', 0.240, -0.400), ('hind', 0.135, -0.820)]
HULL = [(1.190, 0.046, 0.044, 0.166), (1.160, 0.072, 0.066, 0.166), (1.105, 0.096, 0.098, 0.178), (1.020, 0.120, 0.124, 0.188), (0.900, 0.120, 0.124, 0.176), (0.760, 0.158, 0.150, 0.170), (0.600, 0.232, 0.196, 0.200), (0.360, 0.325, 0.262, 0.258), (0.050, 0.378, 0.302, 0.298), (-0.320, 0.345, 0.276, 0.270), (-0.640, 0.240, 0.198, 0.192), (-0.880, 0.142, 0.122, 0.128), (-1.060, 0.082, 0.074, 0.088), (-1.120, 0.050, 0.050, 0.082)]
MORE = [('jaw', 'head', (0.0, 0.140, 1.050)), ('armL', 'fore', (0.262, 0.115, 0.470)), ('footL', 'hind', (0.040, 0.085, -1.080)), ('flankL', 'body', (0.200, 0.300, -0.050))]
EYE = (0.0760, 0.2220, 1.0990)


def posed(sk, s):
    out = {}
    at = {}
    for name in sk.names:
        side = name[-1:] if name[-1:] in 'LR' and name[:-1] + 'L' in sk.names else ''
        m = -1.0 if side == 'R' else 1.0
        turn = s[name] + (s[name[:-1]] if side else 0.0)
        out[name] = euler(turn[0], m * turn[1], m * turn[2])
        move = s[name + '@'] + (s[name[:-1] + '@'] if side else 0.0)
        if np.any(move):
            at[name] = np.multiply(move, (m, 1, 1))
    out['at'] = at
    return out


def clay():
    c = Clay()
    spindle(c, HULL, SPINE, 0.05, 0.085)
    c.ball('neck', (0, 0.115, 0.700), (0.150, 0.100, 0.150), k=0.05)  # the fat under its chin
    c.cone('jaw', (0, 0.126, 1.050), (0, 0.126, 1.152), 0.056, 0.042, k=0.008, squash=(1.0, 0.55), across=(1, 0, 0))
    half = Clay()
    half.ball('head', (0.034, 0.158, 1.158), (0.040, 0.036, 0.040), k=0.014)  # what its whiskers are in
    half.ball('head', (0.050, 0.236, 1.062), (0.042, 0.036, 0.050), k=0.03)
    half.ball('flankL', (0.180, 0.270, -0.060), (0.205, 0.215, 0.400), k=0.07)
    half.ball('fore', (0.200, 0.140, 0.480), (0.085, 0.090, 0.130), k=0.05)
    half.cone('footL', (0.032, 0.086, -1.050), (0.052, 0.088, -1.170), 0.046, 0.030, k=0.02)
    c.extend(half).extend(half.mirrored())
    return c


def plates():
    one = lambda n: {n: np.ones(11)}  # noqa: E731
    arm = Plate(sail([(0.245, 0.130, 0.560), (0.395, 0.070, 0.560), (0.520, 0.020, 0.330)], [(0.245, 0.110, 0.380), (0.350, 0.040, 0.360), (0.490, 0.014, 0.250)]), 0.060, one('armL'), 'arm')
    up = Plate(sail([(0.040, 0.125, -1.110), (0.100, 0.170, -1.250), (0.150, 0.185, -1.430)], [(0.040, 0.048, -1.110), (0.060, 0.030, -1.260), (0.070, 0.020, -1.470)]), 0.045, one('footL'), 'foot')
    return [arm, arm.mirrored(), up, up.mirrored()]


DARK, SLATE, PALE, CREAM = (0.165, 0.160, 0.165), (0.290, 0.285, 0.280), (0.500, 0.490, 0.465), (0.640, 0.610, 0.550)


def coat(s):
    x, y, z = s.p.T
    half = np.interp(z, [o[0] for o in HULL][::-1], [o[2] for o in HULL][::-1])
    mid = np.interp(z, [o[0] for o in HULL][::-1], [o[3] for o in HULL][::-1])
    h = (y - mid) / np.maximum(half, 0.02) + 0.5 * (fbm(s.p / 0.16, 3) - 0.5)
    broad = fbm(s.p / (0.060, 0.060, 0.105), 7, 3)
    rgb = mix(DARK, SLATE, ramp(0.38, 0.66, fbm(s.p / 0.11, 5)))
    side = mix(SLATE, PALE, ramp(0.44, 0.58, broad))
    under = mix(CREAM, SLATE, 0.85 * ramp(0.60, 0.68, broad))
    rgb = mix(mix(under, side, ramp(-0.75, -0.30, h)), rgb, ramp(0.05, 0.55, h))
    rgb = mix(rgb, PALE, 0.80 * ramp(0.605, 0.665, broad) * ramp(0.95, 0.20, h) * ramp(0.95, 0.60, z))  # the dapples
    face = ramp(0.070, 0.022, np.linalg.norm(np.stack([np.abs(x) - 0.034, y - 0.158, z - 1.180], 1), axis=1))
    rgb = mix(rgb, (0.440, 0.415, 0.380), 0.60 * face)
    short = noise(s.p / (0.0060, 0.0060, 0.0200), 11)
    rgb = np.asarray(rgb) * (0.86 + 0.26 * short)[:, None] * (0.62 + 0.38 * s.ao)[:, None]
    rgb = mix(rgb, (0.155, 0.150, 0.155), 0.75 * s.plate('arm', 'foot'))
    rgb = mix(rgb, np.asarray(rgb) * 0.55, s.plate('arm', 'foot') * ramp(0.0, 0.7, np.sin(s.st[:, 1] * 31)) * ramp(0.25, 0.7, s.st[:, 0]))
    rgb = mix(rgb, (0.370, 0.170, 0.160), 0.9 * ramp(0.55, 0.20, s.ao) * s.on('jaw', 'head') * ramp(1.06, 1.10, z))  # within its mouth
    nose = np.linalg.norm(np.stack([np.abs(x) - 0.011, y - 0.190, z - 1.2000], 1) / (1.0, 0.8, 1.6), axis=1)
    rgb = mix(rgb, (0.030, 0.028, 0.030), ramp(0.020, 0.012, nose))
    lip = np.abs(y - 0.1445 - 0.03 * ramp(1.16, 1.08, z))
    rgb = mix(rgb, (0.060, 0.050, 0.052), 0.85 * ramp(0.0055, 0.0020, lip) * ramp(1.095, 1.115, z))
    d = np.linalg.norm(np.stack([np.abs(x), y, z], 1) - EYE, axis=1)
    rgb = mix(rgb, (0.075, 0.068, 0.068), ramp(0.044, 0.030, d))
    rgb = mix(rgb, (0.014, 0.012, 0.014), ramp(0.0290, 0.0250, d))
    rgb = mix(rgb, (0.70, 0.72, 0.74), 0.9 * ramp(0.0085, 0.0045, np.linalg.norm(np.stack([np.abs(x), y, z], 1) - np.array(EYE) - (0.014, 0.011, 0.006), axis=1)))
    snow = ramp(0.72, 0.95, s.n[:, 1]) * ramp(0.54, 0.70, fbm(s.p / (0.10, 0.10, 0.17), 29)) * ramp(0.75, 0.45, z)
    return mix(rgb, (0.780, 0.800, 0.820), 0.62 * snow)  # what has blown on to it as it lay


def breath(s, f, period, much=1.0, holds=0.0):
    """Its flank goes up and falls; `holds`: how long it waits between, of the whole."""
    p = (f / period) % 1.0
    p = min(1.0, p / max(1e-3, 1.0 - holds))
    b = float(np.sin(np.pi * p ** 0.8) ** 1.4)
    s.add('flank@', (0.030 * b, 0.024 * b, 0), much).add('body@', (0, 0.006 * b, 0), much).add('neck', (-1.2 * b, 0, 0), much)
    return b


SLEEP = 1080
LAID = {'body': (0, 0, 9.0), 'neck': (7.0, 4.0, 0), 'head': (3.0, 5.0, -7.0), 'hind': (-2.0, 5.0, 0)}


def laid(s, share=1.0):
    for name, turn in LAID.items():
        s.add(name, turn, share)
    return s


def sleep(f):
    s = laid(Stance())
    breath(s, f, SLEEP / 3.0, 1.0, holds=0.42)
    for at, hard in ((430, 1.0), (455, 0.6)):  # it dreams: a flipper twitches, its nose
        s.add('armR', (0, 7.0 * hard, 9.0 * hard), beat(f, at, 16))
    s.add('foot', (0, 11.0, 0), beat(f, 880, 60)).add('head', (-4.0, 0, 0), held(f, 700, 790, 26, 40))
    return s


WAKE = 960


def wake(f):
    """It lifts its head; looks one way and the other; rolls a little and scratches; yawns; and lies down as it lay."""
    s = Stance()
    u = held(f, 20, 850, 46, 90)
    laid(s, 1 - 0.85 * u)
    breath(s, f, WAKE / 6.0, 0.8, holds=0.15)
    s.add('fore', (-11.0, 0, 0), u).add('neck', (-27.0, 0, 0), u).add('head', (9.0, 0, 0), u)
    left, right = held(f, 84, 170, 30, 26), held(f, 205, 300, 30, 34)
    s.add('neck', (0, 24.0 * left - 27.0 * right, 0)).add('head', (-3.0 * left, 20.0 * left - 22.0 * right, 4.0 * left - 5.0 * right)).add('fore', (0, 6.0 * left - 6.0 * right, 0))
    itch = held(f, 345, 520, 40, 44)
    beats = np.sin(TAU * f / 11.0) * held(f, 378, 500, 14, 18)
    s.add('body', (0, 0, -19.0), itch).add('neck', (0, 27.0, 0), itch).add('head', (11.0, 24.0, 8.0), itch).add('mid', (0, 5.0, 0), itch)
    s.add('armL', (0, -30.0 + 15.0 * beats, 44.0 + 13.0 * beats), itch).add('flankL@', (-0.010 * beats, 0, 0))
    yawn = held(f, 590, 660, 44, 30)
    s.add('jaw', (41.0, 0, 0), yawn).add('head', (-25.0, 0, 7.0 * np.sin(TAU * f / 60.0)), yawn).add('neck', (-9.0, 0, 0), yawn).add('flank@', (0.016, 0.018, 0), yawn).add('foot', (0, 20.0, 0), yawn)
    s.add('head', (0, -13.0, 0), held(f, 700, 790, 30, 40))
    s.add('foot', (0, 9.0 * np.sin(TAU * f / 50.0), 0), held(f, 140, 230, 20, 30))
    return s


ALERT = 300


def alert(f):
    s = Stance()
    breath(s, f, 75.0, 0.8)
    u = f / ALERT
    s.add('fore', (-15.0 + 1.0 * wander(u, 0.2), 0, 0)).add('neck', (-32.0 + 2.0 * wander(u, 0.5), 3.0 * wander(u, 0.8), 0)).add('head', (20.0, 3.0 * wander(u, 0.1), 0)).add('jaw', (7.0 + 3.0 * np.sin(TAU * 4 * u), 0, 0))
    s.add('arm', (0, -8.0, -5.0)).add('hind', (3.0, 2.0 * wander(u, 0.9), 0)).add('foot', (0, 6.0 * np.sin(TAU * 2 * u), 0))
    return s


HUMP = 42


def _hump(s, u, share=1.0):
    """Drawn up: its back an arch, the hind part under it; then thrown out flat along the ice, chest first, and the fat of it following."""
    drawn = small.swing(u / 0.46) if u < 0.46 else 0.0
    flung = small.swing((u - 0.26) / 0.60)
    after = small.swing((u - 0.52) / 0.48)
    s.add('body@', (0, 0.085 * drawn + 0.020 * flung - 0.008 * after, 0.0), share)
    s.add('body', (4.0 * drawn - 7.0 * flung, 0, 2.0 * np.sin(TAU * u)), share)
    s.add('fore', (13.0 * drawn - 12.0 * flung + 5.0 * after, 0, 0), share).add('neck', (-20.0 * drawn - 10.0 * flung, 0, 0), share).add('head', (-6.0 * drawn + 19.0 * flung, 0, 0), share)
    s.add('mid', (-17.0 * drawn + 10.0 * flung - 4.0 * after, 0, 0), share).add('hind', (-9.0 * drawn - 3.0 * flung + 9.0 * after, 0, 0), share)
    s.add('flank@', (0.016 * after - 0.014 * drawn, -0.016 * after, 0), share).add('arm', (0, 20.0 * drawn - 24.0 * flung, -10.0 * flung), share).add('foot', (0, 14.0 * after, 0), share)


def hump(f):
    s = Stance()
    s.add('neck', (-13.0, 0, 0)).add('head', (9.0, 0, 0))
    _hump(s, f / HUMP)
    return s


DIVE = 60


def dive(f):
    s = Stance()
    u = f / DIVE
    _hump(s, min(1.0, u / 0.62))
    over = float(ramp(0.34, 0.86, u))
    s.add('neck', (-13.0 * (1 - over) + 10.0 * over, 0, 0)).add('head', (9.0, 0, 0))
    s.add('body', (25.0 * over, 0, 6.0 * over)).add('body@', (0, -0.10 * over - 0.78 * float(ramp(0.55, 1.0, u)) ** 1.3, 0.16 * over))
    s.add('mid', (9.0 * small.swing((u - 0.5) / 0.5), 0, 0)).add('hind', (22.0 * small.swing((u - 0.55) / 0.45), 0, 0)).add('foot', (0, 26.0 * np.sin(TAU * 2 * u) * over, 0))
    return s


def clips(sk):
    return [small.solved(sk, 'sleep', SLEEP, lambda f: posed(sk, sleep(f)), loop=True), small.solved(sk, 'wake', WAKE, lambda f: posed(sk, wake(f))), small.solved(sk, 'alert', ALERT, lambda f: posed(sk, alert(f)), loop=True),
            small.solved(sk, 'leap', HUMP, lambda f: posed(sk, hump(f))), small.solved(sk, 'dive', DIVE, lambda f: posed(sk, dive(f)))]


def kind(name):
    side, three = (-1.5, 0.08), (-0.7, 0.25)
    return Kind(size=1.0, placed=None, skeleton=lambda: chain(SPINE, MORE), weights=None, clips=clips, limits=(6800, 2500, 700),
                sheet=[('sleep', 0, side), ('sleep', 90, side), ('sleep', 0, three), ('wake', 120, three), ('wake', 250, three), ('wake', 430, three), ('wake', 436, three), ('wake', 630, three), ('alert', 0, three), *[('leap', k, side) for k in (0, 8, 14, 20, 26, 34)], *[('dive', k, side) for k in (10, 24, 34, 44, 52, 58)]],
                made=lambda: Body(clay(), coat, plates=plates(), step=0.018, base=15000, page=1024, soft=0.11, rounds=8, smooth=4, charts={n: 'hull' for n in ('neck', 'fore', 'body', 'mid', 'hind', 'flankL', 'flankR')} | {'jaw': 'head'}, boost={'head': 1.7}), anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
