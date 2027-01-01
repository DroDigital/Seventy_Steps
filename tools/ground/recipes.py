"""Each ground of the open land, and what it is made of (docs/GROUNDS.md says why). Means are display sRGB, beside the realm's tint (data/regions.ts)."""
import numpy as np

from scan import FINE, METRES, SIZE, Ground, blur, cap, courses, depth, engrave, done, dye, fallen, from_middle, hexes, laid, luma, noise, over, rubble, scan, shelf, smooth, strew, tone, wet


# ---- Miskatonic

def sod():
    """Its turf in a New England autumn: short, matted, wet, some of the leaves down on it."""
    turf = tone(scan('Ground037', 4), (0.27, 0.305, 0.155), sat=0.8, sd=0.085)
    bare = tone(scan('Ground023', 4), (0.27, 0.225, 0.15), sat=0.8, sd=0.08)
    leaf = tone(scan('leaves_forest_ground', 2), (0.38, 0.265, 0.13), sat=0.9, sd=0.115)
    g = over(turf, bare, noise(3, 1.3, 0.6) < 0.2, 0.5)
    g = over(g, leaf, noise(5, 0.5, 0.95) < 0.14, 0.10, lift=0.15)
    return done(g, 0.285)


def drift():
    """The leaves where the wind has laid them deep."""
    return done(tone(scan('leaves_forest_ground', 2, seed=2), (0.30, 0.21, 0.115), sat=0.75, sd=0.125), 0.26)


def tread():
    """Earth trodden bare, its stones and a few leaves in it."""
    g = tone(scan('Ground023', 4), (0.245, 0.205, 0.155), sat=0.9, sd=0.085)
    p = tone(scan('grass_path_2', 2), (0.27, 0.25, 0.195), sat=0.7, sd=0.08)
    return done(over(g, p, noise(8, 1.2, 0.6) < 0.45, 0.4), 0.25)


# ---- Arkham and the blasted heath: "fine grey dust or ash which no wind seemed ever to blow about"

def wither():
    """What grass there was, dead and grey, and nothing under it but the dust."""
    # (bluer than it is, as the ash is below and for the same reason: "grey" is the tale's one word for this land, and a grey ground comes out gold)
    earth = tone(scan('Ground036', 4), (0.245, 0.28, 0.325), sat=0.2, sd=0.07)
    straw = tone(scan('burned_ground_01', 2), (0.325, 0.345, 0.355), sat=0.25, sd=0.13)
    ash_ = tone(scan('withered_grass', 2), (0.325, 0.375, 0.435), sat=0.12, sd=0.06)
    g = over(earth, straw, noise(11, 0.9, 0.8) < 0.5, 0.3, lift=0.1)
    g = over(g, ash_, noise(12, 1.1, 0.7) < 0.28, 0.5)
    return done(g, 0.31, sharp=0.7)


def ash():
    """The heath itself: ash, sunk and crusted, that nothing has trodden."""
    # (bluer than ash is: the lantern's own colour and the realm's yellow night would else make sand of it)
    fine = tone(scan('ground_grey', 2), (0.365, 0.42, 0.50), sat=0.1, sd=0.055)
    crust = tone(scan('dry_ground_01', 2), (0.325, 0.38, 0.455), sat=0.15, sd=0.085)
    return done(over(fine, crust, noise(21, 1.2, 0.6) < 0.45, 0.5), 0.41, sharp=0.7)


def char():
    """Earth burnt black where it fell."""
    g = tone(scan('burned_ground_01', 4), (0.155, 0.155, 0.155), sat=0.35, sd=0.085)
    a = tone(scan('ground_grey', 2), (0.33, 0.345, 0.355), sat=0.1, sd=0.05)
    return done(over(g, a, noise(23, 0.8, 0.9) < 0.18, 0.4), 0.185)


# ---- Dunwich: "the trees of the frequent forest belts seem too large, and the wild weeds, brambles, and grasses attain a luxuriance not often found in settled regions"

def rank():
    """Rank grass on a neglected pasture, dead stalks and a bramble's leaves through it."""
    grass = tone(scan('Ground003', 2), (0.27, 0.285, 0.135), sat=0.9, sd=0.105)
    stalks = tone(scan('forest_leaves_02', 2), (0.315, 0.285, 0.15), sat=0.4, sd=0.12)
    g = over(grass, stalks, noise(31, 0.8, 0.9) < 0.42, 0.45, lift=0.08)
    return done(g, 0.295, sharp=0.7)


def stony():
    """A hill farm's pasture, more stones than grass."""
    s = tone(scan('rocks_ground_03', 2), (0.29, 0.255, 0.19), sat=0.7, sd=0.085)
    r = tone(scan('aerial_rocks_01', 4), (0.30, 0.29, 0.19), sat=0.7, sd=0.11)
    return done(over(s, r, noise(33, 1.4, 0.5) < 0.5, 0.35), 0.285)


def ledge():
    """The round hills' own rock, lichened, turf in its cracks."""
    r = tone(scan('mossy_rock', 2), (0.33, 0.33, 0.28), sat=0.8, sd=0.10)
    t = tone(scan('Ground003', 2), (0.25, 0.255, 0.13), sat=0.8, sd=0.09)
    return done(over(t, r, noise(35, 1.3, 0.35) < 0.68, 0.14, lift=0.32), 0.30)


# ---- Innsmouth: the salt marsh and the sour shore

def ooze():
    """Tidal mud, slick and worked by the water, the marsh's black under its skin."""
    m = tone(scan('brown_mud_03', 4), (0.20, 0.185, 0.145), sat=0.7, sd=0.07)
    s = tone(scan('Ground094C', 4), (0.225, 0.21, 0.165), sat=0.5, sd=0.06)
    g = over(m, s, noise(41, 1.5, 1.3) < 0.4, 0.9)
    g = strew(g, [(0.42, 0.41, 0.36), (0.33, 0.33, 0.30), (0.5, 0.47, 0.40)], 90, 0.055, 41, long=1.3)
    return done(wet(g, 0.3, (0.075, 0.085, 0.07), 0.75), 0.225, 0.45)


def weed():
    """Shingle under wrack and green weed, as the tide leaves it."""
    s = tone(scan('ganges_river_pebbles', 2), (0.35, 0.35, 0.315), sat=0.5, sd=0.125)
    w = tone(scan('coast_sand_rocks_02', 2), (0.165, 0.205, 0.10), sat=0.9, sd=0.07)
    g = over(s, w, noise(43, 0.7, 0.9) < 0.5, 0.2, lift=0.05)
    return done(g, 0.275)


def shells():
    """The sand of the wide marsh's edge, ribbed, thick with broken shell."""
    r = tone(scan('Ground094C', 4), (0.33, 0.315, 0.27), sat=0.5, sd=0.07)
    f = tone(scan('shell_floor_01', 2), (0.37, 0.35, 0.30), sat=0.6, sd=0.075)
    g = over(r, f, noise(45, 1.1, 0.6) < 0.5, 0.45)
    return done(g, 0.33, sharp=0.8)


# ---- Providence and Kingsport

def lawn():
    """An old hill's burying-ground grass, close and dark, a few leaves on it."""
    g = tone(scan('Ground037', 2), (0.245, 0.285, 0.165), sat=0.6, sd=0.085)
    m = tone(scan('Moss001', 2), (0.24, 0.265, 0.16), sat=0.7, sd=0.10)
    g = over(g, m, noise(51, 0.9, 0.8) < 0.4, 0.35)
    leaf = tone(scan('leaves_forest_ground', 2, seed=9), (0.37, 0.215, 0.12), sat=0.7, sd=0.12)
    g = over(g, leaf, noise(52, 0.22, 0.8) < 0.13, 0.05, lift=0.2)
    return done(g, 0.275)


def litter():
    """Red leaves over the gravel of a walk nobody rakes."""
    g = tone(scan('leaf_scattered_gravel', 2), (0.255, 0.215, 0.185), sat=0.95, sd=0.10)
    d = tone(scan('leaves_forest_ground', 2, seed=4), (0.33, 0.20, 0.105), sat=0.6, sd=0.12)
    return done(over(g, d, noise(53, 1.0, 0.8) < 0.42, 0.2, lift=0.1), 0.265)


def moss():
    """Moss, deep, over whatever lay there."""
    m = tone(scan('Moss001', 2, seed=3), (0.215, 0.265, 0.115), sat=0.8, sd=0.10)
    b = tone(scan('Ground068', 4), (0.225, 0.215, 0.11), sat=0.8, sd=0.08)
    g = over(b, m, noise(55, 1.0, 0.7) < 0.62, 0.3, lift=0.12)
    return done(g, 0.275)


# ---- Vermont: the wild domed hills

def mould():
    """The forest's floor: needles, twigs and years of leaves, moss coming through."""
    n = tone(scan('forest_leaves_04', 2), (0.33, 0.275, 0.16), sat=0.55, sd=0.125)
    m = tone(scan('mud_forest', 2), (0.24, 0.205, 0.13), sat=0.9, sd=0.08)
    g = over(m, n, noise(61, 1.1, 0.7) < 0.66, 0.35, lift=0.08)
    k = tone(scan('Moss001', 2), (0.235, 0.30, 0.125), sat=0.7, sd=0.10)
    g = over(g, k, noise(62, 0.6, 0.9) < 0.36, 0.3)
    return done(g, 0.27, sharp=0.7)


def tor():
    """The hills' granite coming through its moss."""
    r = tone(scan('aerial_rocks_04', 2), (0.255, 0.25, 0.20), sat=0.6, sd=0.12)
    m = tone(scan('Moss001', 2, seed=5), (0.18, 0.225, 0.10), sat=0.7, sd=0.08)
    g = over(r, m, noise(63, 0.9, 0.6) < 0.32, 0.25)
    return done(g, 0.275, 0.6)


# ---- Pnakotus: the Great Sandy Desert over the city of the Race

def dune():
    """Red sand, ribbed by the wind."""
    r = tone(scan('Ground055S', 4), (0.545, 0.375, 0.235), sat=0.4, sd=0.07)
    f = tone(scan('Ground080', 2), (0.53, 0.37, 0.235), sat=0.4, sd=0.065)
    g = over(r, f, noise(71, 1.6, 0.3) < 0.26, 0.7)
    g = strew(g, [(0.34, 0.2, 0.13), (0.62, 0.5, 0.38), (0.28, 0.17, 0.12)], 60, 0.035, 71, long=1.2)
    return done(g, 0.41, 0.6, 0.3, 0.9)


def gibber():
    """A gibber plain: wind-polished stones packed on the red clay."""
    s = tone(scan('rocks_ground_02', 2), (0.42, 0.285, 0.195), sat=0.6, sd=0.115)
    p = tone(scan('red_mud_stones', 2), (0.42, 0.25, 0.155), sat=0.8, sd=0.07)
    g = over(p, s, noise(73, 1.1, 0.7) < 0.6, 0.3)
    return done(g, 0.34, 0.6, sharp=0.7)


def claypan():
    """A pan of clay where water stood once, broken in plates, sand in the cracks."""
    c = tone(scan('mud_cracked_dry_03', 2), (0.56, 0.415, 0.29), sat=0.5, sd=0.085)
    s = tone(scan('Ground080', 2), (0.53, 0.36, 0.23), sat=0.4, sd=0.05)
    g = over(c, s, noise(75, 1.2, 0.5) < 0.24, 0.5, lift=0.1)
    return done(g, 0.43, 0.6, sharp=0.7)


# ---- K'n-yan, under the blue light

def pave():
    """The old folk's paving, their grass long since up through every joint of it."""
    r = tone(scan('mossy_rock', 2), (0.355, 0.375, 0.385), sat=0.25, sd=0.075)
    c = tone(scan('Rock058', 4), (0.35, 0.37, 0.385), sat=0.1, sd=0.06)
    stone = over(r, c, noise(80, 1.2, 0.5) < 0.5, 0.5)
    m = tone(scan('Moss001', 2), (0.18, 0.24, 0.185), sat=0.5, sd=0.08)
    g = laid(courses(81, 3, 3, 0.022, worn=(0.02, 0.09), loose=0.02), stone, m, 81, gap=0.028, bevel=0.035, vary=0.13, sunk=0.12, over_=0.03, chips=0.5, chip=0.11)
    g = over(g, m, noise(82, 0.5, 0.9) < 0.14, 0.12, lift=0.12)
    return done(g, 0.375, 0.55, sharp=0.7)


def veld():
    """The plain's own grass, coarse, blue-grey, seeded."""
    g = tone(scan('Grass004', 2), (0.21, 0.265, 0.21), sat=0.5, sd=0.09)
    m = tone(scan('forrest_ground_01', 2), (0.23, 0.265, 0.21), sat=0.4, sd=0.085)
    g = over(g, m, noise(83, 1.0, 0.7) < 0.45, 0.35)
    g = strew(g, [(0.42, 0.50, 0.52), (0.36, 0.44, 0.47)], 130, 0.04, 83, long=1.1, lift=0.15, where=noise(84, 0.8, 0.5) < 0.4)
    return done(g, 0.285)


def scree():
    """Broken basalt."""
    g = tone(scan('gray_rocks', 2), (0.255, 0.265, 0.28), sat=0.3, sd=0.10)
    d = tone(scan('Ground110', 2), (0.22, 0.225, 0.235), sat=0.25, sd=0.095)
    return done(over(g, d, noise(85, 1.0, 0.6) < 0.5, 0.3), 0.27, 0.65)


# ---- the Dreamlands: "Down the hill amid scented grasses and brilliant flowers walked Kuranes"

# What grows here is silvered, a blue-green with moon-white and dusk-rose stars in it (2027-01-01), and the ground under it is the same and quieter. The lantern takes three fifths of
# the blue out of whatever it falls on, so the rose is cooler here than it is seen: one true to life came out coral, on turf gone yellow.
MOONWHITE = [(0.66, 0.725, 0.80), (0.62, 0.69, 0.77)]
DUSKROSE = [(0.60, 0.535, 0.625), (0.63, 0.575, 0.66), (0.55, 0.475, 0.565), (0.60, 0.555, 0.65)]


def turf_(seed, mean, sd=0.05):
    """The silvered moss that all of it grows in."""
    return tone(scan('Moss001', 2, seed=seed), mean, sat=0.3, sd=sd, tint=0.55)


def meadow():
    """A lawn of small flowers, as thick as stars."""
    g = tone(scan('Ground037', 2), (0.228, 0.325, 0.315), sat=0.3, sd=0.05, tint=0.55)
    g = depth(over(g, turf_(1, (0.215, 0.315, 0.302)), noise(91, 1.0, 0.7) < 0.5, 0.35), 0.45)
    g = fallen(g, MOONWHITE, (0.66, 0.60, 0.42), 520, 0.080, 91, noise(92, 0.7, 0.8) < 0.36, 'flower', 0.16, apart=0.095)
    g = fallen(g, DUSKROSE, (0.64, 0.58, 0.42), 300, 0.072, 93, noise(94, 0.6, 0.8) < 0.22, 'flower', 0.16, apart=0.085)
    return done(g, 0.31, 0.1, sharp=0.35)


def petals():
    """Where the trees have let their blossom fall: thick where the air left it, bare turf between, each petal paler toward its lip."""
    g = depth(turf_(6, (0.220, 0.318, 0.306)), 0.5)
    both, root = MOONWHITE + DUSKROSE, (0.47, 0.385, 0.47)  # (a third of them moon-white)
    drift = noise(95, 1.25, 0.75)
    g = fallen(g, [tuple(0.66 * c for c in p) for p in both], tuple(0.66 * c for c in root), 2600, 0.072, 96, drift < 0.20)  # (those that lay there before, in the shade of the rest)
    g = fallen(g, both, root, 1500, 0.076, 97, drift < 0.25)
    return done(fallen(g, both, root, 300, 0.072, 99, drift < 0.52), 0.315, 0.25, sharp=0.35)


def loam():
    """Pale earth between, soft underfoot, grey with the same silver, a few petals on it."""
    g = tone(scan('flower_scattered_dirt', 2), (0.290, 0.322, 0.325), sat=0.25, sd=0.065, tint=0.75)
    p = tone(scan('grass_path_3', 2), (0.280, 0.330, 0.330), sat=0.25, sd=0.06, tint=0.6)
    g = over(g, p, noise(97, 1.2, 0.5) < 0.45, 0.4)
    return done(fallen(g, MOONWHITE + DUSKROSE, (0.47, 0.385, 0.47), 130, 0.072, 98, noise(100, 0.8, 0.6) < 0.5), 0.325, sharp=0.5)


# ---- R'lyeh: "a coast-line of mingled mud, ooze, and weedy Cyclopean masonry"

def titan():
    """Its stone: blocks no two of whose angles agree, green-black, wet, and split since."""
    r = scan('rock_pitted_mossy', 2, flat=0.6)
    r = dye(r, [(0, (0.12, 0.15, 0.125)), (0.4, (0.235, 0.29, 0.24)), (0.8, (0.34, 0.40, 0.325)), (1, (0.47, 0.52, 0.42))], keep=0.6)
    w = tone(scan('coast_land_rocks_01', 2), (0.175, 0.21, 0.11), sat=0.7, sd=0.08)
    ids, edge = rubble(101, 9, 0.02, square=0.35, worn=(0.003, 0.012))
    edge = edge - smooth(0.60, 0.97, noise(104, 1.0)) * (0.012 + 0.042 * noise(106, 0.16, 0.5))  # (so closely fitted that no blade goes between them, but where they are eaten away)
    g = laid((ids, edge), r, w, 101, gap=0.005, bevel=0.012, uneven=0.3, vary=0.16, over_=0.006, rim=0.2, chips=0.3, chip=0.09)
    g = over(g, w, noise(102, 0.7, 0.9) < 0.17, 0.2)
    return done(wet(g, 0.26, (0.07, 0.10, 0.075), 0.7), 0.27, 0.6)


def slime():
    """Ooze and weed the sea has had for a million years."""
    w = tone(scan('coast_sand_rocks_02', 2, seed=2), (0.165, 0.205, 0.115), sat=0.9, sd=0.075)
    m = tone(scan('brown_mud_03', 4), (0.17, 0.185, 0.145), sat=0.5, sd=0.065)
    g = over(m, w, noise(103, 0.9, 0.8) < 0.6, 0.3, lift=0.1)
    return done(wet(g, 0.32, (0.065, 0.085, 0.06), 0.8), 0.20, 0.5)


def barnacle():
    """A crust of things that lived on it."""
    b = tone(scan('coral_mud_01', 2), (0.34, 0.355, 0.305), sat=0.4, sd=0.125)
    c = tone(scan('coral_ground_02', 2), (0.29, 0.305, 0.25), sat=0.45, sd=0.115)
    return done(over(b, c, noise(105, 1.0, 0.7) < 0.45, 0.3), 0.31, 0.6)


# ---- Yuggoth: "that dark world of fungoid gardens and windowless cities", and the black pavements of its towns

def loam_():
    """Yuggoth's soil: black, and the pale threads and crusts of what grows in it."""
    c = scan('coral_ground_02', 2, flat=0.6)
    g = dye(c, [(0, (0.15, 0.11, 0.115)), (0.45, (0.28, 0.215, 0.20)), (0.72, (0.42, 0.335, 0.28)), (1, (0.62, 0.53, 0.42))], keep=0.5)
    b = tone(scan('Ground110', 2), (0.21, 0.17, 0.17), sat=0.3, sd=0.08)
    return over(b, g, noise(111, 1.0, 0.7) < 0.64, 0.3, lift=0.12)


def spawn():
    """Its gardens' floor: plate over plate of crusts, each grown out from its middle in rings."""
    g = loam_()
    g = Ground(g.c, g.h * 0.5)
    hues = [(0.62, 0.475, 0.375), (0.52, 0.37, 0.30), (0.70, 0.585, 0.455), (0.42, 0.30, 0.265), (0.58, 0.50, 0.42)]
    rng = np.random.default_rng(311)
    where = noise(112, 1.2, 0.6) < 0.8
    for size, count in ((0.62, 46), (0.42, 90), (0.26, 210), (0.14, 330)):
        for _ in range(count):
            x, y = rng.random(2)
            if where[int(y * SIZE), int(x * SIZE)]:
                g = shelf(g, x, y, size * (0.6 + 0.7 * rng.random()), hues[rng.integers(len(hues))], rng)
    t = scan('coral_mud_01', 2)
    return done(Ground(np.clip(g.c * (0.62 + 0.38 * luma(t.c) / luma(t.c).mean())[..., None], 0, 1), g.h), 0.40, 0.5)


def caps():
    """Its gardens: caps of every size, crowding over their own loam."""
    g = loam_()
    g = Ground(g.c * 0.8, g.h * 0.55)
    tan = [(0.50, 0.335, 0.235), (0.42, 0.265, 0.195), (0.60, 0.44, 0.31), (0.34, 0.21, 0.175), (0.66, 0.545, 0.40)]
    for size, count, k in ((0.075, 900, 0), (0.15, 330, 1), (0.27, 70, 2)):
        where = noise(113 + k, 0.9, 0.7) < 0.62
        rng = np.random.default_rng(300 + k)
        for _ in range(count):
            x, y = rng.random(2)
            if not where[int(y * SIZE), int(x * SIZE)]:
                continue
            g = cap(g, x, y, size * (0.6 + 0.7 * rng.random()), tan[rng.integers(len(tan))], rng)
    t = scan('coral_mud_01', 2)
    grain = luma(t.c) / luma(t.c).mean()
    return done(Ground(np.clip(g.c * (0.72 + 0.28 * grain)[..., None], 0, 1), g.h), 0.33, 0.45)


def jet():
    """The planet's black rock."""
    r = scan('rock_pitted_mossy', 4, flat=0.8)
    g = dye(r, [(0, (0.05, 0.047, 0.058)), (0.5, (0.15, 0.14, 0.158)), (0.9, (0.25, 0.23, 0.245)), (1, (0.38, 0.33, 0.32))], keep=0.25)
    b = tone(scan('Rock035', 4), (0.14, 0.125, 0.14), sat=0.2, sd=0.065)
    return done(over(g, b, noise(115, 1.4, 0.4) < 0.5, 0.4), 0.215, 0.6, sharp=0.7)


# ---- outside: the shore beyond, and the dimensions of the Outer Dark

def nacre():
    """Sand that was never rock: dark glass, ribbed by a sea with no wind on it."""
    r = tone(scan('Ground094C', 4), (0.215, 0.235, 0.26), sat=0.15, sd=0.085)
    f = tone(scan('Ground099', 2), (0.20, 0.22, 0.25), sat=0.1, sd=0.03)
    g = over(r, f, noise(121, 1.4, 0.3) < 0.25, 0.7)
    g = strew(g, [(0.52, 0.58, 0.64), (0.62, 0.60, 0.56), (0.36, 0.44, 0.52)], 110, 0.022, 121, long=1.0, lift=0.03)
    return done(g, None, 0.6, 0.3, 0.8)


def shoal():
    """And where it is packed hard, broken in plates like old ice."""
    c = tone(scan('dry_ground_01', 4), (0.20, 0.22, 0.25), sat=0.15, sd=0.075)
    return done(c, None, 0.65, 0.25, 0.7)


def pall():
    """The black wood's leaves, which fell once and have not rotted."""
    g = tone(scan('leaves_forest_ground', 4), (0.33, 0.23, 0.155), sat=0.3, sd=0.135)
    d = tone(scan('dry_decay_leaves', 2), (0.235, 0.155, 0.12), sat=0.6, sd=0.09)
    return done(over(g, d, noise(131, 1.0, 0.7) < 0.3, 0.25), 0.245, 0.65)


def cells():
    """The lattice's floor: one stone, cut in cells of six sides, and in some of them a sign no hand has cut the like of."""
    a = tone(scan('Rock058', 4), (0.43, 0.435, 0.43), sat=0.1, sd=0.045)
    b = tone(scan('seaside_rock', 2), (0.44, 0.44, 0.43), sat=0.1, sd=0.03)
    ids, edge, u, v = hexes(135, 6)
    dust = tone(scan('Ground099', 2), (0.20, 0.205, 0.215), sat=0.1, sd=0.03)
    g = laid((ids, edge), over(a, b, noise(136, 1.0, 0.4) < 0.4, 0.5), dust, 135, gap=0.007, bevel=0.012, uneven=0.12, vary=0.09, over_=0.002, rim=0.06, chips=0.0)
    rng = np.random.default_rng(137)
    sign = rng.choice(9, ids.max() + 1)[ids]
    turn_ = (rng.integers(0, 6, ids.max() + 1) * np.pi / 3)[ids]
    p, q = u * np.cos(turn_) + v * np.sin(turn_), v * np.cos(turn_) - u * np.sin(turn_)
    r, a_ = np.hypot(p, q), np.arctan2(q, p)
    six = np.maximum(np.abs(p), np.abs(p) * 0.5 + np.abs(q) * 3 ** 0.5 / 2)
    cut = lambda d, w=0.035: np.clip(1.4 - np.abs(d) / w, 0, 1)
    spoke = lambda n, off=0.0: np.abs(np.sin((a_ - off) * n / 2)) * r * 2 / n
    rings = np.max([cut(r - k) for k in (0.18, 0.40, 0.62)], 0)
    nest = np.max([cut(six - k) for k in (0.30, 0.52, 0.74)], 0)
    cube = np.maximum(cut(six - 0.62), cut(spoke(3), 0.035) * (r < 0.62))
    twig = lambda at, way: cut((q - at) - way * 0.9 * p, 0.045) * (np.sign(way) * p > 0) * (np.abs(p) < 0.34)
    branch = np.maximum(cut(p) * (np.abs(q) < 0.66), np.max([twig(k, w) for k, w in ((-0.28, 1), (-0.05, -1), (0.18, 1), (0.36, -1))], 0))  # a stem and its twigs
    wound = r - a_ / (2 * np.pi) * 0.2
    coil = cut(np.mod(wound, 0.2) - 0.1) * (wound < 0.6) * (r > 0.06)
    line = np.select([sign == 0, sign == 1, sign == 2, sign == 3, sign == 4], [rings, nest, cube, branch, coil], 0.0)
    return done(engrave(g, line * smooth(0.03, 0.08, edge), 0.45, 0.42), 0.40, 0.55, sharp=0.6)


def clinker():
    """Under the piping dark: cinders."""
    g = tone(scan('Ground110', 2), (0.30, 0.285, 0.27), sat=0.25, sd=0.12)
    r = tone(scan('Rock031', 4), (0.25, 0.24, 0.23), sat=0.1, sd=0.08)
    return done(over(r, g, noise(141, 1.0, 0.7) < 0.55, 0.3), None, 0.65, sharp=0.6)


def slag():
    """Before the throne: what has melted and run and set in ropes, each skin of it dragged into folds by what still ran beneath, and cracked, and melted, and set."""
    blocks = rubble(151, 8, 0.07, worn=(0.02, 0.08))
    ids = blocks[0]
    rng = np.random.default_rng(152)
    n = ids.max() + 1
    yy, xx = np.mgrid[0:SIZE, 0:SIZE]
    x, y = [from_middle(w, ids, n) / SIZE * METRES for w in (xx, yy)]
    a = (rng.random(n) * 2 * np.pi)[ids]
    wide = (0.10 + 0.07 * rng.random(n))[ids]
    f, l = x * np.cos(a) + y * np.sin(a), y * np.cos(a) - x * np.sin(a)
    wander = (noise(153, 0.55, 0.3) - 0.5) * 0.24 + (noise(154, 0.17, 0.2) - 0.5) * 0.035
    fold = (f + 0.55 * l * l / (0.35 + np.abs(l)) + wander) / wide  # (drawn out in bows, the middle of a stream running before its sides)
    rope = np.abs(np.cos(np.pi * fold)) ** 0.55
    strands = 0.5 + 0.5 * np.cos(2 * np.pi * (l * 9 + fold * 2.2 + 3 * noise(155, 0.3)))  # each rope twisted of finer ones
    much = np.clip((noise(156, 0.9, 0.3) - 0.18) / 0.3, 0.12, 1)  # (here and there it set smooth)
    h = 0.30 + much * (0.55 * rope + 0.10 * strands * rope) + 0.10 * noise(157, 0.5)
    grain = scan('Rock031', 2)
    h = np.clip(h * 0.86 + 0.14 * grain.h, 0, 1)
    ropes = dye(Ground(np.repeat(h[..., None], 3, 2), h), [(0, (0.20, 0.205, 0.225)), (0.45, (0.30, 0.305, 0.32)), (0.85, (0.385, 0.39, 0.40)), (1, (0.47, 0.465, 0.455))], by='h', keep=0.0)
    ropes = Ground(np.clip(ropes.c * (0.72 + 0.28 * luma(grain.c) / luma(grain.c).mean())[..., None], 0, 1), blur(ropes.h, 0.7 * FINE))
    cinder = tone(scan('Ground110', 2), (0.13, 0.13, 0.145), sat=0.1, sd=0.05)
    return done(laid(blocks, ropes, cinder, 151, gap=0.014, bevel=0.10, uneven=0.4, vary=0.16, over_=0.012, rim=0.05, chips=0.5, chip=0.12), 0.42, 0.35, 0.10, 0.15)


# ---- what more than one realm has: its roads and shores

def ruts():
    """A dirt road's earth, pale and packed, stones trodden into it: "the ruts of the dusty, curving road". (The ruts themselves are the shader's: src/render/shaders/cartRoad.ts.)"""
    m = tone(scan('forest_ground_04', 2), (0.375, 0.325, 0.255), sat=0.5, sd=0.075)
    b = tone(scan('brown_mud_02', 4), (0.335, 0.285, 0.22), sat=0.5, sd=0.07)
    g = over(m, b, noise(161, 1.3, 0.5) < 0.5, 0.4)
    return done(g, 0.33, 0.5)


def cobbles():
    """Granite setts, hewn once and worn round since, each its own grey, earth and moss between them."""
    r = tone(scan('mossy_rock', 2), (0.30, 0.30, 0.29), sat=0.35, sd=0.07)
    k = tone(scan('seaside_rock', 2), (0.29, 0.29, 0.285), sat=0.4, sd=0.055)
    stone = over(r, k, noise(166, 0.8, 0.5) < 0.5, 0.4)
    e = tone(scan('Ground023', 2), (0.165, 0.15, 0.115), sat=0.8, sd=0.055)
    m = tone(scan('Moss001', 2), (0.15, 0.175, 0.09), sat=0.6, sd=0.06)
    e = over(e, m, noise(167, 0.9, 0.7) < 0.4, 0.3)
    return done(laid(courses(168, 20, 14, 0.03, 0.4, loose=0.008), stone, e, 168, gap=0.009, bevel=0.032, uneven=0.42, vary=0.24, rim=0.24), 0.27, 0.65, sharp=0.7)


def blocks():
    """A road of great worn blocks: laid before there were men, and the ground half over it."""
    r = tone(scan('sandstone_cracks', 2), (0.31, 0.305, 0.295), sat=0.15, sd=0.075)
    k = tone(scan('rock_boulder_cracked', 2), (0.30, 0.295, 0.285), sat=0.2, sd=0.08)
    stone = over(r, k, noise(176, 1.0, 0.5) < 0.5, 0.4)
    s = tone(scan('Ground110', 2), (0.20, 0.19, 0.18), sat=0.2, sd=0.06)
    return done(laid(courses(177, 4, 3, 0.03, 0.5, worn=(0.02, 0.07), loose=0.015), stone, s, 177, gap=0.022, bevel=0.045, uneven=0.3, vary=0.16, sunk=0.14, over_=0.016, chips=0.5, chip=0.11), 0.335, 0.6)


def pebbles():
    """A shore of shingle."""
    a = tone(scan('ganges_river_pebbles', 2, seed=5), (0.33, 0.325, 0.305), sat=0.55, sd=0.12)
    b = tone(scan('Rocks006', 2), (0.27, 0.27, 0.265), sat=0.5, sd=0.10)
    return done(over(a, b, noise(171, 1.2, 0.6) < 0.4, 0.3), None, 0.6, sharp=0.5)


def sands():
    """A shore of sand, the tide's ribs and its wrack-line of shell on it."""
    r = tone(scan('Ground094C', 4), (0.52, 0.45, 0.33), sat=0.35, sd=0.06)
    f = tone(scan('coast_sand_03', 2), (0.54, 0.47, 0.35), sat=0.5, sd=0.065)
    g = over(r, f, noise(173, 1.4, 1.1) < 0.5, 0.9)
    g = strew(g, [(0.75, 0.70, 0.60), (0.40, 0.35, 0.28), (0.66, 0.58, 0.48)], 150, 0.04, 173, long=1.25, where=noise(174, 0.9, 0.5) < 0.5)
    return done(g, None, 0.5, 0.3, 0.8)


def silt():
    """A shore of mud."""
    # (greyer than mud is, for the reason the ash is bluer: at 0.205, 0.185, 0.155 the lantern and a yellow night made gold of it)
    m = tone(scan('brown_mud_02', 4), (0.188, 0.192, 0.188), sat=0.4, sd=0.065)
    s = tone(scan('Ground094C', 4), (0.208, 0.212, 0.207), sat=0.25, sd=0.06)
    g = over(m, s, noise(175, 1.4, 1.3) < 0.4, 0.9)
    return done(wet(g, 0.26, (0.09, 0.088, 0.08), 0.7), 0.20, 0.5)


def scarp():
    """A cliff's face: beds of old rock, broken along their joints."""
    a = tone(scan('Rocks011', 4), (0.33, 0.345, 0.36), sat=0.3, sd=0.12)
    b = tone(scan('dry_riverbed_rock', 4), (0.33, 0.34, 0.35), sat=0.2, sd=0.10)
    g = over(a, b, noise(181, 1.5, 0.4) < 0.4, 0.3)
    return done(g, 0.345, 0.65, 0.25, 0.7)


GROUNDS = {f.__name__: f for f in (
    sod, drift, tread, wither, ash, char, rank, stony, ledge, ooze, weed, shells, lawn, litter, moss, mould, tor, dune, gibber, claypan, pave, veld, scree,
    meadow, petals, loam, titan, slime, barnacle, spawn, caps, jet, nacre, shoal, pall, cells, clinker, slag, ruts, cobbles, blocks, pebbles, sands, silt, scarp,
)}
