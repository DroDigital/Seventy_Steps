"""
What is cut and chased into the lantern's brass (docs/LANTERN.md "The body"): the sky on its cap, the sea about its foot, and characters nobody can read down the four stays that hold
its tank's glass. Each is drawn as an engraver draws, on a flat sheet of metres; skin.py says how deep it goes, what lies in it and what shines.
"""
import numpy as np
from scipy.spatial import cKDTree

STEP = .00004  # metres between the points a line is told by


def strewn(path):
    """A line told by points `STEP` apart: (points, where along it each lies, 0..1)."""
    p = np.asarray(path, float)
    far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    at = np.linspace(0, far[-1], max(2, int(far[-1] / STEP) + 1))
    return np.stack([np.interp(at, far, p[:, 0]), np.interp(at, far, p[:, 1])], 1), at / max(far[-1], 1e-12)


def cut(points, lines):
    """How deep in the nearest of `lines` (a path, and half its width at each of its ends) each place lies: 1 on it, 0 past its edge, a burin's V between."""
    told, wide = [], []
    for path, ends in lines:
        q, t = strewn(path)
        told.append(q)
        wide.append(ends[0] + (ends[1] - ends[0]) * t)
    told, wide = np.concatenate(told), np.concatenate(wide)
    far, at = cKDTree(told).query(points, k=1, distance_upper_bound=wide.max() * 1.6, workers=-1)
    near = np.isfinite(far)
    out = np.zeros(len(points))
    u = far[near] / wide[at[near]]
    out[near] = np.exp(-(u / .72) ** 2) * (u < 1.6)
    return out


def arc(cx, cy, r, a, b, n=30, tall=1., to=None):
    """A piece of a round, from `a` to `b` degrees (0: right, 90: up); `to`: how far from its middle it has come at its end (a spiral)."""
    t = np.radians(np.linspace(a, b, n))
    r = np.linspace(r, r if to is None else to, n)
    return np.stack([cx + r * np.cos(t), cy + r * tall * np.sin(t)], 1)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def wrought(points, path, wide):
    """A round thing that lies along `path`, `wide` its half breadth at so many places of it: how high it stands at each of `points`, 0..1 of its broadest."""
    q, t = strewn(path)
    w = np.interp(t, np.linspace(0, 1, len(wide)), wide)
    out = np.zeros(len(points))
    far, i = cKDTree(q).query(points, k=1, distance_upper_bound=w.max(), workers=-1)
    near = np.isfinite(far)
    i = i[near]
    out[near] = np.sqrt(np.clip(1 - (far[near] / w[i]) ** 2, 0, 1)) * (w[i] / w.max()) ** .5
    return out


def point(x, y):
    return arc(x, y, .035, 0, 360, 10)


def bent(*through):
    """A stroke that goes smoothly through these places."""
    p = np.asarray(through, float)
    p = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    s = np.linspace(0, 1, 12)[:, None]
    return np.concatenate([.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s ** 2 + (3 * b - a - 3 * c + d) * s ** 3) for a, b, c, d in zip(p, p[1:], p[2:], p[3:])])


# ---- The sky on the cap ---------------------------------------------------------------------------------------------------------------------------------------------
# The northern sky as a planisphere has it: the pole under the knob, the right ascensions round it. Hours, degrees, magnitude. All of it is true but one star, which was true for a season:
# "On February 22, 1901, a marvelous new star was discovered by Dr. Anderson of Edinburgh, not very far from Algol. No star had been visible at that point before" ("Beyond the Wall of Sleep").

NEW_STAR = (3.520, 43.90)
FIGURES = {
    'perseus': ([(3.080, 53.51, 2.9), (3.405, 49.86, 1.8), (3.715, 47.79, 3.0), (3.964, 40.01, 2.9), (3.902, 31.88, 2.8), (3.136, 40.96, 2.1)], [(0, 1, 2, 3, 4), (1, 5)]),
    'cassiopeia': ([(.153, 59.15, 2.3), (.675, 56.54, 2.2), (.945, 60.72, 2.4), (1.430, 60.24, 2.7), (1.907, 63.67, 3.3)], [(0, 1, 2, 3, 4)]),
    'andromeda': ([(.140, 29.09, 2.1), (.655, 30.86, 3.3), (1.162, 35.62, 2.1), (2.065, 42.33, 2.2)], [(0, 1, 2, 3)]),
    'pegasus': ([(.140, 29.09, 2.1), (23.063, 28.08, 2.4), (23.079, 15.21, 2.5), (.220, 15.18, 2.8), (21.736, 9.88, 2.4)], [(0, 1, 2, 3, 0), (2, 4)]),
    'aries': ([(2.120, 23.46, 2.0), (1.911, 20.81, 2.6), (2.833, 27.26, 3.6)], [(1, 0, 2)]),
    'taurus': ([(4.599, 16.51, .9), (4.477, 19.18, 3.5), (4.330, 15.63, 3.6), (5.438, 28.61, 1.7), (5.627, 21.14, 3.0)], [(4, 0, 2, 1, 3)]),
    'orion': ([(5.919, 7.41, .5), (5.419, 6.35, 1.6), (5.533, -.30, 2.2), (5.604, -1.20, 1.7), (5.679, -1.94, 1.8), (5.242, -8.20, .1), (5.796, -9.67, 2.1)], [(0, 1, 2, 3, 4, 0), (2, 5, 6, 4)]),
    'auriga': ([(5.278, 46.00, .1), (5.992, 44.95, 1.9), (5.995, 37.21, 2.6), (5.438, 28.61, 1.7), (4.950, 33.17, 2.7)], [(0, 1, 2, 3, 4, 0)]),
    'dog': ([(6.752, -16.72, -1.4), (6.378, -17.96, 2.0)], [(0, 1)]),
    'procyon': ([(7.655, 5.22, .4), (7.453, 8.29, 2.9)], [(0, 1)]),
    'gemini': ([(7.577, 31.89, 1.6), (6.732, 25.13, 3.0), (6.383, 22.51, 2.9), (6.629, 16.40, 1.9), (7.335, 21.98, 3.5), (7.755, 28.03, 1.1)], [(2, 1, 0, 5, 4, 3)]),
    'leo': ([(10.139, 11.97, 1.4), (10.122, 16.76, 3.5), (10.333, 19.84, 2.0), (10.278, 23.42, 3.4), (9.879, 26.01, 3.9), (9.764, 23.77, 3.0), (11.235, 20.52, 2.6), (11.818, 14.57, 2.1), (11.237, 15.43, 3.3)],
            [(5, 4, 3, 2, 1, 0, 8, 7, 6, 2)]),
    'plough': ([(11.062, 61.75, 1.8), (11.031, 56.38, 2.4), (11.897, 53.69, 2.4), (12.257, 57.03, 3.3), (12.900, 55.96, 1.8), (13.399, 54.93, 2.2), (13.792, 49.31, 1.9)], [(3, 0, 1, 2, 3, 4, 5, 6)]),
    'virgo': ([(13.420, -11.16, 1.0), (12.694, -1.45, 2.7), (12.927, 3.40, 3.4), (13.036, 10.96, 2.8), (11.845, 1.76, 3.6)], [(0, 1, 2, 3), (1, 4)]),
    'bootes': ([(14.261, 19.18, 0.), (14.750, 27.07, 2.4), (15.258, 33.31, 3.5), (15.032, 40.39, 3.5), (14.535, 38.31, 3.0)], [(0, 1, 2, 3, 4, 0)]),
    'crown': ([(15.549, 31.36, 4.1), (15.464, 29.11, 3.7), (15.578, 26.71, 2.2), (15.712, 26.30, 3.8), (15.960, 26.88, 4.1)], [(0, 1, 2, 3, 4)]),
    'hercules': ([(16.688, 31.60, 2.8), (16.715, 38.92, 3.5), (17.251, 36.81, 3.2), (17.005, 30.93, 3.9), (16.504, 21.49, 2.8)], [(0, 1, 2, 3, 0, 4)]),
    'ophiuchus': ([(17.582, 12.56, 2.1), (17.724, 4.57, 2.8), (17.173, -15.72, 2.4), (16.619, -10.57, 2.6), (16.239, -3.69, 2.7)], [(0, 1, 2, 3, 4)]),
    'lyre': ([(18.616, 38.78, 0.), (18.835, 33.36, 3.5), (18.982, 32.69, 3.3)], [(0, 1, 2, 0)]),
    'swan': ([(20.690, 45.28, 1.3), (20.370, 40.26, 2.2), (19.512, 27.96, 3.1), (20.770, 33.97, 2.5), (19.750, 45.13, 2.9)], [(0, 1, 2), (3, 1, 4)]),
    'eagle': ([(19.846, 8.87, .8), (19.771, 10.61, 2.7), (19.922, 6.41, 3.7), (19.425, 3.11, 3.4), (19.090, 13.86, 3.0)], [(1, 0, 2), (0, 3, 4)]),
    'whale': ([(3.038, 4.09, 2.5), (2.722, 3.24, 3.5), (2.322, -2.98, 3.0), (1.734, -15.94, 3.5), (.727, -17.99, 2.0)], [(0, 1, 2, 3, 4)]),
}
PLEIADES = (3.790, 24.10)
SKY = (.0091, .0188)  # metres from its middle: 68 degrees north, and 20 south; the cap's flat top ends at .0200
RIM = (.0236, .0264)  # and the ring of degrees about it, on the cap's brim


def placed(hour, north):
    """Where on the cap, seen from above (x: his left, z: ahead), a star stands: three hours right behind him, the hours going round as they do for one who looks up."""
    a = np.radians(180 - (np.asarray(hour) - 3) * 15)
    r = SKY[1] - (np.asarray(north) + 20) / 88 * (SKY[1] - SKY[0])
    return np.stack([r * np.sin(a), r * np.cos(a)], -1)


def star(points, at, size, rays=0):
    """A star punched into brass: a point, or for the brightest one with rays: 0..1."""
    d = points - at
    far = np.hypot(d[:, 0], d[:, 1])
    if rays:
        a = np.arctan2(d[:, 0], d[:, 1]) - np.arctan2(at[0], at[1])  # (a ray of each looks up to the pole)
        size = size * (.52 + 1.05 * np.abs(np.cos(a * rays / 2)) ** 7)
    return 1 - smooth(.72, 1.18, far / size)


def sky(points):
    """(stars, the lines that join them, the rings and the degrees, the mark about the new star) at places seen from above."""
    stars, lines = np.zeros(len(points)), []
    for told, joined in FIGURES.values():
        at = placed([s[0] for s in told], [s[1] for s in told])
        size = np.array([np.interp(s[2], [-1.4, 0, 1, 2, 3, 4], [.00064, .00056, .00046, .00031, .00025, .00021]) for s in told])
        for q, z, (_, _, m) in zip(at, size, told):
            near = np.flatnonzero(np.abs(points - q).max(1) < z * 2)
            stars[near] = np.maximum(stars[near], star(points[near], q, z, 6 if m < 1.35 else 0))
        for run in joined:
            for i, j in zip(run, run[1:]):  # each line stops short of the stars it joins
                way = at[j] - at[i]
                far = np.linalg.norm(way)
                gap = size[[i, j]] + .00014
                if far > gap.sum() + .00012:
                    lines.append((np.array([at[i] + way * gap[0] / far, at[j] - way * gap[1] / far]), (.000085, .000085)))
    seven = placed(*PLEIADES) + np.array([(0, 0), (.5, .25), (-.45, .35), (.1, -.55), (-.55, -.2), (.6, -.4), (.05, .65)]) * .00052
    for q in seven:
        near = np.flatnonzero(np.abs(points - q).max(1) < .0004)
        stars[near] = np.maximum(stars[near], star(points[near], q, .00014))
    # The way the sun goes among them, a ring that is not about the middle; the ring of degrees, a longer stroke at each hour.
    t = np.linspace(0, 360, 721)
    north = np.degrees(np.arcsin(np.sin(np.radians(23.44)) * np.sin(np.radians(t))))
    hours = np.degrees(np.arctan2(np.cos(np.radians(23.44)) * np.sin(np.radians(t)), np.cos(np.radians(t)))) / 15
    sun = placed(hours, north)
    rings = [(sun[k:k + 9], (.00006, .00006)) for k in range(0, 720, 15)]
    for r in RIM:
        rings.append((arc(0, 0, r, 0, 360, 720), (.00010, .00010)))
    for k in range(144):
        a = np.radians(k * 2.5)
        way = np.array([np.sin(a), np.cos(a)])
        deep = 1. if k % 6 == 0 else .62 if k % 3 == 0 else .38
        rings.append((np.array([way * RIM[1], way * (RIM[1] - (RIM[1] - RIM[0]) * deep)]), (.00010, .00010)))
    # And the new star, which no engraver put there: someone pricked it in, and went round it twice with a point, not quite in the same place.
    q = placed(*NEW_STAR)
    near = np.flatnonzero(np.abs(points - q).max(1) < .0012)
    stars[near] = np.maximum(stars[near], star(points[near], q, .00024))
    mark = cut(points, [(arc(*q, .00072, 20, 372, 60, .94), (.00008, .00006)), (arc(*(q + [.00006, -.00004]), .00066, 200, 535, 60, 1.05), (.00007, .00005))])
    return stars, cut(points, lines), cut(points, rings), mark


# ---- The sea about the foot --------------------------------------------------------------------------------------------------------------------------------------------

SEA = (.0030, .0106)  # metres from its foot: the band's lower and upper edge
SEA_R = .0476
WAVES = 24


def wave():
    """The running wave that borders have had since the Greeks: up its back, over, and in upon itself. x along it, y up, both in metres, its middle at x 0."""
    long, tall = 2 * np.pi * SEA_R / WAVES, SEA[1] - SEA[0]
    cx, cy, big = .13 * long, .565 * tall, .335 * tall
    t = np.linspace(0, 1, 90)
    a = np.radians(172 - 560 * t)
    r = big * (1 - .80 * t ** .85)
    curl = np.stack([cx + r * np.cos(a) * 1.10, cy + r * np.sin(a)], 1)
    a0, foot = curl[0], np.array([-.60 * long, .10 * tall])
    way = curl[1] - curl[0]
    way = way / np.linalg.norm(way)
    s = np.linspace(0, 1, 40)[:-1, None]
    h = foot * (2 * s ** 3 - 3 * s ** 2 + 1) + np.array([.95 * long, 0]) * (s ** 3 - 2 * s ** 2 + s) + a0 * (-2 * s ** 3 + 3 * s ** 2) + way * tall * 1.0 * (s ** 3 - s ** 2)
    return np.concatenate([h, curl])


def sea(s, y):
    """The waves round the foot: (how high each place stands, 0..1; the band's two edges). `s`: metres round it."""
    round_ = 2 * np.pi * SEA_R
    long, path = round_ / WAVES, wave()
    out = np.zeros(len(s))
    band = (y > SEA[0] - .0005) & (y < SEA[1] + .0005)
    for k in range(WAVES):
        x = (s - (k + .5) * long + round_ / 2) % round_ - round_ / 2
        some = np.flatnonzero(band & (np.abs(x) < long * 1.15))
        out[some] = np.maximum(out[some], wrought(np.stack([x[some], y[some] - SEA[0]], 1), path, (.00018, .00042, .00066, .00060, .00048, .00030)))
    return out, sum(np.exp(-((y - e) / .00016) ** 2) for e in SEA)


# ---- The characters down the stays --------------------------------------------------------------------------------------------------------------------------------------
# As on the statuette of "The Call of Cthulhu": no one present "could form the least notion of even their remotest linguistic kinship". So none may look like a letter, a rune or a sign that
# somebody knows: they are made of curls, horns, eyes and points. Each is drawn in a box from -.5 to .5 across and 0 to 1 up; a stroke is broad where the burin went in and fine where it left.
LETTERS = [
    [arc(.04, .5, .46, 62, 298), arc(.16, .5, .27, 80, 280), point(.26, .5)],  # a horned moon with a point in it
    [arc(.0, .56, .44, -130, 560, 90, 1., .06), bent((-.28, .22), (-.40, .10), (-.30, -.02), (-.10, .0))],  # drawn in
    [bent((0, 0), (.03, .30), (0, .58)), bent((0, .58), (-.30, .52), (-.46, .74), (-.36, .98), (-.22, .90)), bent((0, .58), (.30, .52), (.46, .74), (.36, .98), (.22, .90)), point(0, .86)],  # horns
    [arc(0, .10, .64, 42, 138), arc(0, .94, .64, 222, 318), arc(0, .52, .11, 0, 360), bent((-.34, .88), (-.26, 1.02)), bent((0, .90), (0, 1.08)), bent((.34, .88), (.26, 1.02))],  # an eye
    [arc(0, .70, .30, -14, 194), bent((-.29, .63), (-.44, .40), (-.30, .20), (-.44, .0)), bent((-.09, .60), (-.16, .38), (-.02, .18), (-.12, -.02)), bent((.11, .60), (.04, .38), (.18, .18), (.08, -.02)),
     bent((.29, .63), (.24, .40), (.42, .20), (.34, .0))],  # what hangs its arms
    [arc(0, .86, .40, 205, 335), arc(0, .58, .40, 205, 335), arc(0, .30, .40, 205, 335), point(0, .92)],  # deeps
    [bent((-.36, .98), (-.02, 1.0), (.10, .74), (-.12, .52), (-.30, .30), (-.08, .04), (.34, .06)), point(-.26, .70), point(.22, .36)],  # what goes between two points
    [arc(-.52, .5, .44, -62, 62), arc(.52, .5, .44, 118, 242), point(0, .5), point(0, .92), point(0, .08)],  # a gate
    [bent((-.02, .0), (.0, .40), (.0, .98)), bent((0, .26), (-.26, .34), (-.42, .60)), bent((0, .26), (.26, .34), (.42, .60)), bent((0, .56), (-.18, .64), (-.28, .90)), bent((0, .56), (.18, .64), (.28, .90))],  # the branch
    [arc(.02, .66, .32, -80, 250, 40, 1., .24), bent((.06, .36), (-.06, .16), (-.36, .14), (-.40, -.02)), point(.02, .66), point(.26, .06)],
]
TEXT = [(0, 6, 1, 7, 4, 5, 9), (3, 2, 9, 0, 5, 8, 6), (4, 1, 7, 3, 6, 2, 0), (5, 9, 2, 8, 1, 4, 3)]  # what each stay says, from its head down
TALL, CLEAR = .0034, .0064  # how tall a character is, and how much of a stay's two ends is its rivets', metres


def characters(across, along, which, long):
    """The writing down a stay: how deep in a stroke each place lies. `across` its middle and `along` it from its foot, metres; `which` of the four it is."""
    out = np.zeros(len(across))
    for k, text in enumerate(TEXT):
        some = np.flatnonzero(which == k)
        room = (long - 2 * CLEAR) / len(text)
        lines = []
        for i, letter in enumerate(text):
            foot = long - CLEAR - (i + .5) * room - TALL / 2
            for stroke in LETTERS[letter]:
                q = np.asarray(stroke, float)
                lines.append((np.stack([q[:, 0] * TALL * .76, foot + q[:, 1] * TALL], 1), (.00020, .00011)))
        out[some] = cut(np.stack([across[some], along[some]], 1), lines)
    return out
