"""
The Gorgon's stagger, her fall, her coming and her phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for them. The tale
gives her end and what outlived it: the machete, and "the braid had turned on me and began to strike venomously"; data/bossDeathsWaking.ts
holds the game to it: "A blade may take her as the machete did; the braid goes on alone, crawling off into the dark, and the rest of her
runs down in black strands". Every pose and timing beyond those words is invented, fitting (the sheet lists it).

Reeling (`stagger`), she is jarred out of her stillness, the head thrown back and the lips parted, the ropes flung up after it, and she
composes herself. Her fall (`death`): the cut takes her, the head snapped back, a word on the dark lips, she sinks to her knees and goes
over onto her right side, the ropes afloat no longer, falling with her and laid out over the ground beyond her head; and as she lies still the great right
braid leaves her: its root comes away from her head, and it crawls off over the ground alone, knot first, writhing as a serpent goes,
while she lies with the jaw still moving. Her coming (`arrive`, bid by her scene): upright and composed, her eyes on you, the coils
tightening about her head as she speaks. Her phase's change (`phase`): the ten ropes rise from her back and spread wide about her head
like a hood, writhing, and sink again.
"""

from __future__ import annotations

import numpy as np

import biped
from biped_blow import place, uncarried
from keykit import Channels, Clip

import medusa_gorgon_hair as hair
from medusa_gorgon_clips import FEET, GAME, writhe
from medusa_gorgon_poses import head, rest, root, sent


def _jaw(f0, f1, size=8.0, beats=4.0, base=2.0):
    """A layer: the dark lips moving on words (her lines are recorded: the game plays them; the jaw only moves)."""
    from math import pi, sin

    def layer(f, ch):
        if not f0 < f < f1:
            return
        u = (f - f0) / (f1 - f0)
        env = sin(pi * u) ** 0.6
        ch.add('jaw', (env * (base + size * max(0.0, sin(2 * pi * beats * u)) ** 0.8), 0.0, 0.0))
    return layer


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('stagger', f, base=b)
    r = rest(b)
    c.key(0, **r)
    jarred = dict(r, hips=(0.0, 0.01, -0.07), hips_rot=(-8, 4, 3), spine=(-6, 0, 0), chest=(-12, 5, -4), neck=(-6, 0, 0), head=(-16, 8, -8), jaw=(12, 0, 0),
                  elbowL=(0.7, 0.3, -0.5), elbowR=(-0.7, 0.3, -0.5), curlL=(4.0,), curlR=(4.0,), hair=(-0.06, 0.08, 0.22),
                  **{'rope_' + n: (0.0, 0.08, 0.06) for n in hair.NAMES})
    jarred = place(mod, sk, jarred, 'L', 'palmL', [0.36, 1.02, 0.08])
    jarred = place(mod, sk, jarred, 'R', 'palmR', [-0.36, 1.04, 0.06])  # jarred out of her stillness, the hands flung out
    c.key(6, ease='out', **jarred)
    c.key(15, ease='smooth', **dict(jarred, hips=(0.0, 0.0, -0.05), chest=(-7, 4, -3), head=(-8, 6, -5), jaw=(6, 0, 0), hair=(0.04, 0.04, 0.1),
                                    **{'rope_' + n: (0.0, 0.0, -0.04) for n in hair.NAMES}))
    c.key(24, ease='smooth', **dict(r, chest=(3, -2, 0), head=(2, -3, 2), hair=(0.02, 0.0, 0.04)))
    c.key(f, ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, f)
    return c


def _rested(mod, sk, b, keys, lift=0.004):
    """A lying pose's hips set so that her trunk's lowest point rests on the ground (the ropes and the limbs are laid there by their
    own keys)."""
    ch = Channels({k: np.asarray(v, float) for k, v in {**b, **keys}.items()})
    low = biped.lowest(mod, sk, ch, skip=(*hair.ALL, *[n + s for s in 'LR' for n in ('arm', 'fore', 'shin', 'foot', 'toe', 'hand', 'th', 'f1', 'f2')]))
    out = dict(keys)
    out['hips'] = np.asarray(keys['hips'], float) + [0.0, lift - low, 0.0]
    return out


FAN = 160.0  # the ropes laid out over the ground about her head, fanned from beyond it round to behind her back (degrees)
CRAWL = 1.5  # how far the braid has gone by her last frame (metres, from where it lay)


def _strewn(mod, sk, keys, w=1.0):
    """The ropes laid out over the ground about her head as the pose `keys` lays her, fanned from beyond her head round to behind her
    back, each its length, none across another (their order round the fan is their roots' order across her head); and the way beyond
    her head, and across it toward her front."""
    from math import cos, radians, sin
    from biped_blow import pose_of
    hp, _ = head(mod, sk, keys)
    _, wp = pose_of(mod, sk, keys)
    along = hp - wp[sk.index('hips')]
    along[1] = 0.0
    along /= np.linalg.norm(along)
    across = np.array([along[2], 0.0, -along[0]])
    roots = {name: root(mod, sk, keys, name) for name in hair.NAMES}
    order = sorted(hair.NAMES, key=lambda n: -float((roots[n] - hp) @ across))
    order.remove(hair.FREE)  # (the braid that will leave her, from under her head, laid beyond the crown's rope: never under it)
    order.insert(order.index('tress7') + 1, hair.FREE)
    out = {}
    for k, name in enumerate(order):
        a = radians(FAN * k / (len(order) - 1))
        way = along * cos(a) - across * sin(a)
        at = roots[name]
        to = np.array([at[0], 0.03, at[2]]) + way * 0.97 * hair.length(name)  # (laid out its length: flat, not arched)
        out.update(sent(name, to, (0.0, 0.03, 0.0), w))
    return out, along, across


def _spilled(mod, sk, keys, w=1.0):
    """The ropes spilled over the ground behind her as she sinks, each arched over her folded legs, fanned to its own side."""
    out = {}
    for name in hair.NAMES:
        at = root(mod, sk, keys, name)
        end = hair.joints(name)[-1]
        a = np.radians(0.25 * (180.0 - hair.FLOAT[name][0] % 360.0))  # (fanned in the order they float, so none falls across another)
        way = np.array([np.sin(a), 0.0, -np.cos(a)])
        to = np.array([at[0], 0.03, at[2]]) + way / np.linalg.norm(way) * (0.8 + 0.0025 * max(0.0, hair.FLOAT[name][1])) * hair.length(name)  # (as far as each floated high: their knots apart)
        out.update(sent(name, to, (end[0] * 0.3, 0.22 + 0.006 * hair.FLOAT[name][1], 0.0), w))  # (arched as high as each floated: layered, as they float)
    return out


SKIRTS = {'tailB': (45.0, 0.0, 0.0), 'tailBL': (40.0, 0.0, 14.0), 'tailBR': (40.0, 0.0, -14.0), 'tailF': (-20.0, 0.0, 0.0),
          'tailFL': (-16.0, 0.0, 10.0), 'tailFR': (-16.0, 0.0, -10.0), 'tailL': (0.0, 0.0, 20.0), 'tailR': (0.0, 0.0, -20.0)}
# the gown's skirts laid out behind her knelt heels and over her knees as she sinks (as Joseph Curwen's): hung straight down from hips
# so low they would go into the ground, and the game's cloth, kept above it, folded forward through her thighs
OVER = {'tailR': (-35.0, 0.0, -25.0), 'tailFR': (-35.0, 0.0, -10.0), 'tailF': (-30.0, 0.0, 0.0)}  # (as she goes over: off her right thigh)
LAID = {'tailF': (-25.0, 0.0, 0.0), 'tailFL': (-20.0, 0.0, 8.0), 'tailFR': (-20.0, 0.0, -8.0)}  # (as she lies: over her bent knees)


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    r = rest(b)
    hung = {k: (0.0, 0.0, 0.0) for k in SKIRTS}
    c.key(0, **r, **hung)
    cut = dict(r, hips=(0.0, 0.02, -0.06), hips_rot=(-10, -6, 0), spine=(-8, 0, 0), chest=(-14, -6, 0), neck=(-8, 0, 0), head=(-20, -8, 4), jaw=(14, 0, 0),
               elbowL=(0.7, 0.3, -0.5), elbowR=(-0.7, 0.3, -0.5), curlL=(40.0,), curlR=(40.0,), hair=(-0.04, 0.1, 0.24),
               **{'rope_' + n: (0.0, 0.1, 0.08) for n in hair.NAMES})
    cut = place(mod, sk, cut, 'L', 'clawL', [0.3, 1.24, 0.22])
    cut = place(mod, sk, cut, 'R', 'clawR', [-0.26, 1.3, 0.24])  # the cut takes her: the head snapped back, the claws up
    c.key(7, ease='out', **cut, **hung)
    knelt = dict(r, **SKIRTS, hips=(0.0, -0.46, -0.1), hips_rot=(10, 0, 4), spine=(6, 0, 0), chest=(10, 0, 4), neck=(8, 0, 0), head=(14, 6, 8), jaw=(8, 0, 0),
                 kneeL=(0.2, -0.2, 1.0), kneeR=(-0.2, -0.2, 1.0), footL=np.asarray(r['footL']) + [0.02, 0.0, -0.38], footR=np.asarray(r['footR']) + [-0.02, 0.0, -0.4],
                 footL_rot=(60, -6, 0), footR_rot=(60, 6, 0), elbowL=(0.7, 0.0, -0.4), elbowR=(-0.7, 0.0, -0.4), curlL=(50.0,), curlR=(50.0,),
                 hair=(-0.1, 0.06, 0.0), float=(0.0, 0.0, 0.0))  # (the ropes afloat no longer: they fall with her)
    knelt = place(mod, sk, knelt, 'L', 'palmL', [0.26, 0.62, 0.24])
    knelt = place(mod, sk, knelt, 'R', 'palmR', [-0.24, 0.6, 0.26])  # sunk to her knees, the head bowed
    c.key(22, ease='smooth', **dict(knelt, **_spilled(mod, sk, knelt)))  # (the ropes spilled out over the ground behind her)
    side = uncarried(mod, dict(r, **dict(hung, **LAID), hips=(0.3, -0.62, 0.05), hips_rot=(-10, 10, 84), spine=(6, 0, 0), chest=(8, 0, 4), neck=(6, 0, 6), head=(-4, -10, 10),
                               kneeL=(0.2, 0.3, 1.0), kneeR=(0.0, 0.0, 1.0), footL=np.array([0.9, 0.18, 0.16]), footR=np.array([0.93, 0.07, 0.06]),
                               footL_rot=(10, -40, 80), footR_rot=(10, -40, 84), elbowL=(0.2, 1.0, 0.4), elbowR=(-0.4, -0.6, 0.6),
                               handL=np.array([0.06, 0.12, 0.38]), handR=np.array([-0.16, 0.09, 0.6]),
                               curlL=(60.0,), curlR=(70.0,), thumbL=(30.0,), thumbR=(30.0,), jaw=(10, 0, 0), float=(0.0, 0.0, 0.0)), 0.6)  # (the legs a little bent, within her narrow gown)
    side = _rested(mod, sk, b, side)
    laid, along, across = _strewn(mod, sk, side)
    going = dict(knelt, **OVER, hips=(0.14, -0.56, -0.02), hips_rot=(0, 6, 40), chest=(8, 0, 10), head=(4, -4, 14), jaw=(10, 0, 0))
    c.key(28, ease='smooth', **dict(going, **_spilled(mod, sk, going)))
    c.key(37, ease='smooth', footL=np.array([0.8, 0.22, 0.14]), tailF=(-60.0, 0.0, 0.0), tailFL=(-50.0, 0.0, 10.0))  # (the left foot carried over the right leg as she goes over, the gown's front over its thigh)
    c.key(44, ease='smooth', **dict(side, **laid))  # gone over onto her right side, the ropes thrown out over the ground beyond her head
    lying = dict(side, curlL=(72.0,), curlR=(78.0,), **laid)
    c.key(46, ease='smooth', **lying)
    # the great braid leaves her: its root comes away from her head where it lies, and it crawls off alone, knot first
    d0 = 48
    at = root(mod, sk, lying, 'braidR')
    knot = np.asarray(laid['reach_braidR'][:3], float)
    way = knot - at
    way[1] = 0.0
    way /= np.linalg.norm(way)
    c.key(d0, ease='hold', **dict(lying, free=(*at, 0.0)))
    c.key(d0 + 1, ease='hold', **dict(lying, free=(*at, 1.0)))
    for k, fr in enumerate(range(d0 + 6, f + 1, 6)):
        u = (fr - d0) / (f - d0)
        go = way * CRAWL * u ** 1.15
        keys = dict(lying, curlL=(76.0,), curlR=(80.0,), free=(*(at + go * 0.92 + np.array([0.0, 0.03 - at[1], 0.0]) * min(1.0, 3 * u)), 1.0))
        keys.update(sent('braidR', knot + go + [0.0, 0.02 * (1 - u), 0.0], (0.0, 0.05, 0.0)))
        keys['wave_braidR'] = (0.07 * min(1.0, 4 * u), 0.9 * (fr - d0) / 6.0, 1.2)  # writhing as a serpent goes
        c.key(fr, ease='linear', **keys)
    c.layer(_jaw(8, f - 4, size=7.0, beats=5.0))  # a word on the dark lips as she goes, and after
    c.mark(cry=7)
    return c


def arrive(sk, mod):
    """Laid over what she plays as her scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk, hang=False)
    n = 160
    c = Clip('arrive', n, base=b)
    r = rest(b)
    c.key(0, **r)
    held_ = dict(r, chest=(-2, 0, 0), neck=(-2, 3, 0), head=(-3, 5, 3), hair=(0.03, 0.0, 0.1))
    c.key(24, ease='smooth', **held_)  # upright and composed, her eyes on you
    c.key(70, ease='smooth', **dict(held_, head=(-4, -3, -2), hair=(0.06, 0.0, 0.2), **{'rope_' + n_: (0.0, 0.04, -0.03) for n_ in hair.NAMES}))
    c.key(118, ease='smooth', **dict(held_, head=(-2, 4, 2), hair=(0.05, 0.0, 0.16)))  # the coils tightening about her head as she speaks
    c.key(n, ease='smooth', **r)
    c.layer(_jaw(20, 140, size=8.0, beats=11.0))
    c.layer(writhe(n, 0.8, loop=False, f0=0, f1=n))
    for a in FEET:
        c.plant(a, 0, n)
    c.mark(cry=20)
    return c


# the hood: each rope raised and spread about her head (degrees to her left of straight behind, how high its end over her root, how far out)
def phase(sk, mod):
    """Laid over what she plays as a phase begins (`act`)."""
    b = mod.base(sk, hang=False)
    n = 120
    c = Clip('phase', n, base=b)
    r = rest(b)
    c.key(0, **r)
    tall = dict(r, hips=(0.0, 0.02, -0.01), spine=(-3, 0, 0), chest=(-6, 0, 0), neck=(-4, 0, 0), head=(-8, 0, 0), jaw=(8, 0, 0), hair=(0.0, 0.0, 0.1))
    # the ropes, afloat, rise and spread about her head like a hood (`hair`: lifted at their ends and parted), the water's drift moving
    # along them (`float`): all of them together, as they float, so none crosses another
    c.key(10, ease='smooth', **dict(tall, hair=(0.0, 0.05, 0.12), float=(1.0, -0.1, 0.0)))
    c.key(30, ease='smooth', **dict(tall, hair=(0.0, 0.14, 0.34), float=(1.0, -0.3, 0.0)))
    risen = dict(tall, head=(-10, 4, 3), jaw=(10, 0, 0))
    c.key(60, ease='smooth', **dict(risen, hair=(0.0, 0.16, 0.4), float=(1.0, 0.25, 0.0)))
    c.key(84, ease='smooth', **dict(tall, hair=(0.0, 0.14, 0.34), float=(1.0, -0.2, 0.0)))
    c.key(104, ease='smooth', **dict(r, hair=(0.0, 0.04, 0.08), float=(1.0, 0.1, 0.0)))  # (sinking)
    c.key(n, ease='smooth', **r)
    c.layer(_jaw(24, 90, size=6.0, beats=6.0))
    for a in FEET:
        c.plant(a, 0, n)
    c.mark(cry=24)
    return c


def made():
    return (stagger, death, arrive, phase)
