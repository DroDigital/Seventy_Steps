"""
Keziah Mason's stagger and her fall (docs/CREATURE_MODELS.md §8; her table docs/CREATURE_REVIEWS.md §5), on the game's frames for them.
Reeling, she is knocked back on her heels, the claws thrown up and the head snapped back; she steadies, bent again. Her death is the
tale's ("The Dreams in the Witch House", decided 2026-12-05): the crucifix's chain about her throat ("he twisted the chain ... and
tightened it"), her claws at it, the head thrown back on a choked croak; she writhes, the knees give, and she sinks to the floor and
lies still ("he let her rest on the floor where she had fallen"; the chain's burst and the violet light going out are the
death's, data/bossDeathsWaking.ts). Lying, she rests on the ground and not in it (biped.lowest).
"""

from __future__ import annotations

import numpy as np

from biped_blow import reachable, rested, uncarried
from keykit import Clip

from keziah_mason_clips import GAME

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = b['hangL'], b['hangR']
    c = Clip('stagger', f, base=b)
    rest = dict(ZERO, hangL=hl, hangR=hr, curlL=b['curlL'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(5, ease='out', hips=(0.0, 0.02, -0.07), hips_rot=(-8, 3, 2), spine=(-6, 0, 0), chest=(-12, 4, -3), neck=(-6, 0, 0), head=(-16, 5, -6), jaw=(12, 0, 0),
          hangL=hl + [0.08, 0.26, 0.12], hangR=hr + [-0.1, 0.28, 0.1], curlL=(34,), wristL=(-30, 0, 0), wristR=(-30, 0, 0))
    c.key(12, ease='smooth', hips=(0.0, 0.0, -0.08), hips_rot=(-6, 4, 2), spine=(-4, 0, 0), chest=(-9, 6, -3), neck=(-4, 2, 0), head=(-12, 8, -6), jaw=(9, 0, 0),
          hangL=hl + [0.05, 0.2, 0.1], hangR=hr + [-0.08, 0.22, 0.1], curlL=(40,), wristL=(-24, 0, 0), wristR=(-24, 0, 0))
    c.key(21, ease='smooth', hips=(0.0, -0.02, 0.0), hips_rot=(3, -2, 0), spine=(2, 0, 0), chest=(5, -4, 0), neck=(2, -3, 0), head=(6, -6, 2), jaw=(4, 0, 0),
          hangL=hl + [0.02, 0.05, 0.05], hangR=hr + [-0.02, 0.05, 0.04], curlL=(52,), wristL=(0, 0, 0), wristR=(0, 0, 0))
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
    # the chain about her throat: the head thrown back, the left claw at it (on the bowl's handle still), the right flung out from her with the knife
    choked = dict(rest, hips=(0.0, 0.0, -0.04), spine=(-4, 0, 0), chest=(-10, 0, 0), neck=(-8, 0, 0), head=(-18, 0, 0), jaw=(16, 0, 0),
                  handL=np.array([0.2, 1.06, 0.3]), handR=np.array([-0.34, 0.86, 0.16]), elbowL=(0.8, -0.6, 0.0), wristL=(-30, 0, 10))
    c.key(6, ease='out', **dict(choked, handL=np.array([0.26, 0.94, 0.3]), handR=np.array([-0.32, 0.8, 0.2]), head=(-10, 0, 0)))
    c.key(12, ease='smooth', **choked)
    for i, at in enumerate((18, 24, 30, 36)):  # she writhes against it, this way and that, the choked croak in her
        k = 1 if i % 2 else -1
        c.key(at, ease='smooth', **dict(choked, hips=(0.015 * k, -0.02 * i, -0.04), hips_rot=(2, 6 * k, 3 * k), spine=(2, 6 * k, 3 * k), chest=(-8 + 2 * i, 10 * k, 5 * k),
                                       head=(-16, -8 * k, 6 * k), jaw=(18 - 2 * i, 0, 0), handL=np.array([0.2, 1.04 - 0.02 * i, 0.3 + 0.02 * k]),
                                       handR=np.array([-0.34 - 0.02 * k, 0.86 - 0.03 * i, 0.16 + 0.03 * k])))
    knees = dict(rest, hips=(0.0, -0.44, -0.08), hips_rot=(10, 0, 0), spine=(8, 0, 0), chest=(6, 0, 0), neck=(0, 0, 0), head=(-8, 4, 2), jaw=(12, 0, 0),
                 handL=np.array([0.18, 0.64, 0.3]), handR=np.array([-0.32, 0.44, 0.24]),
                 footL=fl + [0.01, 0.0, -0.34], footR=fr + [-0.01, 0.0, -0.34], footL_rot=(86, b['footL_rot'][1], 0), footR_rot=(86, b['footR_rot'][1], 0),
                 kneeL=(0.15, -0.3, 1.0), kneeR=(-0.15, -0.3, 1.0))
    knees = rested(mod, sk, b, knees)
    c.key(48, ease='in', **knees)  # the knees give, she sinks
    lying = dict(rest, hips=(0.0, -0.74, 0.56), hips_rot=(92, 4, 0), spine=(-4, 0, 0), chest=(6, 0, 0), neck=(-12, 0, 0), head=(-8, -46, 6), jaw=(16, 0, 0),
                 handL=np.array([0.34, 0.07, 1.04]), handR=np.array([-0.34, 0.07, 1.08]), curlL=(70,), curlR=(74,), wristL=(0, 0, 0), wristR=(0, 0, 0),
                 elbowL=(1.0, -0.4, -0.3), elbowR=(-1.0, -0.4, -0.3),
                 footL=fl + [0.02, 0.02, -0.72], footR=fr + [-0.04, 0.02, -0.7], footL_rot=(80, b['footL_rot'][1], 0), footR_rot=(80, b['footR_rot'][1] + 10, 0),
                 kneeL=(0.1, -1.0, 0.1), kneeR=(-0.1, -1.0, 0.1))
    lying = rested(mod, sk, b, uncarried(mod, lying, hips=False))
    c.key(58, ease='in', **dict(knees, hips=np.asarray(knees['hips']) + [0.0, -0.06, 0.22], hips_rot=(46, 4, 0), chest=(12, 2, 0), head=(-4, -20, 2),
                                handL=np.array([0.3, 0.32, 0.74]), handR=np.array([-0.36, 0.26, 0.7])))
    c.key(66, ease='in', **lying)  # forward onto the floor, where she lies still
    c.key(70, ease='out', **dict(lying, hips=np.asarray(lying['hips']) + [0.0, 0.01, 0.0]))
    c.key(f, ease='hold', **lying)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 38)
    return c.layer(reachable(mod, sk))
