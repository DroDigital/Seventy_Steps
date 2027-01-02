"""The far cities: the Great Race's and what is older; the domed blue-litten ones; Celephaïs, Serannian, the onyx castle on Kadath; Yuggoth's terraces; the city that stands in the air over the mountains."""

from __future__ import annotations

import numpy as np

from flesh import CUT, Body, skin
from land import ground, places, slopes, smoothstep, snowed
from mesh import Mesh, evened, join, occlude, turn
from noise import grid2
from registry import form
from stone import arcade, arched, bent, box, cone, dome, drum, lathe, merlons, prism, ringed, step


def lowest(own, m, least=0.35):
    """The masonry's hollows laid over what a sculpted part already had."""
    m.ao = np.minimum(m.ao, least + (1 - least) * own)
    return m


# ---------------------------------------------------------------- Pnakotus

def tree_fern(t, r) -> Mesh:
    """One of the gardens' on its roofs: 'great tree-ferns': a stem, and its fronds fallen all about."""
    return join([lathe([(t * 0.045, 0), (t * 0.03, t * 0.72)], 4, mat='wood', tint=100), lathe([(0, 0.1), (0.55, 0.02), (1, -0.42), (0.5, -0.02), (0, 0.16)], 9, r.uniform(0, 6), mat='wood', tint=r.integers(104, 130)).moved(scale=t * 0.46).moved((0, t * 0.74, 0))])


def race_tower(r, w, h, seed) -> Mesh:
    """'Few were less than five hundred feet square or a thousand feet high... flat roofs with scalloped parapets; terraces, gardens on them; colossal round-arched windows.'"""
    look = dict(mat='basalt', tint=128 + r.integers(-26, 26), seed=seed, win=r.integers(2, 12))
    parts, y, a, b = [], 0.0, w, w * r.uniform(0.6, 0.8)
    n = r.integers(2, 4)
    shares = [1] if h < w * 0.9 else [0.62, 0.38] if n == 2 else [0.5, 0.3, 0.2]
    for i, share in enumerate(shares):
        k = h * share
        parts.append(box(a, k, b, top=0.97, **look).moved((0, y, 0)))
        ranks = max(1, int(round(k / 110)))
        for q in range(ranks):  # its windows, rank over rank, each as high as a house
            parts.append(arcade(a * 0.95, k / ranks * 0.82, 16, max(3, int(a / 34)), share=0.56, spring=0.62, **{**look, 'win': 0}).moved((0, y + k / ranks * q + 2, b / 2 + 5)))
        parts.append(box(a * 1.03, 9, b * 1.03, mat='basalt', tint=150).moved((0, y + k - 4, 0)))
        parts.append(merlons(a * 1.02, b * 1.02, 11, 0.8, mat='basalt', tint=look['tint']).moved((0, y + k + 4, 0)))
        for _ in range(int(r.integers(2, 7))):
            parts.append(tree_fern(r.uniform(24, 44), r).moved((r.choice((-1, 1)) * r.uniform(0.3, 0.46) * a, y + k, r.uniform(0.1, 0.42) * b)))
        y += k
        a, b = a * r.uniform(0.6, 0.76), b * r.uniform(0.66, 0.8)
    return join(parts)


@form('yith', sides=(0, -35))
def yith():
    """The city of the Great Race as it was before the cones went on, the desert giving it back for a night: leagues of giant buildings each in its garden, rank behind rank, with roads two hundred feet wide between."""
    step(60)
    r = np.random.default_rng(44)
    parts = []
    for row, (z, low, high) in enumerate(((300, 70, 150), (90, 150, 290), (-150, 230, 430), (-400, 330, 560))):
        x = -1120 + r.uniform(0, 90)
        while x < 1100:
            w = r.uniform(130, 220)
            k = 1 - 0.5 * (abs(x + 60) / 1150) ** 1.8
            parts.append(race_tower(r, w, r.uniform(low, high) * k, int(r.integers(0, 255))).moved((x + w / 2, -6, z + r.uniform(-30, 30)), yaw=r.uniform(-0.05, 0.05)))
            x += w + r.uniform(60, 120)
    # the roads that go from roof to roof, high over the others
    for x0, x1, y, z in ((-420, -130, 210, -60), (180, 520, 250, -270)):
        parts.append(arcade(x1 - x0, 40, 26, 4, share=0.78, spring=0.2, mat='basalt', tint=130).moved(((x0 + x1) / 2, y, z)))
    return evened(occlude(join(parts), 12, 150, 40), 15, 0.3)


@form('elder_basalt', sides=(0, -35))
def elder_basalt():
    """'Dark, windowless cylindrical towers of basalt masonry, tapering slightly toward their battlemented tops, that climbed far above any others... and around them an aura of menace and concentrated fear, like that bred by the sealed trap-doors.' They were not made by the Great Race."""
    step(26)
    r = np.random.default_rng(9)
    parts = []
    for x, z, h, w in ((-250, 0, 430, 50), (-70, -90, 690, 68), (130, 20, 540, 56), (330, -110, 590, 58), (-420, -120, 330, 46), (20, 120, 210, 44)):
        broken = r.random() < 0.34
        t = drum(w, w * 0.78, h, 26, mat='basalt', tint=70, seed=3)
        teeth = join([box(8, r.uniform(8, 14), 8, mat='basalt', tint=60).moved((np.sin(a) * w * 0.74, h, np.cos(a) * w * 0.74), yaw=a) for a in np.linspace(0, 6.283, 25)[:-1] if not (broken and 1.0 < a < 3.6)])
        ribs = join([lathe([(w * (1 - 0.22 * q / 7) + 2.5, h * q / 7), (w * (1 - 0.22 * q / 7) + 2.5, h * q / 7 + 9)], 26, mat='basalt', tint=50) for q in range(1, 7)])
        parts.append(join([t, teeth, ribs]).moved((x, -6, z), roll=r.uniform(-0.025, 0.025)))
    x, z = places(1000, 420, 14)
    h = 34 * np.maximum(0, grid2(x, z, 160.0, 4, 6)) + 22 * np.exp(-((x / 330) ** 2 + (z / 120) ** 2)) - 3
    parts.append(ground(x, z, h * smoothstep(0, 0.15, 0.5 - np.abs(x / 1000)) - 2, 14, 'sand', ao=np.ones_like(h)))
    return occlude(join(parts), 9, 150, 40)


@form('dunes', sides=(0,))
def dunes():
    """The Great Sandy Desert's: long backs with sharp crests, and blocks of the old masonry standing out of them."""
    from stone import step
    step(7)
    x, z = places(2300, 520, 10)
    r = np.random.default_rng(3)
    wx = x + 80 * grid2(x, z, 300.0, 3, 1)
    t = (wx * 0.55 + z * 1.1) / 190 + 1.2 * grid2(x, z, 420.0, 2, 2)
    f = t - np.floor(t)
    saw = np.where(f < 0.72, f / 0.72, (1 - f) / 0.28)
    h = (saw ** 1.3) * (30 + 46 * np.clip(0.5 + grid2(x, z, 360.0, 3, 4), 0, 1)) * smoothstep(0, 0.14, 0.5 - np.abs(x / 2300)) * smoothstep(0, 0.2, 0.5 - np.abs(z / 520))
    parts = [ground(x, z, h - 4, 10, 'sand')]
    for _ in range(34):
        i, j = r.integers(6, x.shape[0] - 6), r.integers(6, x.shape[1] - 6)
        w = r.uniform(12, 34)
        parts.append(box(w, w * r.uniform(0.6, 1.8), w * 0.8, mat='basalt', tint=100).moved((x[i, j], h[i, j] - w * 0.5, z[i, j]), yaw=r.uniform(0, 3), roll=r.uniform(-0.4, 0.4), pitch=r.uniform(-0.3, 0.3)))
    return join(parts)


# ---------------------------------------------------------------- K'n-yan

@form('tsath', sides=(0, -35))
def tsath():
    """'The gold-spired bulk of Tsath... pinnacles that glittered in the blue radiance, tier upon tier, a truncate mountain of towers', on its plain under the earth."""
    step(18)
    r = np.random.default_rng(15)
    parts = []
    tiers = ((372, 0, 74, 20), (300, 74, 150, 16), (226, 150, 232, 13), (154, 232, 318, 10), (88, 318, 392, 7))
    for ring, (rad, low, top, n) in enumerate(tiers):
        h = top - low
        # a wall leaning in, its foot and its walk standing out from it; and stout towers grown into it, no two of a height
        parts.append(lathe([(rad + 10, -6), (rad + 8, h * 0.1), (rad, h * 0.12), (rad - 15, h * 0.9), (rad - 9, h * 0.92), (rad - 9, h), (rad - 80, h + 2)], 32, mat='wall', tint=104, win=46, seed=ring * 20).moved((0, low, 0), scale=(1.28, 1, 0.8)))
        for i in range(n):
            a = 6.283 * (i + 0.5 + r.uniform(-0.2, 0.2)) / n
            w = r.uniform(17, 26) * (1 - 0.06 * ring)
            t = h * r.uniform(1.1, 1.55)
            body = [prism(8, w * 1.1, w * 0.9, t, mat='wall', tint=118 + r.integers(0, 30), win=70, seed=int(r.integers(0, 255))), drum(w * 1.04, w * 1.0, 5, 8, mat='wall', tint=150).moved((0, t, 0))]
            if r.random() < 0.55:
                body.append(dome(w * 0.86, w * 1.0, 14, onion=0.12, tip=w * 1.1, mat='metal').moved((0, t + 5, 0)))
            else:
                body.append(lathe([(w * 0.92, 0), (w * 0.4, w * 1.1), (w * 0.14, w * 2.1), (0, w * 3.1)], 8, smooth=False, mat='metal').moved((0, t + 5, 0)))
            parts.append(join(body).moved((np.sin(a) * (rad - 10) * 1.28, low - 2, np.cos(a) * (rad - 10) * 0.8), yaw=a))
    top = tiers[-1][2]
    for dx, dz, w, t, spire in ((0, 0, 46, 52, 150), (-62, 16, 25, 30, 84), (64, 10, 27, 36, 92), (-28, 34, 20, 20, 60), (34, 36, 20, 24, 64)):  # and on the head of it the gold
        parts.append(join([prism(8, w, w * 0.86, t, mat='wall', tint=130, win=120, seed=int(w)), lathe([(w * 0.95, 0), (w * 0.9, spire * 0.06), (w * 0.52, spire * 0.3), (w * 0.2, spire * 0.64), (0, spire)], 8, smooth=False, mat='metal').moved((0, t, 0))]).moved((dx, top, dz)))
    for x in (-540, 540):  # the two idols by its gate
        parts.append(join([box(60, 40, 60, mat='wall', tint=90), box(38, 120, 34, top=0.7, mat='metal').moved((0, 40, 0)), dome(24, 30, 14, mat='metal').moved((0, 158, 0))]).moved((x, -4, 90)))
    return occlude(join(parts), 7, 110, 40)


@form('columns', sides=(0,))
def columns():
    """What holds the roof of the world under the world: stone gone down to meet stone, a mile of it, out of the blue murk into the blue murk."""
    b = Body().using('rock', 0, 50)
    r = np.random.default_rng(27)
    for x, z, w in ((-690, -40, 62), (-330, -140, 88), (210, -30, 54), (520, -160, 104), (850, 0, 60)):
        lean = r.uniform(-30, 30)
        b.chain([(x, -40, z), (x + lean, 170, z), (x + lean * 0.4, 520, z), (x, 860, z)], [w * 2.3, w * 0.9, w * 0.8, w * 1.9], 10)
        for _ in range(5):
            a, t = r.uniform(0, 6.28), r.uniform(0.2, 0.6)
            q = w * r.uniform(1.6, 3.4)
            b.limb((x + np.sin(a) * q, -40, z + np.cos(a) * q * 0.7), (x + np.sin(a) * q * 0.96, r.uniform(60, 240), z + np.cos(a) * q * 0.7), w * t, 4)
            b.limb((x + np.sin(a) * q, 900, z + np.cos(a) * q * 0.7), (x + np.sin(a) * q * 0.96, 900 - r.uniform(110, 330), z + np.cos(a) * q * 0.7), w * t * 1.3, 4)
    b.block((0, 960, 0), (1400, 130, 700), op=CUT, k=20)  # (the roof is lost in the murk long before)
    return skin(b, 11, rough=16, grain=90, folds=16, seed=8, reach=140, most=70000, floor=-14, tint=0.4)


@form('cavern_floor', sides=(0,))
def cavern_floor():
    """The plain under the earth, 'blue-litten K'n-yan', out to where its roof comes down to it: low swells of rock, the old roads' causeways over them, here and there a stump of stone that grew up from the floor."""
    x, z = places(5200, 2700, 26)
    h = 9 * grid2(x, z, 520.0, 4, 31) + 4 * grid2(x, z, 120.0, 3, 32) - 3
    near = smoothstep(-1350, -900, -z)  # (toward its realm it lies low, and comes up to whoever looks as he goes out on it)
    h = h * (0.35 + 0.65 * near) - 7 * (1 - near)
    r = np.random.default_rng(33)
    for _ in range(46):
        px, pz = r.uniform(-2300, 2300), r.uniform(-1200, 900)
        t = r.uniform(9, 46)
        h = np.maximum(h, t * np.clip(1 - np.hypot(x - px, z - pz) / (t * r.uniform(0.9, 1.7)), 0, 1) ** 0.8 - 3)
    return ground(x, z, h, 26, 'rock', tint=0.3 * grid2(x, z, 260.0, 3, 34), under=-40)


# ---------------------------------------------------------------- the Dreamlands

def minaret(h, w, seed, lit=60) -> Mesh:
    return join([prism(8, w, w * 0.72, h * 0.5, mat='marble', tint=135, win=lit, seed=seed), lathe([(w * 0.74, h * 0.5), (w * 1.25, h * 0.54), (w * 1.25, h * 0.57), (w * 0.62, h * 0.575)], 12, mat='marble', tint=150), prism(8, w * 0.6, w * 0.48, h * 0.24, mat='marble', tint=135, win=lit, seed=seed + 9).moved((0, h * 0.57, 0)),
                 lathe([(w * 0.5, h * 0.81), (w * 0.86, h * 0.83), (w * 0.86, h * 0.845), (w * 0.4, h * 0.85)], 12, mat='marble', tint=150), dome(w * 0.5, w * 1.1, 14, onion=0.35, tip=w * 0.9, mat='roof', tint=140).moved((0, h * 0.85, 0))])


def palace(w, h, d, seed, cap='roof') -> Mesh:
    p = [box(w, h, d, mat='marble', tint=120, win=95, seed=seed), arcade(w * 0.94, h * 0.6, 5, max(3, int(w / 13)), share=0.6, spring=0.55, pointed=True, mat='marble', tint=140).moved((0, 0, d / 2 + 2)), merlons(w, d, 3.4, 0.8, mat='marble', tint=150).moved((0, h, 0))]
    p.append(drum(w * 0.24, w * 0.23, h * 0.34, 20, mat='marble', win=110, seed=seed + 3).moved((0, h, 0)))
    p.append(dome(w * 0.25, w * 0.34, 24, onion=0.24, tip=w * 0.16, mat=cap, tint=130).moved((0, h * 1.34, 0)))
    for e in (-1, 1):
        for g in (-1, 1):
            p.append(join([drum(w * 0.07, w * 0.065, h * 0.22, 10, mat='marble'), dome(w * 0.08, w * 0.12, 12, onion=0.3, tip=w * 0.06, mat=cap).moved((0, h * 0.22, 0))]).moved((e * w * 0.4, h, g * d * 0.38)))
    return join(p)


@form('celephais', sides=(0, -35))
def celephais():
    """'The glittering minarets of the splendid city, and the untarnished marble walls with their bronze statues... down to the great stone bridge by the Naraxa, the harbour, and the galleys from far places over the sea; and the snowy peak overlooking the sea, its lower slopes green with swaying trees.'"""
    step(10)
    r = np.random.default_rng(66)
    parts = []

    def lie(x, z):
        return 6 + 74 * smoothstep(150, -190, z) * (1 - 0.5 * min(1, (x / 420) ** 2))
    # the wall on the water, its gate and its towers
    parts.append(arcade(760, 26, 9, 24, share=0.4, spring=0.4, mat='marble', tint=135).moved((0, 0, 156)))
    for x in range(-380, 381, 95):
        parts.append(join([drum(13, 11.5, 44, 14, mat='marble', tint=140, win=50, seed=x % 200), merlons(18, 18, 3.4, 0.8, mat='marble').moved((0, 44, 0)), dome(9.5, 14, 14, onion=0.3, tip=9, mat='roof').moved((0, 44, 0))]).moved((x, -2, 158)))
    for _ in range(170):
        x, z = r.uniform(-370, 370), r.uniform(-190, 138)
        if abs(x) < 15 or r.random() < 0.3 * (abs(x) / 370):
            continue
        w, d, h = r.uniform(12, 26), r.uniform(12, 24), r.uniform(9, 26)
        look = dict(mat='marble', tint=125 + r.integers(-30, 30), win=int(95 * r.uniform(0.2, 1.6)), seed=int(r.integers(0, 255)))
        m = [box(w, h, d, **look)]
        k = r.random()
        if k < 0.3:
            m.append(dome(min(w, d) * 0.42, min(w, d) * 0.5, 14, onion=0.2, tip=4, mat='roof', tint=int(r.integers(90, 170))).moved((0, h, 0)))
        elif k < 0.6:
            m.append(box(w * 0.6, h * 0.5, d * 0.6, **look).moved((0, h, 0)))
        elif k < 0.75:
            m.append(prism(4, w * 0.76, 0.3, w * 0.5, turn=np.pi / 4, mat='roof', tint=120).moved((0, h, 0)))
        parts.append(join(m).moved((x, lie(x, z) - 6, z)))
    for x, z, h, w in ((-250, -20, 120, 7), (-168, -112, 150, 8), (-60, -160, 186, 9.5), (62, -160, 186, 9.5), (176, -96, 146, 8), (262, -6, 118, 7), (-320, 70, 84, 6), (330, 60, 86, 6), (-104, 60, 104, 6.5), (112, 66, 108, 6.5)):
        parts.append(minaret(h, w, int(h + x) % 255).moved((x, lie(x, z) - 6, z)))
    parts.append(palace(120, 46, 60, 4).moved((0, lie(0, -160) - 4, -170)))  # the rose-crystal Palace of the Seventy Delights
    parts.append(palace(64, 30, 40, 9).moved((-196, lie(-196, -60) - 4, -62)))
    parts.append(palace(70, 32, 44, 14).moved((206, lie(206, -44) - 4, -50)))  # the turquoise temple of Nath-Horthath
    # the harbour: two moles, the galleys' masts, the bridge
    for e in (-1, 1):
        parts.append(box(150, 7, 9, mat='marble', tint=110).moved((e * 150, -3, 220), yaw=e * 0.5))
    parts.append(join([drum(6, 4.4, 40, 14, mat='marble'), drum(4.6, 4.6, 6, 12, mat='glow').moved((0, 40, 0)), dome(5.4, 8, 12, mat='metal', tip=5).moved((0, 46, 0))]).moved((86, 2, 258)))
    for _ in range(14):
        x, z = r.uniform(-120, 120), r.uniform(186, 236)
        t = r.uniform(17, 27)
        parts += [box(5, 5, 20, top=(1.2, 1.25), mat='wood', tint=150).moved((x, -2, z), yaw=r.uniform(-0.6, 0.6)), box(0.8, t, 0.8, mat='wood').moved((x, 2, z)), box(12, 0.7, 0.7, mat='wood').moved((x, t * 0.8, z), yaw=r.uniform(-0.6, 0.6))]
    x, z = places(860, 520, 14)
    lay = np.vectorize(lie)(x, z) * smoothstep(0, 0.1, 0.5 - np.abs(x / 860)) * smoothstep(0, 0.08, 0.5 - np.abs((z - 40) / 520) + 0.05) * (z < 152) - 6
    parts.append(ground(x, z, lay, 14, 'turf', ao=np.ones_like(lay)))
    return occlude(join(parts), 4.4, 70, 40), {'marks': [{'name': 'lamp', 'bone': 0, 'at': (86.0, 45.0, 258.0), 'size': 3}]}


@form('serannian', sides=(0, -40))
def serannian():
    """'Serannian, the pink marble city of the clouds, which is built on that ethereal coast where the west wind flows into the sky.' The cloud it stands in is the game's (data/skylines.ts: `heaped`)."""
    step(10)
    r = np.random.default_rng(70)
    parts = []
    for _ in range(80):
        a, q = r.uniform(0, 6.28), r.uniform(0, 1) ** 0.6
        x, z = np.sin(a) * q * 210, np.cos(a) * q * 66
        h = r.uniform(12, 34) * (1.5 - q)
        w = r.uniform(11, 22)
        p = [box(w, h, w * 0.9, mat='marble', tint=130, win=110, seed=int(r.integers(0, 255)))]
        if r.random() < 0.55:
            p.append(dome(w * 0.42, w * 0.6, 14, onion=0.28, tip=5, mat='roof').moved((0, h, 0)))
        parts.append(join(p).moved((x, -12, z)))
    for x, z, h, w in ((0, -20, 210, 11), (-62, 10, 150, 8), (66, 6, 160, 8.5), (-128, -8, 112, 7), (134, -4, 116, 7), (-196, 6, 78, 5.5), (198, 4, 82, 5.5), (-30, 34, 118, 6), (34, 36, 112, 6)):
        parts.append(minaret(h, w, int(h), 100).moved((x, -12, z)))
    parts.append(palace(84, 40, 44, 6).moved((0, -8, 22)))
    return occlude(join(parts), 4, 60, 40)


def onyx(w, h, seed, windows=6) -> Mesh:
    """One tower of the castle on Kadath: buttressed, set back, crowned with its own turrets."""
    look = dict(mat='basalt', tint=110, win=windows, seed=seed)
    p = [prism(8, w, w * 0.86, h * 0.56, **look), prism(8, w * 0.96, w * 0.96, h * 0.03, mat='basalt', tint=150).moved((0, h * 0.56, 0)), prism(8, w * 0.7, w * 0.58, h * 0.24, **look).moved((0, h * 0.59, 0)), lathe([(w * 0.66, h * 0.83), (w * 0.2, h * 0.95), (0, h * 1.12)], 8, smooth=False, mat='basalt', tint=130)]
    for i in range(8):
        a = i * np.pi / 4 + np.pi / 8
        p.append(box(w * 0.13, h * 0.5, w * 0.34, top=(0.6, 0.3), mat='basalt', tint=100).moved((np.sin(a) * w * 0.96, 0, np.cos(a) * w * 0.96), yaw=a))
        if i % 2 == 0:
            p.append(join([prism(6, w * 0.15, w * 0.15, h * 0.13, mat='basalt', tint=130), cone(w * 0.19, h * 0.13, 6, True, mat='basalt', tint=150).moved((0, h * 0.13, 0))]).moved((np.sin(a) * w * 0.78, h * 0.55, np.cos(a) * w * 0.78)))
    return join(p)


@form('kadath', sides=(0, -35))
def kadath():
    """'It was a mountain above all imagining... topping the highest, and crowned with the onyx castle: horrible and majestic; domes and towers in cyclopean clusters, terraced, limned jetty against the stars; and in the topmost tower one lit window, and over it a pshent of unrecognised stars.'"""
    from forms.ranges import horns
    x, z, h, c = horns(1700, 1000, 8.0, [(0.0, -0.02, 700, 1.0), (-0.12, 0.05, 420, 0.95), (0.13, 0.04, 460, 0.9), (-0.27, 0.0, 330, 1.0), (0.28, -0.04, 360, 1.0), (-0.06, 0.17, 260, 0.9), (0.08, 0.19, 230, 0.9), (0.4, 0.05, 230, 0.9), (-0.4, 0.05, 220, 0.9)], 23, rough=18, sharp=1.05)
    top = 560.0
    d = np.hypot(x + 4, (z + 24) * 1.25)
    h = np.where(d < 190, np.minimum(h, top - smoothstep(110, 190, d) * 40), h)
    h = np.maximum(h, top - np.clip((d - 118) * 2.6, 0, None) - 6)
    cover = snowed(h, c, 90, 160, 0.42, 5, x, z)
    parts = [ground(x, z, h - 4, c, 'rock', cover, tint=0.4 * grid2(x, z, 200.0, 3, 9))]
    step(12)
    keep = []
    for i, (px, pz, t, w) in enumerate(((0, -14, 330, 34), (-46, 4, 236, 24), (48, 0, 250, 24), (-84, 20, 168, 19), (88, 18, 176, 19), (-22, 40, 178, 17), (26, 42, 166, 17), (-116, 34, 112, 14), (118, 32, 118, 14), (0, 66, 120, 14), (-58, 58, 110, 12), (60, 58, 114, 12))):
        keep.append(onyx(w, t, 30 + i * 9, 5).moved((px, 0, pz)))
    for px, pz, w in ((-64, -30, 26), (66, -32, 28), (-28, 14, 20), (30, 12, 20)):
        keep.append(join([drum(w, w, 84, 20, mat='basalt', tint=120, win=5, seed=8), dome(w * 1.04, w * 1.1, 22, tip=16, mat='basalt', tint=150).moved((0, 84, 0))]).moved((px, 0, pz)))
    for t in range(3):  # its terraces, and the gate a mountain could go through
        keep.append(lathe([(142 - t * 16, -46 + t * 15), (138 - t * 16, -20 + t * 15), (126 - t * 16, -20 + t * 15)], 28, smooth=False, mat='basalt', tint=115 + 12 * t).moved((0, 0, 14), scale=(1, 1, 0.72)))
    keep.append(arched(56, 74, 14, [(0, 30, 34, True)], mat='basalt', tint=150).moved((0, -14, 92)))
    keep.append(box(5, 8, 1.5, mat='glow').moved((0, 262, 8)))
    castle = occlude(join(keep), 5, 80, 40).moved((-4, top - 2, -24))
    return join([*parts, castle]), {'marks': [{'name': 'window', 'bone': 0, 'at': (-4.0, top + 266, -12.0), 'size': 5}]}


@form('basalt_pillars', sides=(0, -30))
def basalt_pillars():
    """'The Basalt Pillars of the West... beyond which simple folk say splendid Cathuria lies, but which wise dreamers well know are the gates of a monstrous cataract wherein the oceans of earth's dreamland drop wholly to abysmal nothingness.'"""
    r = np.random.default_rng(18)
    step(40)
    parts = []
    for s in (-1, 1):
        w = 21.0  # (each column: six sided, and laid against its neighbours as they cooled, a comb of them)
        for i in range(-9, 10):
            for j in range(-9, 10):
                x, z = (i + 0.5 * (j % 2)) * w * 1.732, j * w * 1.5
                q = np.hypot(x / 168, z / 140) + 0.1 * grid2(np.array([[x + s * 900.0]]), np.array([[z]]), 120.0, 2, 5)[0, 0]
                if q > 1.05:
                    continue
                # the stock stands nearly at one height, its head broken; about its foot the fallen and the broken go down in a stair
                h = 690 * r.uniform(0.9, 1.0) * (1 - 0.1 * q) if q < 0.52 else 690 * (0.3 * (1.06 - q) / 0.54) ** 1.15 * r.uniform(0.55, 1.5) + 8
                if q < 0.52 and r.random() < 0.16:
                    h *= r.uniform(0.5, 0.86)
                splay = 0.5 * smoothstep(0.62, 0.0, h / 690) ** 2  # its foot spread
                m = join([prism(6, w, w * 0.985, h, mat='basalt', tint=int(108 + r.integers(-46, 56))).moved((0, -10, 0)), lathe([(w * 0.97, h - 10), (w * 0.5, h - 5), (0, h - 4)], 6, smooth=False, mat='basalt', tint=150)])
                at = np.array((x, 0, z)) * (0.94 + splay * 0.3)
                parts.append(m.moved(roll=-splay * 0.16 * np.sign(x), pitch=splay * 0.12 * np.sign(z)).moved((s * 330 + at[0], 0, at[2])))
        for _ in range(26):  # what has come down lies about in the surf
            a, q = r.uniform(0, 6.283), r.uniform(190, 265)
            parts.append(prism(6, w * 0.9, w * 0.9, r.uniform(30, 90), mat='basalt', tint=100).moved(pitch=r.uniform(1.1, 1.7), yaw=r.uniform(0, 6)).moved((s * 330 + np.sin(a) * q, r.uniform(-16, 2), np.cos(a) * q * 0.85)))
    return evened(occlude(join(parts), 10, 90, 36), 5, 0.6)


# ---------------------------------------------------------------- Yuggoth, and past it

def terraced(w, h, steps, seed, sides=4) -> Mesh:
    """One of them: terrace on terrace of black stone, each with its ledge over the next and none with a window, and its top flat."""
    q = np.random.default_rng(seed)
    p, y, a, b = [], 0.0, w, w * q.uniform(0.7, 0.95)
    for i in range(steps):
        k = h / steps * (1.35 - 0.7 * i / max(1, steps - 1)) * q.uniform(0.85, 1.15)
        if sides == 4:
            p += [box(a, k, b, top=0.955, mat='basalt', tint=112).moved((0, y, 0)), box(a * 0.99, k * 0.09, b * 0.99, mat='basalt', tint=168).moved((0, y + k, 0))]
        else:
            p += [prism(sides, a * 0.56, a * 0.53, k, turn=0.4, mat='basalt', tint=112).moved((0, y, 0)), prism(sides, a * 0.555, a * 0.555, k * 0.09, turn=0.4, mat='basalt', tint=168).moved((0, y + k, 0))]
        for e in (-1, 1) if i < steps - 1 and q.random() < 0.6 else ():  # and a lesser one grown out of its shoulder
            u = a * q.uniform(0.16, 0.24)
            p.append(join([box(u, k * 0.7, u, top=0.94, mat='basalt', tint=120), box(u * 1.02, k * 0.07, u * 1.02, mat='basalt', tint=168).moved((0, k * 0.7, 0))]).moved((e * a * 0.4, y + k, b * 0.3)))
        y += k * 1.09
        a, b = a * q.uniform(0.76, 0.88), b * q.uniform(0.76, 0.88)
    return join(p)


@form('yuggoth', sides=(0, -35))
def yuggoth():
    """'There are mighty cities on Yuggoth: great tiers of terraced towers built of black stone... they need no windows. The black rivers of pitch that flow under those mysterious Cyclopean bridges, things built by some elder race.'"""
    step(40)
    r = np.random.default_rng(101)
    parts = []
    # (where, how broad, how high, in how many terraces, how many sides), the pitch's two beds left open between them
    for x, z, w, h, n, s in ((-190, -120, 250, 560, 7, 4), (40, -170, 220, 500, 6, 4), (430, -60, 260, 330, 5, 4), (700, -190, 240, 420, 6, 6), (-560, -60, 240, 300, 5, 6), (-820, -170, 260, 390, 6, 4),
                             (-330, 120, 170, 170, 4, 4), (300, 130, 180, 150, 3, 4), (610, 150, 190, 180, 4, 4), (-720, 150, 190, 150, 3, 4), (960, 60, 220, 220, 4, 4), (-1040, 40, 210, 200, 4, 6),
                             (-420, -420, 300, 640, 7, 4), (240, -460, 320, 700, 8, 4), (880, -470, 300, 560, 7, 4), (-980, -460, 300, 600, 7, 4)):
        parts.append(terraced(w, h, n, int(r.integers(0, 9999)), s).moved((x, -8, z), yaw=r.uniform(-0.12, 0.12)))
    # the bridges: their arches stood in the pitch before there was anyone to cross them
    for x, z, span, t, arches in ((170, 210, 420, 112, 3), (-500, 200, 330, 88, 3), (-75, -120, 300, 250, 2), (600, -110, 280, 210, 2)):
        pitch = span / arches
        parts.append(join([arched(span, t, 46, [((k - (arches - 1) / 2) * pitch, pitch * 0.72, t * 0.42, False) for k in range(arches)], segs=10, mat='basalt', tint=124), box(span * 1.03, 12, 58, mat='basalt', tint=168).moved((0, t, 0))]
                          + [box(20, 46, 20, top=0.7, mat='basalt', tint=140).moved(((k - arches / 2) * pitch, t + 10, 20)) for k in range(arches + 1)]).moved((x, -10, z)))
    return evened(occlude(join(parts), 10, 150, 40), 6, 0.5)


@form('beyond_arch', sides=(0, -30))
def beyond_arch():
    """'A titanic arch, not unlike that which he thought he had glimpsed so long ago in that cave within a cave... the vast sculptured hand over the keystone', and through it nothing that has a name."""
    step(20)
    r = np.random.default_rng(12)
    parts = []
    for k, (w, h, d, hole, spring) in enumerate(((560, 640, 90, 300, 300), (640, 560, 130, 350, 260), (720, 460, 170, 410, 210))):
        parts.append(arched(w, h, d, [(0, hole, spring, False)], segs=22, mat='basalt', tint=110 + 14 * k).moved((0, 0, -k * 6)))
    for s in (-1, 1):
        for q in range(4):
            parts.append(join([prism(6, 26 - q * 2, 22 - q * 2, 430 - q * 80, mat='marble', tint=90), prism(6, 32, 28, 18, mat='marble', tint=110).moved((0, 430 - q * 80, 0))]).moved((s * (400 + q * 96), -8, 60 - q * 22)))
    for _ in range(38):  # stones of it that hang where they broke off
        a = r.uniform(-1.3, 1.3)
        q = r.uniform(420, 620)
        s = r.uniform(12, 40)
        parts.append(box(s, s * r.uniform(0.5, 1.4), s * 0.8, mat='basalt', tint=130).moved((np.sin(a) * q, 230 + np.cos(a) * q * 0.86, r.uniform(-60, 60)), yaw=r.uniform(0, 3), roll=r.uniform(0, 3)))
    m = occlude(join(parts), 9, 120, 40)
    b = Body().using('marble', 0, 14)
    c = np.array((0.0, 560, 74))
    b.orb(c, (56, 62, 22)).limb(c + (0, -50, 0), c + (0, -120, -20), 34, 40)
    for q in range(4):
        x = -42 + q * 28
        b.chain([c + (x * 0.9, 44, 4), c + (x * 1.2, 100 - abs(q - 1.6) * 8, 10), c + (x * 1.35, 148 - abs(q - 1.6) * 13, 18)], [14, 12, 8], 6, k=6)
    b.chain([c + (48, -10, 8), c + (84, 26, 22), c + (98, 62, 30)], [15, 13, 8], 6, k=8)
    hand = skin(b, 3.6, rough=2, grain=30, folds=2, seed=2, reach=40, most=20000)
    return join([m, hand])


def quartz(r, w, h, waist=0.8, snapped=False) -> Mesh:
    """One crystal along y from its root at nought: six flat sides none as broad as the next, the steps it grew by, and a point that is not over its middle; `waist`: how much of its breadth is left under the point; `snapped`: broken off aslant, and no point."""
    turned = r.uniform(0, 2 * np.pi)
    corner = (1 + r.uniform(-0.17, 0.17, 6)) * w
    off = np.array((r.uniform(-0.5, 0.5), r.uniform(-0.3, 0.3))) * w * waist
    a = turned + np.arange(6) * np.pi / 3
    steps = [(0.0, 1.0)]
    for at in sorted(r.uniform(0.2, 0.75, int(r.integers(0, 3)))):  # where it began to grow thinner: a shoulder, higher up the one side of it than the other
        k = 1 + (waist - 1) * at
        steps += [(at, k * 1.04), (at + w * 0.16 / h, k * 0.93)]
    steps.append((0.97 if snapped else 1 - min(0.3, w * r.uniform(1.3, 2.1) / h), waist))
    steps.sort()
    slant = np.cos(a - r.uniform(0, 6.3)) * w * 0.8 * (r.random() < 0.8)
    rings = [np.stack([np.sin(a) * corner * k, np.full(6, t * h) + (slant if 0 < n < len(steps) - 1 else 0), np.cos(a) * corner * k], 1) for n, (t, k) in enumerate(steps)]
    if snapped:
        rings[-1][:, 1] -= w * (0.9 + 0.9 * np.cos(a - r.uniform(0, 6.3)) + r.uniform(-0.3, 0.3, 6))
    tip = np.array((off[0], h, off[1])) if not snapped else rings[-1].mean(0) - (0, 0.25 * w, 0)
    pos, tri, shade = [], [], []
    face = r.uniform(-24, 24, 6)
    for low, high in zip(rings, rings[1:]):
        for k in range(6):
            n = len(pos)
            pos += [low[k], low[(k + 1) % 6], high[(k + 1) % 6], high[k]]
            tri += [[n, n + 1, n + 2], [n, n + 2, n + 3]]
            shade += [face[k]] * 4
    for k in range(6):
        n = len(pos)
        pos += [rings[-1][k], rings[-1][(k + 1) % 6], tip]
        tri += [[n, n + 1, n + 2]]
        shade += [face[(k + 2) % 6] + 12] * 3
    return Mesh.of(pos, tri, mat='marble', tint=128 + np.array(shade))  # (each face's corners are its own: every one is flat, and of its own shade)


def grown(m: Mesh, at, way) -> Mesh:
    """What stands along y, its root at `at` and grown out along `way`."""
    x, y, z = np.asarray(way, float) / np.linalg.norm(way)
    return m.moved(at, yaw=np.arctan2(x, z), pitch=np.arccos(np.clip(y, -1, 1)))


def hexagon(r, out, thick, gap, many) -> Mesh:
    """
    One hexagon of the lattice, a crystal's work and no carpenter's: out of each corner burst `many` short ones, and two long ones to the corners beside it, thinner as they go; they pass one another in the middle of a
    side and do not join. At the sides of `gap` they never met, or were snapped: what broke is in the air between them, where it had got to when the hour stopped.
    """
    parts = []
    corner = [np.array((np.sin(k * np.pi / 3 + np.pi / 6), np.cos(k * np.pi / 3 + np.pi / 6), 0)) * out for k in range(6)]
    for k in range(6):
        a, b = corner[k], corner[(k + 1) % 6]
        along = (b - a) / out
        aside = np.array((along[1], -along[0], 0))
        snapped = k in gap
        part = r.uniform(0.36, 0.64)
        for root, way, share, e in ((a, along, part, 1), (b, -along, 1 - part, -1)):
            long = out * (share * 0.72 if snapped else share + r.uniform(0.12, 0.24))
            half = thick * r.uniform(0.66, 0.9)
            parts.append(grown(quartz(r, half, long, r.uniform(0.6, 0.74), snapped), root + aside * e * half * 0.42, way + aside * e * r.uniform(-0.03, 0.01) + np.array((0, 0, r.uniform(-0.03, 0.03)))))
            for _ in range(int(r.integers(1, 3))):  # and lesser ones along it, out of its own side
                q = r.uniform(0.34, 0.55)
                parts.append(grown(quartz(r, half * q, long * r.uniform(0.3, 0.72), 0.7), root + aside * r.uniform(-1, 1) * half + np.array((0, 0, r.uniform(-0.4, 0.9) * half)), way + aside * r.uniform(-0.07, 0.07) + np.array((0, 0, r.uniform(-0.06, 0.12)))))
        if snapped:
            for _ in range(9):
                t = r.uniform(0.28, 0.72)
                way = along + r.normal(0, 0.5, 3)
                parts.append(grown(quartz(r, thick * r.uniform(0.1, 0.3), thick * r.uniform(0.5, 1.5), 0.6, r.random() < 0.4), a + along * out * t + r.normal(0, 0.55, 3) * thick, way))
        outward = a / out
        side = np.array((outward[1], -outward[0], 0))
        for n in range(many):  # the burr of them that the corner is
            t = (n + 0.5) / many * 2 - 1
            way = outward * (1 - 0.4 * abs(t)) + side * t * 1.7 + np.array((0, 0, r.uniform(-0.5, 1.1)))
            tall = thick * r.uniform(1.5, 2.8) * (1.25 - 0.6 * abs(t))
            parts.append(grown(quartz(r, thick * r.uniform(0.3, 0.56), tall, 0.86, r.random() < 0.12), a - outward * thick * 0.3, way))
    return join(parts)


def sheaf(r, tall, broad, n) -> Mesh:
    """Quartz as it comes up out of a floor: all of it from one foot, the great ones upright in the middle of it, the lesser leaning out from those, and a skirt of small ones."""
    parts = []
    for k in range(n):
        t = np.sqrt((k + 0.3) / n)
        a = k * 2.399963 + r.uniform(-0.3, 0.3)
        lean = 0.1 + 0.62 * t ** 1.5 * r.uniform(0.6, 1.25)
        high = tall * (1 - 0.72 * t) * r.uniform(0.78, 1.12)
        way = np.array((np.sin(a) * lean, 1, np.cos(a) * lean * 0.7))
        parts.append(grown(quartz(r, max(9, high * r.uniform(0.075, 0.13)), high, r.uniform(0.72, 0.95), 0 < k < n * 0.5 and r.random() < 0.2), (np.sin(a) * broad * t * 0.5, -26, np.cos(a) * broad * t * 0.35), way))
    return join(parts)


@form('lattice', sides=(0, -25))
def lattice():
    """The pale place's own horizon: hexagons of it, each standing within the last and turned a little from it, going in without end; and on either hand the quartz they are of, grown up out of the floor in sheaves, as it hangs from the roof."""
    r = np.random.default_rng(33)
    parts = []
    gaps = ((4,), (1,), (), (3, 5), (0,), (), (2,), (), (4,))  # (never one over the other)
    for k in range(9):
        ring = hexagon(r, 330 * 0.83 ** k, 32 * 0.87 ** k, gaps[k], 9 if k < 3 else 6 if k < 6 else 4)
        parts.append(ring.moved(roll=0.11 * k).moved((0, 300 - 7 * k, -120 * k), yaw=0.05 * k))
    for side in (-1, 1):
        for x, z, n, tall, broad in ((452, 70, 17, 300, 150), (640, -70, 21, 450, 190), (850, 40, 15, 270, 150), (1090, -150, 23, 520, 230), (1290, -40, 13, 300, 160)):
            parts.append(sheaf(r, tall * r.uniform(0.88, 1.1), broad, n).moved((side * (x + r.normal(0, 16)), 0, z), yaw=r.uniform(0, 6.3)))
    m = occlude(join(parts), 9, 90, 36)
    m.ao = 0.5 + 0.5 * m.ao  # (light goes through it: no hollow of it is black)
    # and what is seen of a crystal's side is paler than its face, as if the light came out there
    m.mat[:, 1] = np.clip(m.mat[:, 1] - 36 + 130 * (1 - np.abs(m.nrm[:, 2])) ** 1.4, 0, 255)
    return m


# ---------------------------------------------------------------- the Old Ones'

def star_city(r, wide, deep, n, tall) -> Mesh:
    """'Geometrical forms for which an Euclid could scarcely find a name: cones of all degrees of irregularity and truncation; terraces of every sort of provocative disproportion; shafts with odd bulbous enlargements; five-pointed or five-ridged arrangements', joined by tubular bridges."""
    parts, tops = [], []
    for i in range(n):
        x, z = r.uniform(-wide / 2, wide / 2), r.uniform(-deep / 2, deep / 2)
        h = r.uniform(0.25, 1) * tall * (0.35 + 0.65 * np.exp(-(x / (wide * 0.3)) ** 2))
        w = r.uniform(15, 40)
        look = dict(mat='basalt', tint=int(128 + r.integers(-40, 50)), win=int(r.integers(0, 14)), seed=int(r.integers(0, 255)))
        k = r.integers(0, 7)
        if k == 0:
            m = drum(w, w * r.uniform(0.35, 0.7), h, 18, **look)
        elif k == 1:
            m = join([drum(w * (1 - 0.2 * q), w * (1 - 0.2 * q), h / 4, 18, **look).moved((0, h / 4 * q, 0)) for q in range(4)])
        elif k == 2:
            m = lathe([(w * 0.5, 0), (w * 0.42, h * 0.3), (w * 0.86, h * 0.4), (w * 0.42, h * 0.52), (w * 0.34, h * 0.76), (w * 0.62, h * 0.84), (0, h)], 16, **{**look, 'win': 0})
        elif k == 3:
            m = prism(5, w * 1.2, w * 0.5, h * 0.8, **look)
        elif k == 4:
            m = join([box(w * 1.8, h * 0.5, w * 1.3, **look), box(w * 1.3, h * 0.3, w, **look).moved((0, h * 0.5, 0)), box(w * 0.7, h * 0.2, w * 0.7, **look).moved((0, h * 0.8, 0))])
        elif k == 5:
            m = cone(w, h, 5, True, **look)
        else:
            m = join([ringed(box(w * 0.34, h * 0.8, w * 1.0, top=(0.8, 0.3), **look).moved((0, 0, w * 0.5)), 5, 0), drum(w * 0.5, w * 0.4, h, 12, **look)])
        parts.append(m.moved((x, 0, z)))
        tops.append((x, h, z))
    for i in range(n // 3):  # the bridges
        a, b = tops[r.integers(0, n)], tops[r.integers(0, n)]
        d = np.hypot(a[0] - b[0], a[2] - b[2])
        if not 40 < d < 170:
            continue
        y = min(a[1], b[1]) * 0.7
        parts.append(lathe([(6, 0), (6, d)], 8, mat='basalt', tint=140).moved((0, 0, 0), pitch=np.pi / 2).moved((a[0], y, a[2]), yaw=np.arctan2(b[0] - a[0], b[2] - a[2])))
    return join(parts)


@form('mirage', sides=(0,))
def mirage():
    """The city as it hung in the air before the mountains: 'a Cyclopean city of no architecture known to man or to human imagination'. A failing mind sees it too, where no such thing is."""
    step(24)
    r = np.random.default_rng(37)
    return occlude(star_city(r, 1200, 300, 120, 330), 9, 120, 40)


@form('old_cubes', sides=(0,))
def old_cubes():
    """'Regular cubes and ramparts clinging to the highest peaks... what bore hints of the vestiges of primordial walls', and cave-mouths 'of curiously regular outline, often square or semicircular'."""
    from forms.ranges import madness_land
    step(12)
    r = np.random.default_rng(6)
    x, z, h, c = madness_land()
    n = slopes(h, c)
    parts = []
    for px, pz in ((0.015, -0.03), (-0.17, 0.0), (0.185, 0.01), (-0.36, -0.03), (0.36, -0.01), (0.03, 0.02), (-0.15, 0.06)):
        for _ in range(70):
            i = int(np.clip((pz + r.normal(0, 0.05) + 0.5) * h.shape[0], 2, h.shape[0] - 3))
            j = int(np.clip((px + r.normal(0, 0.022) + 0.5) * h.shape[1], 2, h.shape[1] - 3))
            if h[i, j] < 170 or n[i, j, 2] < 0.1:
                continue
            w = r.uniform(8, 17)
            t = r.uniform(8, 20)
            if h[i, j] > 0.93 * h[max(i - 9, 0):i + 9, max(j - 9, 0):j + 9].max():
                continue  # (they cling to it, and do not stand on its top)
            parts.append(box(w * (3.4 if r.random() < 0.3 else 1), t, w, mat='basalt', tint=int(150 + r.integers(-20, 60)), win=0).moved((x[i, j], h[i, j] - t * 0.45, z[i, j] + 2)))
    return occlude(join(parts), 6, 60, 32)


# ---------------------------------------------------------------- what the White Ship passed

def spire(r, h, seed) -> Mesh:
    """One temple of Thalarion: a broad foot of porches, a body ribbed and tiered, curving in as it climbs, and a needle that goes on past sight."""
    rng = np.random.default_rng(seed)
    n = int(rng.choice([8, 12, 16]))
    w = r * rng.uniform(0.9, 1.1)
    rng_bow = rng.uniform(1.25, 2.1)
    look = dict(mat='wall', tint=int(rng.integers(90, 190)), seed=int(seed % 251))
    tiers = int(7 + h // 120)
    in_ = lambda t: 1 - 0.9 * t ** float(rng_bow) # how it curves in: late and all at once, as a bud does # noqa: E731
    profile = []
    for k in range(tiers + 1):  # each tier a little in from the last, and a lip under it
        t = k / tiers
        wide = max(w * in_(t), 11)  # (no thinner than is drawn so far off, or what it carries hangs in the air)
        y = h * 0.8 * t ** 0.94
        profile += [(wide * 1.07, y), (wide * 1.07, y + h * 0.008), (wide * 0.97, y + h * 0.012)]
    top = profile[-1][0]
    parts = [lathe(profile, n, smooth=False, win=int(rng.integers(3, 12)), **look)]
    parts.append(lathe([(top * 1.5, h * 0.805), (top * 2.1, h * 0.825), (top * 1.9, h * 0.85), (max(top * 0.7, 9), h * 0.875), (max(top * 0.55, 8), h * 0.95), (max(top * 0.25, 5), h * 1.1), (0, h * 1.35)], n, smooth=False, **look))
    for k in range(n):  # the ribs that run up it, and a pinnacle on the shoulder of each
        a = k * 2 * np.pi / n + np.pi / n
        for t, share in ((0.0, 0.42), (0.34, 0.3), (0.6, 0.18)):
            wide = w * in_(t) * 0.97
            size = w * 0.2 * (1 - 0.7 * t)
            pin = join([box(size, h * share, size * 1.2, top=0.7, **look), lathe([(size * 0.5, h * share), (size * 0.62, h * (share + 0.012)), (size * 0.3, h * (share + 0.05)), (0, h * (share + 0.085))], 6, smooth=False, mat='wall', tint=170)])
            parts.append(pin.moved((np.sin(a) * wide * 1.02, h * 0.8 * t ** 0.94, np.cos(a) * wide * 1.02), yaw=a))
    parts.append(arched(w * 1.1, w * 0.9, w * 0.35, [(0, w * 0.5, w * 0.4, True)], mat='marble', tint=110).moved((0, 0, w * 1.02)))
    return join(parts)


@form('thalarion', sides=(0, -35))
def thalarion():
    """'This is Thalarion, the City of a Thousand Wonders, wherein reside all those mysteries that man has striven in vain to fathom... Into the sky the spires of its temples reached, so that no man might behold their peaks; and far back beyond the horizon stretched the grim, grey walls, over which one might spy only a few roofs, weird and ominous, yet adorned with rich friezes and alluring sculptures... the huge carven gate Akariel.'"""
    step(40)
    r = np.random.default_rng(77)
    parts = []
    half = 1750.0
    bend = lambda x: -320 * (x / half) ** 2  # the walls go back from the gate on either hand, and on past the horizon  # noqa: E731
    for i in range(44):
        x0, x1 = -half + i * 2 * half / 44, -half + (i + 1) * 2 * half / 44
        x = (x0 + x1) / 2
        if abs(x) < 110:
            continue
        a = np.arctan2(bend(x0) - bend(x1), x1 - x0)
        h = 118 + 10 * r.uniform(-1, 1)
        parts.append(box(x1 - x0 + 14, h, 46, top=(1, 0.8), mat='wall', tint=int(90 + r.integers(-20, 30)), win=2, seed=i * 5).moved((x, -12, bend(x)), yaw=a))
        if i % 4 == 1:
            parts.append(join([prism(8, 42, 35, h * 1.45, mat='wall', tint=110, win=4, seed=i * 7), prism(8, 41, 41, 12, mat='wall', tint=130).moved((0, h * 1.45, 0)), prism(8, 24, 20, 40, mat='wall', tint=100).moved((0, h * 1.45 + 12, 0))]).moved((x, -12, bend(x) + 12)))
    gate = [arched(230, 250, 92, [(0, 96, 120, True)], segs=12, mat='marble', tint=130)]  # Akariel
    for s in (-1, 1):
        gate += [prism(8, 52, 40, 300, mat='marble', tint=118, win=6, seed=31 + s).moved((s * 142, 0, 6)), lathe([(46, 300), (52, 312), (47, 352), (30, 396), (20, 404), (17, 430), (0, 520)], 8, smooth=False, mat='marble', tint=130).moved((s * 142, 0, 6))]
        gate.append(join([box(34, 92, 34, top=0.72, mat='marble', tint=150), dome(17, 24, 12, mat='marble', tint=150).moved((0, 92, 0))]).moved((s * 84, -4, 78)))  # what is carved to stand before it
    parts.append(join(gate).moved((0, -10, 24)))
    spots: list[tuple[float, float, float]] = []
    while len(spots) < 34:  # its temples: the greatest in the midst, and none through another
        x = float(r.normal(0, 620))
        z = float(-r.uniform(230, 1350))
        if abs(x) > half * 0.86:
            continue
        big = np.exp(-(x / 640) ** 2)
        w = (52 + 118 * big * r.uniform(0.3, 1.0)) * r.uniform(0.85, 1.12)
        if any((x - a) ** 2 + (z - b) ** 2 < (1.02 * (w + c)) ** 2 for a, b, c in spots):
            continue
        spots.append((x, z, w))
        h = (300 + 1150 * big * r.uniform(0.35, 1.0) ** 1.2) * (0.62 + 0.38 * w / 150)
        parts.append(spire(w, h, 400 + len(spots) * 13).moved((x, -12, z), yaw=float(r.uniform(0, 1))))
    for i in range(120):  # 'only a few roofs, weird and ominous'
        x, z = float(r.uniform(-half * 0.94, half * 0.94)), float(-r.uniform(90, 700))
        w, h = r.uniform(26, 60), r.uniform(110, 210)
        kind = int(r.integers(0, 3))
        body = prism(int(r.integers(4, 9)), w, w * 0.8, h, mat='wall', tint=int(r.integers(70, 140)), win=9, seed=i)
        cap = (lathe([(w * 1.1, 0), (w * 1.25, w * 0.1), (w * 0.9, w * 0.5), (w * 1.0, w * 0.58), (w * 0.5, w * 1.1), (w * 0.2, w * 1.5), (0, w * 2.2)], 6, smooth=False, mat='roof', tint=130), dome(w * 0.9, w * 1.1, 14, onion=0.3, tip=w, mat='roof', tint=110), lathe([(w, 0), (w * 1.15, w * 0.15), (w * 0.35, w * 0.6), (w * 0.4, w * 0.9), (0, w * 2.1)], 7, smooth=False, mat='roof', tint=120))[kind]
        parts.append(join([body, cap.moved((0, h, 0))]).moved((x, bend(x) * 0 - 12, z + bend(x)), yaw=float(r.uniform(0, 1.5))))
    return occlude(join(parts), 18, 260, 36)
