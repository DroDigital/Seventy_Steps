"""
Dr Muñoz's stagger and his fall (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, he is knocked back on his heels,
the hands thrown up and the head snapped back; he steadies, puts a hand flat to his breast, and is upright again. His death is the cold
failing ("The end ... is here", his last note, "Cool Air"): struck, he goes rigid with his hands at his chest; the knees give and he
sags onto them, the head dropping; he sways, and falls forward onto his face, one arm under him and the other flung out before him; the
head turns to its side and he lies so, to melt (the death's own treatment, data/bossDeathsWaking.ts). Lying, he rests on the ground and
not in it (biped.lowest).
"""

from __future__ import annotations

import numpy as np

from biped_blow import reachable, rested, uncarried
from keykit import Clip

from dr_munoz_clips import GAME
from dr_munoz_hands import shift

BREAST = (0.09, 1.26, 0.1)  # the point of his chest his hands go to (dr_munoz_hands.shift: carried with it in his second phase)

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = b['hangL'], b['hangR']
    c = Clip('stagger', f, base=b)
    rest = dict(ZERO, hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(5, ease='out', hips=(0.0, 0.02, -0.07), hips_rot=(-7, 3, 2), spine=(-5, 0, 0), chest=(-10, 4, -3), neck=(-6, 0, 0), head=(-20, 5, -6), jaw=(14, 0, 0),
          hangL=hl + [0.1, 0.3, 0.16], hangR=hr + [-0.12, 0.34, 0.14], curlL=(50,), curlR=(50,), wristL=(-30, 0, 0), wristR=(-30, 0, 0))
    c.key(12, ease='smooth', hips=(0.0, 0.0, -0.08), hips_rot=(-5, 4, 2), spine=(-4, 0, 0), chest=(-8, 6, -3), neck=(-4, 2, 0), head=(-12, 8, -6), jaw=(10, 0, 0),
          hangL=hl + [0.06, 0.24, 0.12], hangR=hr + [-0.1, 0.26, 0.12], curlL=(44,), curlR=(44,), wristL=(-24, 0, 0), wristR=(-24, 0, 0))
    hand = np.array([0.09, 1.26, 0.2]) + shift(mod, sk, BREAST) - mod.base(sk, hang=False)['handL'] + hl  # the left hand flat to his breast
    c.key(20, ease='smooth', hips=(0.0, -0.02, 0.0), hips_rot=(3, -2, 0), spine=(2, 0, 0), chest=(5, -6, 0), neck=(2, -4, 0), head=(8, -10, 2), jaw=(4, 0, 0),
          hangL=hand, hangR=hr + [-0.02, 0.06, 0.04], curlL=(30,), curlR=b['curlR'], wristL=(0, 0, 10), wristR=(0, 0, 0))
    c.key(27, ease='smooth', hips=(0.0, -0.01, 0.0), hips_rot=(1, 0, 0), chest=(2, -2, 0), head=(2, -3, 0), jaw=(0, 0, 0), hangL=hand, curlL=(30,))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    hl, hr = np.asarray(b['handL']), np.asarray(b['handR'])
    fl, fr = np.asarray(b['footL']), np.asarray(b['footR'])
    c = Clip('death', f, base=b)
    rest = dict(ZERO, clavL=(0, 0, 0), clavR=(0, 0, 0), handL=hl, handR=hr, footL=fl, footR=fr, footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], curlL=b['curlL'],
                curlR=b['curlR'], thumbL=b['thumbL'], thumbR=b['thumbR'], wristL=b['wristL'], wristR=b['wristR'], elbowL=b['elbowL'], elbowR=b['elbowR'],
                kneeL=b['kneeL'], kneeR=b['kneeR'], toeL=(0,), toeR=(0,))
    c.key(0, **rest)
    # struck: rigid, the hands drawn up to his chest, the head back
    rigid = dict(rest, hips=(0.0, 0.01, -0.03), chest=(-6, 0, 0), neck=(-4, 0, 0), head=(-14, 4, 0), jaw=(10, 0, 0), handL=np.array([0.13, 1.28, 0.26]) + shift(mod, sk, BREAST),
                 handR=np.array([-0.13, 1.26, 0.26]) + shift(mod, sk, BREAST), curlL=(70,), curlR=(70,), wristL=(-40, 0, 0), wristR=(-40, 0, 0))
    c.key(7, ease='out', **rigid)
    # the knees give: he sags onto them, the head dropping, the hands falling to his thighs
    knees = dict(rest, hips=(0.0, -0.5, -0.1), hips_rot=(10, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(0, 0, 0), head=(6, 4, 2), jaw=(3, 0, 0),
                 handL=np.array([0.24, 0.52, 0.26]), handR=np.array([-0.24, 0.54, 0.24]), curlL=(30,), curlR=(30,),
                 footL=fl + [0.0, 0.04, -0.42], footR=fr + [0.0, 0.04, -0.42], footL_rot=(70, b['footL_rot'][1], 0), footR_rot=(70, b['footR_rot'][1], 0),
                 kneeL=(0.15, -0.3, 1.0), kneeR=(-0.15, -0.3, 1.0))
    knees = rested(mod, sk, b, knees)
    c.key(15, ease='in', **dict(rigid, hips=(0.0, -0.22, -0.06), chest=(4, 0, 0), head=(2, 2, 0), jaw=(4, 0, 0), handL=np.array([0.16, 0.9, 0.24]), handR=np.array([-0.16, 0.92, 0.24]),
                                kneeL=(0.15, -0.1, 1.0), kneeR=(-0.15, -0.1, 1.0)))
    c.key(24, ease='out', **knees)
    c.key(32, ease='smooth', **dict(knees, hips_rot=(12, 3, -3), chest=(14, 4, -3), head=(10, 10, -2)))  # he sways
    # and falls forward onto his face, the left arm crooked beside his head, the right flung out before him
    lying = dict(rest, hips=(0.0, -0.82, 0.6), hips_rot=(86, 4, 0), spine=(2, 0, 0), chest=(2, 0, 0), neck=(-14, 0, 0), head=(-6, -50, 6), jaw=(14, 0, 0),
                 handL=np.array([0.36, 0.06, 1.2]), handR=np.array([-0.5, 0.06, 1.52]), curlL=(50,), curlR=(30,), wristL=(0, 0, 0), wristR=(10, 0, 0),
                 elbowL=(1.0, -0.4, -0.3), elbowR=(-0.4, -1.0, 0.2), footL=fl + [0.02, 0.02, -0.82], footR=fr + [-0.04, 0.02, -0.78],
                 footL_rot=(80, b['footL_rot'][1], 0), footR_rot=(80, b['footR_rot'][1] + 10, 0), kneeL=(0.1, -1.0, 0.1), kneeR=(-0.1, -1.0, 0.1))
    lying = rested(mod, sk, b, uncarried(mod, lying, hips=False))
    c.key(42, ease='in', **dict(knees, hips=np.asarray(knees['hips']) + [0.0, -0.08, 0.26], hips_rot=(46, 4, 0), chest=(10, 2, 0), head=(-4, -20, 2),
                                handL=np.array([0.34, 0.34, 0.86]), handR=np.array([-0.36, 0.34, 0.86]), curlR=(20,)))
    c.key(50, ease='in', **lying)
    c.key(55, ease='out', **dict(lying, hips=np.asarray(lying['hips']) + [0.0, 0.012, 0.0], head=np.asarray(lying['head']) + [-6, 4, 0]))  # he settles
    c.key(62, ease='smooth', **lying)
    last = dict(lying, curlR=(56,), head=np.asarray(lying['head']) + [2, -6, 0])
    c.key(72, ease='smooth', **last)  # the outflung hand closes
    c.key(f, ease='hold', **last)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 12)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death)
