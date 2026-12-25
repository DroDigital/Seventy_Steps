"""
Wilbur Whateley's stagger, his fall, his coming and his phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for them. The
tale gives his end: "The thing that lay half-bent on its side in a foetid pool of greenish-yellow ichor"; "It was still alive, and
twitching silently and spasmodically while its chest heaved"; the words "N'gai, n'gha'ghaa, bugg-shoggog, y'hah; Yog-Sothoth,
Yog-Sothoth" in no human voice; "the great black eyes fell in"; and of his coat, "complete and tightly buttoned attire, the disarrangement
or threatened disarrangement of which always seemed to fill him with anger and alarm". Every pose and timing beyond those words is
invented, fitting (the sheet lists it).

Reeling (`stagger`), he is jarred, the head thrown back, the long arms flung out, and he gathers himself (made for each phase). His fall
(`death`, in his second phase, the only one he dies in): struck, his head thrown back and his mouth wide, the feelers flung up, he sinks
to his knees, the feelers spilling over the ground before him, and goes over onto his right side, half-bent; there he lies twitching,
his chest heaving, his lips moving on words, the feelers stirring and going still, the trunk last. His coat's skirts are keyed as he
kneels and falls, as Joseph Curwen's are. His coming (`arrive`, bid by his scene): bent over the book in his hand, he turns a page and
lifts his dark eyes to you as he speaks. His phase's change (`phase`): he tucks the book under his arm, hunches and strains, shuddering,
and the buttoned coat bursts: its front flung wide, its skirts thrown back, its back torn down the seam; the saurian legs swell out of
the trousers as he sags onto them, the feelers gush out of his belly in ichor and lash out all about him, the trunk lifted behind him,
the hip eyes open, and they sink to hang and stir (rework 1: each on its own beat, the author's "smooth but visceral").
"""

from __future__ import annotations

import numpy as np

import biped
from biped_blow import place, point, pose_of, uncarried
from keykit import Channels, Clip

import wilbur_whateley_feelers as feelers
from wilbur_whateley_clips import FEET, GAME
from wilbur_whateley_poses import bearing, rest, root, sent, stir


def _jaw(f0, f1, size=10.0, beats=4.0, base=2.0):
    """A layer: his thick lips moving on words (his lines are recorded: the game plays them; the jaw only moves)."""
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
    jarred = dict(r, hips=(0.0, 0.01, -0.08), hips_rot=(-7, 4, 3), spine=(-5, 0, 0), chest=(-11, 5, -4), neck=(-6, 0, 0), head=(-15, 8, -8), jaw=(13, 0, 0),
                  elbowL=(0.8, 0.3, -0.5), elbowR=(-0.8, 0.3, -0.5), curlL=(10.0,), curlR=(10.0,), feel=(-0.15, 0.1, 0.12), tail=(-0.12, 0.0, 0.1))
    jarred = place(mod, sk, jarred, 'L', 'palmL', [0.85, 1.5, 0.2])
    jarred = place(mod, sk, jarred, 'R', 'palmR', [-0.85, 1.52, 0.18])  # jarred, the long arms flung out
    c.key(6, ease='out', **jarred)
    c.key(16, ease='smooth', **dict(jarred, hips=(0.0, 0.0, -0.05), chest=(-6, 3, -3), head=(-7, 5, -5), jaw=(6, 0, 0), feel=(0.06, 0.04, 0.0), tail=(0.04, 0.0, 0.0)))
    c.key(25, ease='smooth', **dict(r, chest=(3, -2, 0), head=(3, -3, 2)))
    c.key(f, ease='smooth', **r)
    c.layer(stir(f, 0.8, loop=False, f0=0, f1=f, phase=5.0))
    for a in FEET:
        c.plant(a, 0, f)
    return c


def _rested(mod, sk, b, keys, lift=0.004):
    """A lying pose's hips set so that his trunk's lowest point rests on the ground (the feelers and the limbs are laid by their own keys)."""
    ch = Channels({k: np.asarray(v, float) for k, v in {**b, **keys}.items()})
    low = biped.lowest(mod, sk, ch, skip=(*feelers.ALL, 'book', 'coatL', 'coatR', *[n + s for s in 'LR' for n in ('arm', 'fore', 'shin', 'foot', 'toe', 'hand', 'th', 'f1', 'f2')]))
    out = dict(keys)
    out['hips'] = np.asarray(keys['hips'], float) + [0.0, lift - low, 0.0]
    return out


_RANK = {n: i for i, n in enumerate(sorted(feelers.FEELS, key=lambda n: feelers.joints(n)[-1][0]))}  # each feeler's place across him


_FAR = {'feeler9': 0.6, 'feeler8': 1.15}  # (the lowest, from the middle, laid short; the outermost of the upper row long: no two meet)


def _spilled(mod, sk, keys, w=1.0, far=0.85, high=0.0, turn=0.0, fan=0.9, focus=0.0, over=False):
    """The feelers spilled over the ground before him, each fanned a little to its own side as it hangs, `far` of its length out, the way
    his front faces (`turn`: degrees to his left of ahead, as he goes over onto his right side); the trunk laid behind him."""
    c, s = np.cos(np.radians(turn)), np.sin(np.radians(turn))
    roots = {name: root(mod, sk, keys, name) * [1.0, 0.0, 1.0] for name in feelers.FEELS}
    middle = np.mean(list(roots.values()), axis=0) - np.array([s, 0.0, c]) * focus
    out = {}
    for k, name in enumerate(feelers.NAMES):
        at = root(mod, sk, keys, name)
        if name == feelers.TRUNK:
            way = np.array([0.15, 0.0, -1.0])
        else:
            x = feelers.joints(name)[-1][0]
            way = np.array([fan * x, 0.0, 1.0])
        way = np.array([way[0] * c + way[2] * s, 0.0, way[2] * c - way[0] * s])
        if focus and name != feelers.TRUNK:
            ahead = np.array([s, 0.0, c])
            spread = way - ahead * (way @ ahead)  # (lying, each also laid out from one point behind his belly as its root lies across him:
            way = (roots[name] - middle) / np.linalg.norm(roots[name] - middle) + spread  # the two rows apart, then each by its place)
        way /= np.linalg.norm(way)
        to = np.array([at[0], 0.04, at[2]]) + way * far * (_FAR.get(name, 1.0) if over else 1.0) * feelers.length(name)
        out.update(sent(name, to, (0.0, 0.1 + high, 0.0), w))
    return out


def _kept(mod, sk, was, keys, s, anchor, bone='chest'):
    """`keys` with the `s` hand where it was against `bone` in the pose `was` (held to him as he goes over)."""
    from rig import qinv, qrot
    b = sk.index(bone)
    q0, p0 = pose_of(mod, sk, was)
    q1, p1 = pose_of(mod, sk, keys)
    at = qrot(qinv(q0[b]), point(mod, sk, was, anchor) - p0[b])
    return place(mod, sk, keys, s, anchor, p1[b] + qrot(q1[b], at))


SKIRTS = {'tailB': (40.0, 0.0, 0.0), 'tailBL': (35.0, 0.0, 12.0), 'tailBR': (35.0, 0.0, -12.0), 'tailF': (-20.0, 0.0, 0.0),
          'tailFL': (-16.0, 0.0, 10.0), 'tailFR': (-16.0, 0.0, -10.0), 'tailL': (0.0, 0.0, 18.0), 'tailR': (0.0, 0.0, -18.0)}
# the coat's skirts laid out behind his knelt heels and over his knees as he sinks (as Joseph Curwen's): hung straight down from hips so
# low they would go into the ground, and the game's cloth, kept above it, folded forward through his thighs
OVER = {'tailR': (-30.0, 0.0, -25.0), 'tailFR': (0.0, 0.0, -15.0), 'tailF': (10.0, 0.0, 0.0)}  # (as he goes over: off his right thigh)
LAID = {'tailF': (-25.0, 0.0, 0.0), 'tailFL': (-20.0, 0.0, 8.0), 'tailFR': (-20.0, 0.0, -8.0), 'tailB': (20.0, 0.0, 0.0)}  # (as he lies: over his bent knees)


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False, stage=1)
    c = Clip('death', f, base=b)
    r = rest(b)
    hung = {k: (0.0, 0.0, 0.0) for k in SKIRTS}
    c.key(0, **r, **hung)
    struck = dict(r, hips=(0.0, 0.02, -0.07), hips_rot=(-9, -5, 0), spine=(-7, 0, 0), chest=(-13, -5, 0), neck=(-8, 0, 0), head=(-20, -8, 4), jaw=(20, 0, 0),
                  elbowL=(0.8, 0.3, -0.5), elbowR=(-0.8, 0.3, -0.5), curlL=(40.0,), curlR=(40.0,), feel=(-0.1, 0.3, 0.3), tail=(-0.1, 0.0, 0.25))
    struck = place(mod, sk, struck, 'L', 'palmL', [0.8, 1.7, 0.3])
    struck = place(mod, sk, struck, 'R', 'palmR', [-0.75, 1.75, 0.32])  # struck: the head thrown back, the mouth wide, the feelers flung up
    c.key(7, ease='out', **struck, **hung)
    knelt = dict(r, **SKIRTS, hips=(0.0, -0.66, -0.12), hips_rot=(12, 0, 4), spine=(8, 0, 0), chest=(10, 0, 4), neck=(6, 0, 0), head=(10, 6, 8), jaw=(10, 0, 0),
                 kneeL=(0.3, -0.2, 1.0), kneeR=(-0.3, -0.2, 1.0), footL=np.asarray(r['footL']) + [0.0, 0.0, -0.42], footR=np.asarray(r['footR']) + [0.0, 0.0, -0.44],
                 footL_rot=(50, 0, 0), footR_rot=(50, 0, 0), elbowL=(0.7, 0.0, -0.4), elbowR=(-0.7, 0.0, -0.4), curlL=(50.0,), curlR=(50.0,))
    knelt = place(mod, sk, knelt, 'L', 'palmL', [0.75, 1.35, 0.4])
    knelt = place(mod, sk, knelt, 'R', 'palmR', [-1.05, 0.12, 0.8])  # sunk to his knees, his right hand on the ground, his left clutched to him
    c.key(22, ease='smooth', **dict(knelt, **_spilled(mod, sk, knelt, far=1.0, high=0.15)))
    side = uncarried(mod, dict(r, **dict(hung, **LAID), hips=(0.4, -0.95, 0.0), hips_rot=(-6, 8, 84), spine=(-8, 0, 0), chest=(-8, 0, 14), neck=(4, 0, 6), head=(-4, -10, 10),
                               kneeL=(0.2, 0.3, 1.0), kneeR=(0.0, 0.0, 1.0), footL=np.array([1.25, 0.34, -0.42]), footR=np.array([1.25, 0.08, -0.32]),
                               footL_rot=(10, -40, 80), footR_rot=(10, -40, 84), elbowL=(0.0, 0.8, -0.4), elbowR=(-0.6, 0.3, 0.6),
                               handL=np.array([0.45, 0.62, 0.72]), handR=np.array([0.0, 0.09, 1.15]),
                               curlL=(20.0,), curlR=(70.0,), thumbL=(10.0,), thumbR=(30.0,), jaw=(14, 0, 0)), 0.5)  # (half-bent: his stoop kept)
    side = _rested(mod, sk, b, side)
    side = _kept(mod, sk, knelt, side, 'L', 'palmL')  # his left hand still clutched to his chest
    laid = _spilled(mod, sk, side, far=0.7, high=0.2, turn=35.0, focus=0.3, over=True)
    going = dict(knelt, **OVER, hips=(0.2, -0.8, -0.06), hips_rot=(-6, 6, 40), spine=(0, 0, 0), chest=(0, 0, 10), head=(4, -4, 14), jaw=(12, 0, 0),
                 elbowL=(0.4, 0.5, -0.4))
    going = _kept(mod, sk, knelt, going, 'L', 'palmL')
    c.key(30, ease='smooth', **dict(going, **_spilled(mod, sk, going, far=0.75, high=0.15, turn=35.0, over=True)))
    mid = {k: (np.asarray(v, float) + np.asarray(side[k], float)) / 2 for k, v in going.items() if k in side and np.shape(v) == np.shape(side[k])}
    c.key(37, ease='smooth', **dict(mid, **_spilled(mod, sk, mid, far=0.72, high=0.18, turn=35.0, focus=0.6, over=True)))  # (half over)
    c.key(44, ease='smooth', **dict(side, **laid))  # gone over onto his right side, half-bent, the feelers thrown out over the ground
    # there he lies twitching, his chest heaving, the feelers stirring and going still
    for k, fr in enumerate(range(48, f, 6)):
        u = (fr - 44) / (f - 44)
        heave = (1.0 - u) * (3.0 if k % 2 else -1.0)
        twitch = {('rope_' + n): np.array([0.05 * np.sin(2.1 * k + j), 0.06 * (1.0 - u) * max(0.0, np.sin(1.7 * k + 0.9 * j)), 0.0]) for j, n in enumerate(feelers.NAMES)}
        c.key(fr, ease='smooth', **dict(side, **laid, chest=np.asarray(side['chest'], float) + [heave, 0.0, 0.0], curlL=(20.0 + 6 * u,), curlR=(70.0 + 8 * u,), **twitch))
    c.key(f, ease='smooth', **dict(side, **laid, curlL=(26.0,), curlR=(80.0,)))
    c.layer(_jaw(10, f - 6, size=9.0, beats=6.0))  # the words in no human voice, as he goes, and after
    c.mark(cry=7)
    return c


def arrive(sk, mod):
    """Laid over what he plays as his scene bids (render/models/modelPlayer.ts `act`): bent over the book, he turns a page and lifts his
    eyes as he speaks; the whippoorwills call again (the scene's, 3.2 s) and he hearkens to them, the head cocked and the teeth bared, for
    they are waiting on him; and he shuts his free hand on the page and bends down to you over the book."""
    b = mod.base(sk, hang=False)
    n = 372
    c = Clip('arrive', n, base=b)
    r = rest(b)
    c.key(0, **r)
    reading = dict(r, neck=(6, 0, 0), head=(8, 0, 0), elbowL=(0.6, -0.2, -0.6), elbowR=(-0.6, -0.2, -0.6))
    reading = place(mod, sk, reading, 'L', 'palmL', [0.3, 1.80, 0.84])
    reading = place(mod, sk, reading, 'R', 'clawR', [0.06, 1.68, 0.94])  # the book raised before him, the right hand at its page
    c.key(26, ease='smooth', **reading)
    turned = place(mod, sk, reading, 'R', 'clawR', [0.34, 1.72, 0.92])
    c.key(44, ease='smooth', **turned)  # the page turned
    c.key(58, ease='smooth', **reading)
    up = dict(reading, neck=(-4, 0, 0), head=(-6, 4, 2))
    c.key(80, ease='smooth', **up)  # the dark eyes lifted to you
    c.key(130, ease='smooth', **dict(up, head=(-4, -3, -2)))
    c.key(182, ease='smooth', **dict(up, head=(-4, 2, 1)))
    hearkens = dict(up, hips_rot=(-3, 0, -1), chest=(-5, -6, -2), neck=(-6, -8, -4), head=(-12, -16, -13))
    c.key(202, ease='smooth', **hearkens)  # the head cocked to the birds
    c.key(238, ease='smooth', **dict(hearkens, head=(-13, -18, -14), jaw=(10, 0, 0)))  # and it pleases him
    over = dict(reading, hips=(0.0, -0.05, 0.05), hips_rot=(7, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(4, 0, 0), head=(-16, 0, 3), jaw=(4, 0, 0))
    over = place(mod, sk, over, 'L', 'palmL', [0.3, 1.66, 1.00])
    over = place(mod, sk, dict(over, curlR=(50,)), 'R', 'clawR', [0.05, 1.56, 1.08])
    c.key(276, ease='smooth', **over)  # bent down to you over it, the claw shut on the page
    c.key(312, ease='smooth', **dict(over, head=(-17, 3, -3), jaw=(8, 0, 0)))
    c.key(n, ease='smooth', **r)
    c.layer(_jaw(78, 178, size=9.0, beats=14.0))
    for a in FEET:
        c.plant(a, 0, n)
    c.mark(cry=80)
    return c


TUCK = [0.62, 2.05, 0.0]  # where his left palm puts the book under his arm (and takes it again): lifted up under it (2026-12-13, was (0.56, 1.76, -0.04): the book now hangs below his claw, and there it lay in his thigh)
SWAP = 64  # the frame of `phase` from which the game plays his second phase's clips under it (modelPlayer.ts: its `swap` marker)
BURST = (34, 40)  # the coat bursts over these frames
LEGS = (36, 49, 57)  # (rework 1) the saurian legs swell out of the trousers, past their size, and settle
BARE = (38, 52)  # the trousers and the boots drawn in under the fur as the legs swell
OUT = (40, 52)  # the feelers spill out of his belly (the `stowed` morph let go: the coat already open), a gush that slows
EYES = (52, 59, 64)  # the hip eyes open last, bulging, and settle
SAG = (47, 54)  # he sinks onto the swelling legs, the knees buckling, and rises on them taller


def _shudder(f0, f1, f2, size=4.0):
    """A layer: his body shuddering as it changes, from `f0` to its height at `f1` (the coat bursting), dying away by `f2`: the spine,
    the chest, the neck and the head jerked on uneven beats of six to nine a second, the hips jolted."""
    from math import exp, pi, sin

    def layer(f, ch):
        if not f0 < f < f2:
            return
        if f < f1:
            env = sin(0.5 * pi * (f - f0) / (f1 - f0)) ** 2
        else:
            u = (f - f1) / (f2 - f1)
            env = exp(-2.5 * u) * (1.0 - u)
        for k, (bone, scale) in enumerate((('spine', 0.6), ('chest', 1.0), ('neck', 0.5), ('head', 0.8))):
            a = size * env * scale
            ch.add(bone, (a * sin(0.71 * f + 1.3 * k), 0.6 * a * sin(0.97 * f + 0.7 * k), 0.5 * a * sin(0.83 * f + 2.1 * k)))
        ch.add('hips', (0.0, 0.008 * env * sin(0.89 * f), 0.0))
    return layer


def _posed(keys):
    """A pose's keys without its morphs: the change's morphs are keyed apart, each on its own beat."""
    return {k: v for k, v in keys.items() if not k.startswith('morph_')}


def _feelers_only(keys):
    return {k: v for k, v in keys.items() if k.startswith(('reach_', 'wave_', 'rope_'))}


def phase(sk, mod):
    """Laid over what he plays as his second phase begins (`act`), from his first phase's carried pose to his second's. (Rework 1: the
    author's "smooth but visceral".) Each part of the change on its own eased, overlapping beat: hunched and straining, shuddering more
    and more, the coat bursts as he roars, the long arms flung wide; the saurian legs swell out of the trousers past their size as he
    sags onto them, the knees buckling, and settle as he rises on them taller; the feelers gush out of his belly and, once whole, lash out
    all about him writhing, the trunk lifted behind; the hip eyes open last, bulging. Its sounds and the ichor are marked where the
    motion makes them (`snd_*`, `gore_*`: data/creatureFoley.ts)."""
    b0 = mod.base(sk, hang=False, stage=0)
    b1 = mod.base(sk, hang=False, stage=1)
    n = 150
    c = Clip('phase', n, base=b0)
    r0, r1 = rest(b0), rest(b1)
    c.key(0, **r0)
    tuck = place(mod, sk, dict(r0, elbowL=(0.9, 0.1, -0.3)), 'L', 'palmL', TUCK)
    c.key(10, ease='smooth', **tuck)  # the book brought up under his left arm
    tucked = dict(tuck, book=(0.0,))
    c.key(20, ease='smooth', **tucked)
    strain = dict(tucked, hips=(0.0, -0.05, 0.0), spine=(6, 0, 0), chest=(10, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), jaw=(4, 0, 0), curlL=(60.0,), curlR=(60.0,))
    strain = place(mod, sk, strain, 'R', 'palmR', [-0.5, 1.45, 0.42])
    strain = place(mod, sk, strain, 'L', 'palmL', [0.5, 1.45, 0.42])  # hunched, straining, the fists before his belly
    c.key(BURST[0], ease='smooth', **_posed(strain))
    flung = dict(r1, hips=(0.0, 0.02, -0.04), spine=(-6, 0, 0), chest=(-12, 0, 0), neck=(-8, 0, 0), head=(-18, 0, 0), jaw=(22, 0, 0), curlL=(0.0,), curlR=(0.0,),
                 feel=(0.0, 0.0, 0.0))
    flung = place(mod, sk, flung, 'L', 'palmL', [1.15, 1.95, -0.2])
    flung = place(mod, sk, flung, 'R', 'palmR', [-1.15, 1.95, -0.2])  # the coat burst open, the long arms flung wide and back, the head thrown back
    c.key(BURST[1], ease='out', **_posed(flung))
    sagged = {k: v for k, v in _posed(flung).items() if k != 'hips'}
    sagged.update(spine=(5, 0, 0), chest=(-2, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0), jaw=(14, 0, 0))
    c.key(SAG[0], ease='smooth', **sagged)  # slumping forward as the legs swell under him
    c.key(SAG[0], ease='smooth', hips=(0.0, -0.09, 0.0))  # the knees buckling (his feet planted: the legs bend)
    c.key(SAG[1], ease='smooth', hips=(0.0, 0.05, -0.05))  # and rising on them, taller
    c.key(OUT[1], ease='linear', **_feelers_only(r1))  # the feelers hang, whole, as they leave the coat: no chain swings till then
    c.key(BURST[0], ease='linear', morph_burst=(0.0,))
    c.key(BURST[1], ease='snap', morph_burst=(1.0,))  # the buttons and the seams give at once
    c.key(LEGS[0], ease='linear', morph_legs=(1.0,))
    c.key(LEGS[1], ease='smooth', morph_legs=(-0.1,))  # swelling past their size
    c.key(LEGS[2], ease='smooth', morph_legs=(0.0,))
    c.key(BARE[0], ease='linear', morph_bare=(0.0,))
    c.key(BARE[1], ease='smooth', morph_bare=(1.0,))
    c.key(OUT[0], ease='linear', morph_stowed=(1.0,))
    c.key(OUT[1], ease='out', morph_stowed=(0.0,))  # a gush, slowing as they come whole
    c.key(EYES[0], ease='linear', morph_eyes=(1.0,))
    c.key(EYES[1], ease='out', morph_eyes=(-0.15,))  # bulging out of the hips
    c.key(EYES[2], ease='smooth', morph_eyes=(0.0,))
    ring = {}
    for k, name in enumerate(feelers.NAMES):  # lashed out all about him, the trunk lifted behind
        if name == feelers.TRUNK:
            ring.update(sent(name, (0.0, 1.9, -1.6), (0.0, 0.3, -0.2)))
        else:
            ring.update(sent(name, bearing(-80.0 + 160.0 * k / 9.0, 1.85, 1.2 + 0.15 * (k % 3)), (0.0, 0.25, 0.0)))
    lashed = _posed(dict(flung, **ring))
    c.key(62, ease='out', **dict(lashed, **{f'wave_{nm}': (0.16, 0.0, 2.0) for nm in feelers.NAMES}))  # writhing hard as they come free
    c.key(72, ease='smooth', **{f'wave_{nm}': (0.13, 3.5, 1.8) for nm in feelers.NAMES})
    c.key(84, ease='smooth', **dict(lashed, jaw=(16, 0, 0), **{f'wave_{nm}': (0.1, 6.0, 1.5) for nm in feelers.NAMES}))
    sink = {('reach_' + nm): np.array([*np.asarray(ring['reach_' + nm][:6]), 0.0]) for nm in feelers.NAMES}
    c.key(118, ease='smooth', **dict(_posed(r1), head=(-4, 0, 0), jaw=(4, 0, 0), **sink))  # they sink to hang
    c.key(n, ease='smooth', **r1)
    c.layer(_jaw(BURST[1], 100, size=8.0, beats=5.0))
    c.layer(_shudder(22, BURST[1], 78, size=4.5))
    c.layer(stir(n, 0.8, loop=False, f0=OUT[1], f1=n, phase=7.0))
    for a in FEET:
        c.plant(a, 0, n)
    c.mark(cry=BURST[1], swap=SWAP, snd_strain=24, snd_burst=BURST[0] + 2, snd_spill=OUT[0] + 2, snd_crack=[LEGS[0] + 6, LEGS[1] - 2],
           snd_eyes=EYES[0] + 3, gore_spine=OUT[0] + 1, gore_thighL=LEGS[0] + 8, gore_thighR=LEGS[0] + 9)
    return c


def made():
    from wilbur_whateley_poses import staged
    return (stagger, staged(stagger), death, arrive, phase)
