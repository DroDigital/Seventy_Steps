"""The waking world's horizon: the old towns of the Miskatonic and the shore, their steeples and gambrel roofs; Kingsport's crag and the house on it; the light on North Point; Devil Reef; what stands drowned off Innsmouth."""

from __future__ import annotations

import numpy as np

from flesh import Body, skin
from land import ground, places, smoothstep
from mesh import Mesh, join, occlude, turn
from noise import fbm_at, grid2
from registry import form
from stone import arcade, bent, box, cone, dome, drum, gabled, lathe, prism, step, tinted


def house(r, big=1.0, lit=60, old=0.5) -> Mesh:
    """A house of the old towns: gabled or gambrel, its ell, its chimneys, a little out of true."""
    w, d = r.uniform(8, 12) * big, r.uniform(11, 18) * big
    h, rise = r.uniform(6, 10) * big, r.uniform(5, 8) * big
    seed, tint = r.integers(0, 255), 128 + r.integers(-60, 50)
    look = dict(mat='wall', tint=tint, win=lit, seed=seed)
    parts = [gabled(w, h, d, rise, gambrel=r.random() < old, **look)]
    if r.random() < 0.45:
        parts.append(gabled(w * 0.7, h * 0.75, d * 0.7, rise * 0.7, **look).moved((w * 0.6, 0, 0), yaw=np.pi / 2))
    for _ in range(r.integers(1, 3)):
        parts.append(box(1.6, rise * 0.7 + 3, 1.6, mat='wall', tint=70).moved((r.uniform(-0.2, 0.2) * w, h + rise * 0.45, r.uniform(-0.35, 0.35) * d)))
    m = join(parts)
    sway = r.uniform(-0.05, 0.05, 2)
    m.pos[:, 0] += m.pos[:, 1] * sway[0]
    m.pos[:, 2] += m.pos[:, 1] * sway[1]
    return m


def steeple(height, wide=8.0, lit=40, seed=5, broken=False) -> Mesh:
    """A meeting-house: its nave, its tower stage on stage, its belfry open to the sky, its spire (or what is left of it) and vane."""
    w = wide
    look = dict(mat='wall', tint=150, win=lit, seed=seed)
    parts = [gabled(w * 2, w * 1.5, w * 3.6, w * 1.1, **look).moved((0, 0, -w * 2.2)), box(w, height * 0.42, w, **{**look, 'win': 0})]
    y = height * 0.42
    parts.append(box(w * 1.12, 1.2, w * 1.12, mat='wall', tint=170).moved((0, y, 0)))
    posts = [box(w * 0.16, w * 0.85, w * 0.16, mat='wall', tint=150).moved((sx * w * 0.36, y + 1.2, sz * w * 0.36)) for sx in (-1, 1) for sz in (-1, 1)]
    y += 1.2 + w * 0.85
    parts += posts + [box(w * 0.95, 1.0, w * 0.95, mat='wall', tint=170).moved((0, y, 0)), prism(8, w * 0.42, w * 0.38, w * 0.7, mat='wall', tint=150).moved((0, y + 1, 0))]
    y += 1 + w * 0.7
    rest = height - y
    if broken:
        parts.append(prism(8, w * 0.44, w * 0.24, rest * 0.42, mat='roof', tint=90).moved((0, y, 0), roll=0.06))
    else:
        parts += [lathe([(w * 0.46, 0), (w * 0.17, rest * 0.5), (0, rest * 0.93)], 8, 0, False, mat='roof', tint=110).moved((0, y, 0)), box(0.7, rest * 0.16, 0.7, mat='metal').moved((0, y + rest * 0.86, 0))]
    return join(parts)


def clump(r, n, wide) -> Mesh:
    """Trees standing together: a lumpy crown."""
    parts = []
    for _ in range(n):
        h = r.uniform(6, 13)
        m = lathe([(0.5, 0), (h * 0.42, h * 0.3), (h * 0.48, h * 0.55), (h * 0.3, h * 0.85), (0, h)], 7, r.uniform(0, 6), mat='wood', tint=128 + r.integers(-40, 40), seed=r.integers(0, 255))
        parts.append(m.moved((r.uniform(-wide, wide), -1, r.uniform(-wide, wide)), scale=(r.uniform(0.8, 1.3), 1, r.uniform(0.8, 1.3))))
    return join(parts)


def town(seed, wide, deep, houses, rise, lit=60, old=0.5, trees=26, water=0.0, extra=(), street=17.0) -> Mesh:
    """A town on its hill: `rise` metres of it at the middle, falling to the ground at its ends and to the water (`water`) before it; its houses in crooked rows."""
    r = np.random.default_rng(seed)
    noise = lambda x, z: float(grid2(np.array([[x]]), np.array([[z]]), 90.0, 2, seed)[0, 0])

    def lie(x, z):
        k = max(0.0, 1 - (x / (wide * 0.56)) ** 2) * (0.35 + 0.65 * smoothstep(deep * 0.55, -deep * 0.45, z))
        return float(k * (rise + 6 * noise(x, z)) + 1.5)
    parts = []
    rows = max(2, int(deep / street))
    each = houses / rows
    for i in range(rows):
        z = deep * 0.5 - (i + 0.5) * deep / rows
        for j in range(int(each)):
            x = -wide / 2 + wide * (j + r.uniform(0.15, 0.85)) / each
            if abs(x) / (wide / 2) > 1 - 0.35 * r.random():
                continue
            zz = z + r.uniform(-3, 3) + 7 * np.sin(x / 38 + seed + i)
            big = 1.0 + (0.35 if r.random() < 0.15 else 0) - 0.12 * (i == 0)
            parts.append(house(r, big, int(lit * r.uniform(0.2, 1.7)), old).moved((x, lie(x, zz) - 1.2, zz), yaw=r.choice([0, np.pi / 2]) + r.uniform(-0.25, 0.25)))
    for _ in range(trees):
        x, z = r.uniform(-0.55, 0.55) * wide, r.uniform(-0.6, 0.45) * deep
        parts.append(clump(r, 3, 7).moved((x, lie(x, z), z)))
    for at, m in extra:
        parts.append(m.moved((at[0], lie(*at) - 1, at[1])))
    x, z = places(wide * 1.35, deep * 1.7, 7)
    h = np.vectorize(lie)(x, z) * smoothstep(0, 0.12, 0.5 - np.abs(x) / (wide * 1.35)) * smoothstep(0, 0.1, 0.5 - np.abs(z) / (deep * 1.7)) - 3
    parts.append(ground(x, z, h, 7, 'turf', ao=np.ones_like(h)))
    return occlude(join(parts), 2.2, 34, 40)


@form('town_arkham')
def town_arkham():
    """'The changeless, legend-haunted city of Arkham, with its clustering gambrel roofs that sway and sag over attics where witches hid from the King's men', and the University on its rise."""
    step(9)
    hall = join([gabled(20, 16, 64, 12, mat='wall', tint=110, win=95, seed=3).moved((0, 0, 0), yaw=np.pi / 2), box(11, 40, 11, mat='wall', tint=110, win=50, seed=4), prism(4, 8.4, 1.0, 15, turn=np.pi / 4, mat='roof', tint=100).moved((0, 40, 0))])
    extra = [((-20, -38), hall), ((-96, 6), steeple(46, 8, seed=7)), ((70, -20), steeple(52, 8.5, seed=9)), ((126, 18), steeple(36, 7, seed=11))]
    return town(21, 330, 120, 100, 24, lit=68, old=0.75, extra=extra), {}


@form('town_innsmouth')
def town_innsmouth():
    """'A town of wide extent and dense construction, yet one with a portentous dearth of visible life... scarcely a wisp of smoke, and the three tall steeples loomed stark and unpainted against the seaward horizon. One of them was crumbling down at the top.'"""
    step(9)
    r = np.random.default_rng(4)
    wharf = join([box(5, 3, 46, mat='wood', tint=90).moved((q, -1, 78)) for q in (-90, -52, 10, 40, 96)] + [box(1.2, r.uniform(8, 15), 1.2, mat='wood').moved((r.uniform(-120, 120), -2, r.uniform(64, 100)), roll=r.uniform(-0.25, 0.25)) for _ in range(26)])
    extra = [((-74, -10), steeple(48, 8, lit=0, seed=2)), ((18, -26), steeple(56, 9, lit=0, seed=6)), ((92, 0), steeple(50, 8, lit=0, seed=8, broken=True)), ((0, 10), wharf)]
    return town(34, 340, 110, 104, 13, lit=20, old=0.85, trees=8, extra=extra), {}


@form('town_providence')
def town_providence():
    """'The marvellous... Colonial town on its hill: the dizzy streets, the Georgian steeples', and the dome of the State House, lit; and one black church on the far hill, no light in it."""
    step(9)
    state = join([box(70, 20, 26, mat='marble', tint=120, win=110, seed=3), arcade(30, 16, 5, 5, mat='marble', tint=130).moved((0, 0, 15)), drum(13, 12.5, 14, 24, mat='marble', win=100, seed=5).moved((0, 20, 0)), dome(13.5, 17, 24, mat='marble', tint=140, tip=9).moved((0, 34, 0))])
    state = join([state] + [join([drum(3.6, 3.4, 9, 12, mat='marble'), dome(3.8, 5, 12, mat='marble', tip=3).moved((0, 9, 0))]).moved((x, 20, z)) for x in (-24, 24) for z in (-6, 6)])
    black = tinted(steeple(62, 11, lit=0, seed=9), -0.9)
    extra = [((-46, -44), state), ((60, 4), steeple(64, 8.5, seed=4)), ((104, -26), steeple(48, 8, seed=8)), ((-132, -30), black)]
    return town(52, 380, 140, 124, 34, lit=88, old=0.4, extra=extra), {}


@form('hamlet')
def hamlet():
    """A village of the hills: a white steeple, a covered bridge's worth of houses, and the wood come down to its doors."""
    step(9)
    return town(77, 190, 80, 26, 12, lit=58, old=0.45, trees=70, extra=[((8, -16), steeple(38, 7, seed=3))]), {}


def bedded(m: Mesh, bed: float, out: float, seed: int) -> Mesh:
    """Rock as the sea and the frost leave it: every `bed` metres of it a ledge that stands `out` over what is worn away beneath, each bed cut across by joints of its own, so that it stands in blocks."""
    p, side = m.pos, m.nrm.copy()
    side[:, 1] = 0
    side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 0.25)
    dip = p[:, 1] + 0.1 * p[:, 0] + 9 * fbm_at(p, np.array([150.0, 90.0, 150.0]), 2, seed + 3)
    k = np.floor(dip / bed)
    f = dip / bed - k
    ledge = smoothstep(0.0, 0.16, f) * (0.45 + 0.55 * smoothstep(0.2, 1.0, f)) * (0.7 + 0.5 * np.sin(k * 2.4))
    at = (p[:, 0] * 0.8 + p[:, 2] * 0.6) + 31 * np.sin(k * 5.1)
    wide = 17 + 9 * np.sin(k * 3.7)
    g = at / wide - np.floor(at / wide)
    block = np.sin(np.floor(at / wide) * 7.7 + k * 3.1)
    joint = 1 - smoothstep(0.0, 0.1, np.minimum(g, 1 - g))
    m.pos = p + side * (out * (ledge - 0.6) + 0.55 * out * block - 0.9 * out * joint)[:, None]
    m.smooth()
    return m


def crag(seed, masses, cell=3.6, rough=9.0, lean=0.1) -> Mesh:
    """A headland going up terrace on terrace to a point that hangs over the sea: `masses` of (x, z, how high, how broad, how deep), each a bed of rock tilted up toward the sea and split by its own joints."""
    r = np.random.default_rng(seed)
    b = Body().using('rock', k=2.5)
    for x, z, h, w, d in masses:
        b.block((x, h / 2 - 24, z), (w / 2, h / 2 + 24, d / 2), turn(r.uniform(-0.45, 0.45), r.uniform(-0.03, 0.03), lean * r.uniform(0.4, 1.4)), round=1)
        for _ in range(3):  # what has split off it, standing lower against its foot
            a = r.uniform(-1.2, 1.2)
            hh = h * r.uniform(0.35, 0.86)
            b.block((x + r.uniform(-0.5, 0.45) * w, hh / 2 - 24, z + np.sign(a) * d * r.uniform(0.42, 0.6)), (w * r.uniform(0.12, 0.3), hh / 2 + 24, d * r.uniform(0.1, 0.24)), turn(a, r.uniform(-0.06, 0.06), lean * r.uniform(-0.5, 1.5)), round=1)
    m = skin(b, cell, rough=rough, grain=30, folds=0, seed=seed, reach=60, most=150000, floor=-14)
    m = bedded(m, 21, 7, seed)
    m.cover = np.clip((m.nrm[:, 1] - 0.72) * 1.6, 0, 0.5)
    return m


@form('kingsport_head', sides=(0, -50, 50, 180))
def kingsport_head():
    """'North of Kingsport the crags climb lofty and curious, terrace on terrace, till the northernmost hangs in the sky like a gray frozen wind-cloud. Alone it is, a bleak point jutting in limitless space', and on it the house, its small-paned window lit; the town in the crook of it, and the harbour's light."""
    step(8)
    r = np.random.default_rng(8)
    q = np.random.default_rng(17)
    at = np.linspace(-300, 128, 15)
    rock = crag(5, [(x, q.uniform(-14, 14) - 20 * (1 - t), 26 + 292 * t ** 1.45 * (1 + 0.1 * np.sin(5 * t * 6.28)), 62 - 16 * t + q.uniform(-10, 14), (210 - 128 * t) * q.uniform(0.85, 1.1)) for x, t in zip(at, np.linspace(0, 1, 15))])
    k = smoothstep(90, 320, rock.pos[:, 1]) * smoothstep(-40, 150, rock.pos[:, 0])
    rock.pos[:, 0] += 52 * k  # it hangs over the sea
    rock.mat[:, 0] = np.where((rock.nrm[:, 1] > 0.8) & (rock.pos[:, 1] < 200), 2, rock.mat[:, 0])
    ridge = rock.pos[(np.abs(rock.pos[:, 0] - 168) < 12) & (np.abs(rock.pos[:, 2]) < 14)]
    top = float(np.percentile(ridge[:, 1], 80))
    home = join([gabled(9, 6, 13, 9, over=1.2, mat='wall', tint=95, win=0, seed=1), box(2, 15, 2, mat='wall', tint=80).moved((-2, 0, -4))])
    pane = box(2.6, 2.6, 0.5, mat='glow').moved((0.8, 3.0, 6.9))
    pane2 = box(0.5, 2.4, 2.4, mat='glow').moved((4.7, 3.0, 1.0))
    high = join([home, pane, pane2]).moved((168, top - 4, 2), scale=1.7, yaw=0.15)
    homes = []
    for i in range(74):
        x, z = r.uniform(-345, -120), r.uniform(62, 176)
        y = max(1.5, 30 * smoothstep(176, 70, z) * smoothstep(-90, -210, x))
        homes.append(house(r, 0.95, int(80 * r.uniform(0.2, 1.7)), 0.6).moved((x, y - 1, z), yaw=r.choice([0, np.pi / 2]) + r.uniform(-0.3, 0.3)))
    church = steeple(46, 7.5, seed=5).moved((-236, 27, 92))
    x, z = places(420, 260, 8)
    h = 32 * smoothstep(180, 60, z + 60) * smoothstep(-20, -190, x - 10) * smoothstep(-210, -170, x) - 3
    quay = join([box(150, 5, 7, mat='rock').moved((-60, -2, 196), yaw=0.2)])
    light = join([drum(4.2, 2.8, 22, 12, mat='wall', tint=190), drum(3.2, 3.2, 4, 12, mat='glow').moved((0, 22, 0)), cone(3.8, 4, 12, mat='roof').moved((0, 26, 0))]).moved((10, 2, 184))
    lamp = (10.0, 26.0, 184.0)
    m = join([rock, high, *homes, church, ground(x - 130, z + 60, h, 8, 'turf', ao=np.ones_like(h)), quay, light])
    own = m.ao.copy()
    occlude(m, 3.0, 40, 40)
    m.ao = np.minimum(m.ao, 0.35 + 0.65 * own)
    return m, {'marks': [{'name': 'lamp', 'bone': 0, 'at': lamp, 'size': 3}, {'name': 'window', 'bone': 0, 'at': (169.4, top + 1, 13.7), 'size': 4}]}


@form('lighthouse')
def lighthouse():
    """'I am Basil Elton, keeper of the North Point light that my father and grandfather kept before me. Far from the shore stands the gray lighthouse, above sunken slimy rocks that are seen when the tide is low.'"""
    step(6)
    b = Body().using('wet', k=9)
    r = np.random.default_rng(3)
    for i in range(15):
        a, q = r.uniform(0, 6.28), r.uniform(8, 52)
        b.block((np.sin(a) * q * 1.6, r.uniform(-9, 1) - q * 0.06, np.cos(a) * q), (r.uniform(7, 17), r.uniform(5, 11), r.uniform(7, 14)), turn(r.uniform(0, 3), r.uniform(-0.3, 0.3), r.uniform(-0.3, 0.3)), round=3)
    b.using('rock').drum((0, -12, 0), (0, 9, 0), 19, 15)
    rock = skin(b, 1.6, rough=3.0, grain=14, folds=2.0, seed=4, reach=24, most=26000, floor=-9)
    tower = join([lathe([(8.6, 0), (6.4, 16), (5.2, 34), (4.7, 48)], 20, mat='wall', tint=150, win=0), drum(7.2, 7.2, 1.4, 20, mat='wall', tint=120).moved((0, 48, 0)), drum(3.7, 3.7, 6, 12, mat='glow').moved((0, 49.4, 0)), lathe([(4.6, 0), (3.2, 2.6), (0, 4.4)], 12, mat='roof').moved((0, 55.4, 0)), box(0.5, 5, 0.5, mat='metal').moved((0, 59, 0))])
    rails = join([box(0.35, 2.2, 0.35, mat='metal').moved((np.sin(a) * 6.8, 49.4, np.cos(a) * 6.8)) for a in np.linspace(0, 6.28, 15)[:-1]])
    keep = gabled(9, 6, 15, 5, mat='wall', tint=140, win=150, seed=9).moved((13, 6.5, -2), yaw=0.5)
    m = join([rock, join([tower, rails]).moved((0, 8, 0)), keep])
    own = m.ao.copy()
    occlude(m, 1.4, 18, 40)
    m.ao = np.minimum(m.ao, 0.3 + 0.7 * own)
    return m, {'marks': [{'name': 'lamp', 'bone': 0, 'at': (0.0, 60.6, 0.0), 'size': 4}]}


@form('devil_reef')
def devil_reef():
    """'Far out beyond the breakwater was a long, black line scarcely rising above the water yet carrying a suggestion of odd latent malignancy': a mile of it, its caves, and what was set up on it."""
    b = Body().using('basalt', k=7)
    r = np.random.default_rng(12)
    for i in range(64):
        x = -260 + 520 * i / 63 + r.uniform(-6, 6)
        k = max(0.0, 1 - abs(x / 262) ** 2.0)
        h = r.uniform(1.5, 9) * (0.25 + k)
        b.block((x, h * 0.5 - 6, 16 * np.sin(x / 70) + r.uniform(-9, 9)), (r.uniform(4, 13), h * 0.5 + 6, r.uniform(5, 15)), turn(r.uniform(0, 3), r.uniform(-0.3, 0.3), r.uniform(-0.55, 0.55)), round=1)
    for i in range(34):  # its needles, all leaning the one way, in clusters
        x = (-150, -60, 24, 110, 180)[i % 5] + r.normal(0, 17)
        h = r.uniform(9, 30) * (1 - abs(x) / 420)
        z = r.uniform(-9, 9)
        b.limb((x, -4, z), (x + h * 0.42, h, z + r.uniform(-3, 3)), r.uniform(3, 6), 0.5, k=3)
    for i in range(8):
        x = r.uniform(-200, 200)
        b.orb((x, r.uniform(-1, 3), 24 + r.uniform(-4, 8)), (r.uniform(5, 10), r.uniform(4, 7), 14), op=1, k=3)
    rock = skin(b, 1.9, rough=1.8, grain=11, folds=1.6, seed=8, reach=22, most=60000, floor=-9)
    rock.mat[:, 0] = np.where(rock.pos[:, 1] < 2.5, 12, rock.mat[:, 0])
    step(6)
    light = join([lathe([(5, 0), (3.4, 20)], 8, smooth=False, mat='basalt'), drum(3.2, 3.2, 3.4, 8, mat='glow').moved((0, 20, 0)), prism(4, 4.4, 0.6, 4.6, mat='basalt').moved((0, 23.4, 0))]).moved((14, 7, 2))
    m = join([rock, light])
    return m, {'marks': [{'name': 'lamp', 'bone': 0, 'at': (14.0, 29.0, 2.0), 'size': 3}]}


@form('drowned_steeples')
def drowned_steeples():
    """What stands off Innsmouth's shore from the water that took the lower streets: spires aslant, a roof's ridge, a belfry the tide goes through; and a few of its panes lit from under."""
    step(7)
    r = np.random.default_rng(6)
    parts = []
    for x, z, h, lean, yaw, broken in ((-120, 0, 58, 0.16, 0.3, False), (-34, -30, 72, -0.1, -0.2, False), (46, 10, 50, 0.24, 0.8, True), (118, -34, 64, -0.17, 0.1, False)):
        parts.append(steeple(h, 9, lit=0, seed=int(h), broken=broken).moved((x, -h * 0.36, z), yaw=yaw, roll=lean, pitch=lean * 0.4))
    for _ in range(22):
        parts.append(house(r, 1.1, 0 if r.random() < 0.75 else 120, 0.8).moved((r.uniform(-170, 170), r.uniform(-12, -7), r.uniform(-60, 50)), yaw=r.uniform(0, 3), roll=r.uniform(-0.25, 0.25), pitch=r.uniform(-0.1, 0.1)))
    m = occlude(join(parts), 2.2, 30, 40)
    m.mat[:, 1] = np.clip(m.mat[:, 1] - 45, 0, 255)
    m.cover = np.clip((9 - m.pos[:, 1]) / 22, 0, 0)
    return m, {}
