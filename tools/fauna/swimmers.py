"""
What lives in the water and is made in code (docs/FAUNA_REALMS.md): `fish`, one body with several lives (it boils up off Innsmouth's harbour and leaps clear of it; it lies in a pool where
the sea has left it, and gasps), and `dolphin`, of the pack that kept with the boat in The Temple. Each hangs from the middle of its body, which is the origin, and is bent along its spine: a
fish from side to side, a dolphin up and down. The fish is the mackerel of that coast: a spindle, green-black bars over a back that is blue and green, silver under that.
"""

from __future__ import annotations

import numpy as np

import small
from bake import Kind
from coded import Body, Clay, Plate, fbm, leaf, mix, noise, ramp
from small import Stance, beat, euler, held, wander

TAU = 2 * np.pi
v3 = lambda *p: np.array(p, float)  # noqa: E731


def chain(joints, more):
    """A skeleton of a spine: `joints` [(name, z)] from the head back, the third of them the middle; each hangs on the one nearer the middle."""
    names = [n for n, _, _ in joints]
    mid = names.index('body')
    at = {n: (0.0, y, z) for n, y, z in joints}
    out = [('stand', None, (0.0, 0.0, 0.0)), ('body', 'stand', at['body'])]
    for i in range(mid - 1, -1, -1):
        out.append((names[i], names[i + 1], at[names[i]]))
    for i in range(mid + 1, len(names)):
        out.append((names[i], names[i - 1], at[names[i]]))
    return small.skeleton(out + more)


def posed(sk, s: Stance) -> dict:
    out = {}
    for name in sk.names:
        if name == 'stand':
            continue
        side = name[-1:] if name[-1:] in 'LR' and name[:-1] + 'L' in sk.names else ''
        m = -1.0 if side == 'R' else 1.0
        turn = s[name] + (s[name[:-1]] if side else 0.0)
        out[name] = euler(turn[0], m * turn[1], m * turn[2])
    out['at'] = {'body': np.array(s['at'], float)}
    return out


def sail(lead, trail, rows=11, across=7):
    """A fin between two curves, each given by its root, the point it leans toward, and its tip: the edge that goes first, and the one that comes after."""
    u = np.linspace(0, 1, rows)[:, None]
    at = lambda q: (1 - u) ** 2 * np.array(q[0], float) + 2 * u * (1 - u) * np.array(q[1], float) + u * u * np.array(q[2], float)  # noqa: E731
    a, b = at(lead), at(trail)
    w = np.linspace(0, 1, across)[None, :, None]
    return a[:, None] * (1 - w) + b[:, None] * w


# ---- the fish ----

LONG = 0.34
FISH = [('head', 0.0, 0.082), ('fore', 0.0, 0.040), ('body', 0.0, 0.0), ('mid', 0.0, -0.046), ('hind', 0.0, -0.088), ('tail', 0.0, -0.124)]
MORE = [('jaw', 'head', (0.0, -0.0075, 0.112)), ('gillL', 'head', (0.0130, 0.0, 0.098)), ('finL', 'fore', (0.0200, -0.0030, 0.066))]
OUT = [(0.168, 0.0030, 0.0035, 0.0010), (0.150, 0.0088, 0.0110, 0.0), (0.122, 0.0150, 0.0190, 0.0), (0.085, 0.0198, 0.0262, -0.0010), (0.040, 0.0215, 0.0298, -0.0020), (-0.005, 0.0198, 0.0280, -0.0018), (-0.050, 0.0150, 0.0212, -0.0008), (-0.090, 0.0088, 0.0122, 0.0), (-0.120, 0.0048, 0.0056, 0.0), (-0.138, 0.0036, 0.0048, 0.0)]  # z, half its breadth, half its depth, its middle


def _bone(z, joints):
    """The bone of a spine that holds what is at `z`: of a joint, what lies from it on, away from the middle."""
    names = [n for n, _, _ in joints]
    zs = [q for _, _, q in joints]
    mid = names.index('body')
    for i in range(mid):
        if z > zs[i]:
            return names[i]
    for i in range(len(names) - 1, mid, -1):
        if z < zs[i]:
            return names[i]
    return 'body'


def spindle(c, out, joints, k, step):
    """A body along z by its breadths and depths, each piece the clay of the bone that holds it."""
    zs = [o[0] for o in out][::-1]
    at = lambda z, i: float(np.interp(z, zs, [o[i] for o in out][::-1]))  # noqa: E731
    z = out[0][0]
    while z > out[-1][0]:
        to = max(out[-1][0], z - step)
        m = 0.5 * (z + to)
        a, b = at(z, 1), at(z, 2)
        c.cone(_bone(m, joints), (0, at(z, 3), z), (0, at(to, 3), to), max(a, 0.001), max(at(to, 1), 0.001), k=k, squash=(1.0, b / max(a, 1e-4)), across=(1, 0, 0))
        z = to
    return at


def fish_clay():
    c = Clay()
    spindle(c, OUT, FISH, 0.006, 0.014)
    c.ball('head', (0, 0.0015, 0.128), (0.0120, 0.0135, 0.0250), k=0.006)
    c.cone('jaw', (0, -0.0105, 0.118), (0, -0.0040, 0.1660), 0.0078, 0.0034, k=0.0012, squash=(1.0, 0.55), across=(1, 0, 0))
    half = Clay()
    half.ball('head', (0.0118, 0.0045, 0.1330), (0.0036, 0.0062, 0.0062), k=0.001)
    half.ball('gillL', (0.0150, -0.0015, 0.0960), (0.0045, 0.0180, 0.0180), k=0.0016)
    c.extend(half).extend(half.mirrored())
    return c


def fish_plates():
    one = lambda n: {n: np.ones(11)}  # noqa: E731
    out = [
        Plate(leaf((0, 0.0255, 0.058), (0, 0.0520, 0.022), 0.040, (1, 0, 0), cup=0.0, most=0.35, blunt=0.2, foot=0.95), 0.0012, one('fore'), 'fin'),  # the spiny one
        Plate(leaf((0, 0.0235, -0.018), (0, 0.0400, -0.046), 0.026, (1, 0, 0), cup=0.0, most=0.3, blunt=0.2, foot=0.95), 0.0010, one('body'), 'fin'),
        Plate(leaf((0, -0.0230, -0.024), (0, -0.0390, -0.050), 0.026, (1, 0, 0), cup=0.0, most=0.3, blunt=0.2, foot=0.95), 0.0010, one('mid'), 'fin'),
    ]
    for i, z in enumerate((-0.070, -0.084, -0.098, -0.111)):  # the finlets
        for m in (1, -1):
            y = float(np.interp(z, [-0.120, -0.050], [0.0055, 0.0205]))
            out.append(Plate(leaf((0, m * y, z + 0.003), (0, m * (y + 0.0070), z - 0.009), 0.0070, (1, 0, 0), cup=0.0, most=0.3, blunt=0.3, rows=5, across=3), 0.0008, {'mid' if z > -0.088 else 'hind': np.ones(5)}, 'fin'))
    for m in (1, -1):  # the fork of the tail
        out.append(Plate(leaf((0, m * 0.0015, -0.128), (0, m * 0.0480, -0.1720), 0.0200, (1, 0, 0), bend=(0, m * 0.0020, 0.0060), cup=0.0, most=0.25, blunt=0.15, foot=0.60), 0.0016, one('tail'), 'tail'))
    fin = Plate(leaf((0.0190, -0.0010, 0.0680), (0.0330, -0.0120, 0.0260), 0.0170, (1, 0.2, 0.3), cup=0.15, most=0.4, blunt=0.3, foot=0.5), 0.0012, one('finL'), 'fin')
    low = Plate(leaf((0.0070, -0.0290, 0.0520), (0.0130, -0.0420, 0.0260), 0.0130, (1, 0.5, 0), cup=0.1, most=0.4, blunt=0.3, foot=0.5), 0.0012, one('fore'), 'fin')
    return out + [fin, fin.mirrored(), low, low.mirrored()]


SEA, GREEN, BAR, SILVER, WHITE = (0.105, 0.245, 0.275), (0.150, 0.330, 0.270), (0.030, 0.058, 0.070), (0.620, 0.660, 0.660), (0.800, 0.800, 0.770)


def fish_coat(s):
    x, y, z = s.p.T
    ax = np.abs(x)
    half = np.interp(z, [o[0] for o in OUT][::-1], [o[2] for o in OUT][::-1])
    h = y / np.maximum(half, 1e-4)  # -1 its belly, 1 its back
    grain = noise(s.p / 0.0016, 5)
    line = 0.16 + 0.16 * np.sin(z * 260 + 1.1 * np.sin(z * 90))  # the edge of the back, in waves
    back = ramp(line - 0.10, line + 0.10, h)
    rgb = mix(SEA, GREEN, ramp(0.35, 0.7, fbm(s.p / 0.030, 3)))
    bars = np.sin(z * 395 + 2.6 * np.sin(h * 3.0 + z * 40) + 1.5 * (fbm(s.p / 0.020, 9) - 0.5))
    rgb = mix(rgb, BAR, 0.92 * ramp(0.10, 0.45, bars) * ramp(0.118, 0.100, z))
    rgb = mix(rgb, np.array(SEA) * 0.62, ramp(0.100, 0.125, z))
    side = mix(SILVER, WHITE, ramp(-0.15, -0.75, h))
    side = mix(side, (0.560, 0.500, 0.560), 0.35 * ramp(0.40, 0.70, fbm(s.p / 0.024, 17)) * ramp(-0.6, 0.0, h))  # the rose that is in it
    rgb = mix(side, rgb, back)
    gill = np.abs(np.hypot(y + 0.0015, z - 0.0960) - 0.0185)
    rgb = mix(rgb, np.array(rgb) * 0.35, 0.8 * ramp(0.0022, 0.0006, gill) * ramp(0.100, 0.092, z))
    rgb = mix(rgb, (0.330, 0.130, 0.120), 0.85 * ramp(0.60, 0.25, s.ao) * s.on('jaw', 'head'))  # within its mouth
    fin = s.plate('fin', 'tail')
    rgb = mix(rgb, mix((0.240, 0.300, 0.290), (0.090, 0.120, 0.120), ramp(0.4, 1.0, s.st[:, 0])), fin)
    rgb = mix(rgb, np.asarray(rgb) * 0.6, 0.6 * fin * ramp(0.0, 0.5, np.sin(s.st[:, 1] * 46)))
    rgb = np.asarray(rgb) * (0.88 + 0.22 * grain)[:, None] * (0.72 + 0.28 * s.ao)[:, None]
    d = np.linalg.norm(np.stack([ax - 0.0135, y - 0.0045, z - 0.1330], 1), axis=1)
    mouth = np.abs(y + 0.0072 - 0.10 * (z - 0.128))
    rgb = mix(rgb, (0.050, 0.055, 0.055), 0.85 * ramp(0.0016, 0.0005, mouth) * ramp(0.128, 0.133, z))
    rgb = mix(rgb, (0.560, 0.545, 0.400), ramp(0.0066, 0.0058, d))
    return mix(rgb, (0.020, 0.022, 0.026), ramp(0.0043, 0.0037, d))


SWIM, LEAP, GASP = 22, 48, 264


def _swept(s, f, n, much, beats=1, bones=(('head', 0.28, 0.9), ('fore', 0.20, 0.5), ('mid', 0.55, -0.5), ('hind', 0.90, -1.1), ('tail', 1.25, -1.9)), axis=1):
    for name, share, late in bones:
        turn = [0.0, 0.0, 0.0]
        turn[axis] = much * share * np.sin(TAU * beats * f / n + late)
        s.add(name, turn)


def swim(f):
    s = Stance()
    _swept(s, f, SWIM, 21.0)
    s.add('at', (0.004 * np.sin(TAU * f / SWIM + 2.6), 0, 0)).add('body', (0, 3.0 * np.sin(TAU * f / SWIM + 1.2), 2.0 * np.sin(TAU * f / SWIM)))
    s.add('fin', (0, 16.0 + 6.0 * np.sin(TAU * f / SWIM), 0)).add('jaw', (4.0, 0, 0))
    return s


def leap(f):
    """Out of the water and over: it beats as hard as it can, and there is nothing to beat against."""
    s = Stance()
    u = f / LEAP
    hard = 30.0 * (1 - 0.40 * u)
    _swept(s, f, LEAP, hard, beats=3.0, bones=(('head', -0.62, 0.35), ('fore', -0.72, 0.2), ('mid', 0.80, 0.0), ('hind', 0.95, -0.35), ('tail', 1.20, -0.8)))  # (its two ends the one way: a bow, and the other way)
    s.add('fin', (0, 46.0 + 10.0 * np.sin(TAU * 5 * u), 0)).add('jaw', (20.0 * small.swing(u), 0, 0)).add('gill', (0, 16.0 * small.swing(u), 0))
    s.add('fore', (-7.0 * small.swing(u), 0, 0)).add('mid', (9.0 * small.swing(u), 0, 0))
    return s


def gasp(f):
    """On its side, and the belly a little up, in a hand's breadth of water. Its mouth goes, and its gill; and twice it slaps the stone, and lies as it lay."""
    s = Stance()
    u = f / GASP
    s.add('body', (0, 4.0 * wander(u, 0.3), -106.0)).add('at', (0, 0.0185, 0))
    breath = 0.5 - 0.5 * np.cos(TAU * 5 * u)
    s.add('jaw', (26.0 * breath ** 1.5, 0, 0)).add('gill', (0, 17.0 * (0.5 - 0.5 * np.cos(TAU * 5 * u - 0.9)), 0))
    s.add('tail', (0, 5.0 * np.sin(TAU * 2 * u), 0)).add('fin', (0, 22.0 + 15.0 * np.sin(TAU * 3 * u), 0))
    for at, hard in ((96, 1.0), (116, 0.7), (218, 0.5)):
        up = beat(f, at, 15) * hard
        fall = beat(f, at + 11, 12) * hard
        for name, k in (('head', -13), ('fore', -15), ('mid', 15), ('hind', 19), ('tail', 20)):  # bent up off the stone at both its ends, and thrown flat
            s.add(name, (0, k * (up * 1.25 - 0.6 * fall), 0))
        s.add('at', (0, 0.020 * fall, 0)).add('body', (0, 10.0 * up, 12.0 * fall))
    return s


def fish_clips(sk):
    return [small.solved(sk, 'swim', SWIM, lambda f: posed(sk, swim(f)), loop=True, stride=0.24), small.solved(sk, 'leap', LEAP, lambda f: posed(sk, leap(f))), small.solved(sk, 'gasp', GASP, lambda f: posed(sk, gasp(f)), loop=True)]


# ---- the dolphin ----

DOLPHIN = [('head', -0.01, 0.62), ('fore', 0.0, 0.30), ('body', 0.0, 0.0), ('mid', 0.0, -0.34), ('hind', 0.01, -0.66), ('tail', 0.02, -0.93)]
HULL = [(1.14, 0.030, 0.026, -0.075), (1.02, 0.046, 0.040, -0.070), (0.93, 0.088, 0.088, -0.045), (0.84, 0.130, 0.140, -0.020), (0.66, 0.172, 0.185, -0.005), (0.40, 0.212, 0.228, 0.0), (0.10, 0.222, 0.240, 0.0), (-0.20, 0.192, 0.216, 0.005), (-0.50, 0.128, 0.160, 0.010), (-0.78, 0.066, 0.100, 0.018), (-0.94, 0.034, 0.056, 0.022), (-1.02, 0.018, 0.022, 0.022)]


def dolphin_clay():
    c = Clay()
    spindle(c, HULL, DOLPHIN, 0.045, 0.09)
    c.ball('head', (0, 0.045, 0.86), (0.095, 0.085, 0.100), k=0.04)  # the melon of its brow
    return c


def dolphin_plates():
    one = lambda n: {n: np.ones(11)}  # noqa: E731
    fin = Plate(sail([(0, 0.200, 0.150), (0, 0.420, -0.020), (0, 0.455, -0.235)], [(0, 0.190, -0.185), (0, 0.235, -0.130), (0, 0.440, -0.250)]), 0.046, one('body'), 'fin')
    arm = Plate(sail([(0.140, -0.100, 0.470), (0.340, -0.210, 0.400), (0.430, -0.300, 0.140)], [(0.140, -0.120, 0.300), (0.270, -0.210, 0.270), (0.415, -0.298, 0.120)]), 0.040, one('armL'), 'arm')
    fluke = Plate(sail([(0.000, 0.022, -0.900), (0.200, 0.030, -0.960), (0.350, 0.020, -1.190)], [(0.000, 0.022, -1.105), (0.130, 0.022, -1.060), (0.340, 0.020, -1.205)]), 0.042, one('tail'), 'fluke')
    return [fin, arm, arm.mirrored(), fluke, fluke.mirrored()]


def dolphin_coat(s):
    x, y, z = s.p.T
    half = np.interp(z, [o[0] for o in HULL][::-1], [o[2] for o in HULL][::-1])
    mid = np.interp(z, [o[0] for o in HULL][::-1], [o[3] for o in HULL][::-1])
    h = (y - mid) / np.maximum(half, 1e-3) + 0.22 * (fbm(s.p / 0.25, 3) - 0.5)
    rgb = mix((0.075, 0.090, 0.105), (0.120, 0.140, 0.155), fbm(s.p / 0.12, 5))
    cape = 0.10 - 0.55 * np.exp(-((z - 0.05) / 0.28) ** 2)  # the dark comes down its side under the fin
    rgb = mix(mix((0.300, 0.325, 0.335), (0.480, 0.490, 0.480), ramp(-0.30, -0.80, h)), rgb, ramp(cape - 0.12, cape + 0.12, h))
    lines = ramp(0.030, 0.008, np.abs(fbm(s.p / (0.030, 0.030, 0.180), 11, 3) - 0.5))
    rgb = mix(rgb, (0.420, 0.440, 0.440), 0.28 * lines * ramp(0.50, 0.70, fbm(s.p / 0.3, 23)))  # the scars of others' teeth
    rgb = mix(rgb, (0.070, 0.082, 0.095), s.plate('fin', 'arm', 'fluke'))
    d = np.linalg.norm(np.stack([np.abs(x) - 0.118, y + 0.020, z - 0.790], 1), axis=1)
    rgb = mix(rgb, (0.035, 0.040, 0.046), ramp(0.060, 0.022, d))
    lip = np.abs(y + 0.073 - 0.02 * ramp(0.95, 0.80, z))
    rgb = mix(rgb, (0.045, 0.050, 0.055), 0.8 * ramp(0.010, 0.003, lip) * ramp(0.80, 0.86, z))
    return np.asarray(rgb) * (0.90 + 0.18 * noise(s.p / 0.012, 7))[:, None]


STROKE = 78


def stroke(f):
    s = Stance()
    _swept(s, f, STROKE, 11.0, bones=(('head', 0.30, 2.2), ('fore', 0.34, 1.6), ('mid', -0.75, 0.9), ('hind', -1.05, 0.3), ('tail', -1.75, -0.6)), axis=0)
    a = TAU * f / STROKE
    s.add('at', (0, 0.050 * np.sin(a + 0.5), 0)).add('body', (5.0 * np.sin(a + 2.2), 0, 2.0 * np.sin(a)))
    s.add('arm', (0, 0, 7.0 * np.sin(a + 1.0)))
    return s


def rides(f):
    """It holds its tail still, and goes on."""
    s = Stance()
    a = TAU * f / 180
    _swept(s, f, 180, 2.4, bones=(('mid', -0.7, 0.9), ('hind', -1.0, 0.3), ('tail', -1.6, -0.6)), axis=0)
    s.add('body', (0, 0, 5.0 * np.sin(a))).add('arm', (0, 0, 4.0 * np.sin(a + 1.0)))
    return s


def dolphin_clips(sk):
    return [small.solved(sk, 'swim', STROKE, lambda f: posed(sk, stroke(f)), loop=True, stride=2.6), small.solved(sk, 'glide', 180, lambda f: posed(sk, rides(f)), loop=True)]


def kind(name):
    side, over, three = (-1.57, 0.05), (-0.7, 0.9), (-0.7, 0.3)
    if name == 'dolphin':
        return Kind(size=1.0, placed=None, skeleton=lambda: chain(DOLPHIN, [('armL', 'fore', (0.160, -0.110, 0.400))]), weights=None, clips=dolphin_clips, limits=(5200, 2000, 560), grounded=False, height=0.5,
                    sheet=[('swim', 0, side), ('swim', 0, over), *[('swim', k * 13, side) for k in range(6)], ('swim', 20, three), ('glide', 0, three)],
                    made=lambda: Body(dolphin_clay(), dolphin_coat, plates=dolphin_plates(), step=0.016, base=9000, page=1024, soft=0.10, rounds=6, smooth=4, charts={n: 'hull' for n, _, _ in DOLPHIN}))
    return Kind(size=1.0, placed=None, skeleton=lambda: chain(FISH, MORE), weights=None, clips=fish_clips, limits=(3600, 1300, 380), grounded=False, height=0.07,
                sheet=[('swim', 0, side), ('swim', 0, over), ('swim', 5, (-3.14, 1.4)), ('swim', 11, (-3.14, 1.4)), *[('leap', k * 8, (-3.14, 1.4)) for k in range(6)], *[('gasp', k, (-0.9, 0.35)) for k in (0, 26, 100, 106, 112, 122)]],
                made=lambda: Body(fish_clay(), fish_coat, plates=fish_plates(), step=0.0024, base=7000, page=1024, soft=0.016, rounds=4, smooth=3, charts={n: 'hull' for n, _, _ in FISH} | {'jaw': 'hull', 'gillL': 'hull', 'gillR': 'hull'}, boost={'head': 1.5}))
