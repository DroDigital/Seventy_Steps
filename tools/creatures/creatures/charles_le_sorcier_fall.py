"""
Charles le Sorcier's curse, his stagger and his fall (docs/CREATURE_MODELS.md §8; his table docs/CREATURE_REVIEWS.md §3), on the
game's frames for them. The curse is his father's, spoken ("May ne'er a noble of thy murd'rous line / Survive to reach a greater age
than thine!", "The Alchemist"): he draws himself up out of his stoop, the head raised and the arms at his sides, and speaks it; then
sinks into his stoop again. Reeling, he is knocked back on his heels, the hands thrown up and the head snapped back; he steadies, bent
again. His death is the tale's: he "raised a glass phial with the evident intent of ending my life", and the torch flung at him
burned him: the right hand high with the phial and the left flung up before his face, he writhes as the tunic takes fire, lets the
phial fall (it breaks at his feet, data/bossDeathsWaking.ts, at 0.4 of the fall), raises his head and shrieks, and goes down onto his
knees and over onto his face, the arms drawn up beside his head, "the distorted and blackened form" (the burning is the death's treatment).
Lying, he rests on the ground and not in it (biped.lowest).
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import biped
from biped_blow import held, reachable, rested, uncarried
from keykit import Clip

from charles_le_sorcier_clips import GAME

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


def charles_curse(sk, mod):
    m = GAME['moves']['charles_curse']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('charles_curse', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    up = uncarried(mod, dict(rest, curlL=(52,), curlR=(54,), thumbL=(20,), thumbR=(20,)), share=0.85)  # out of his stoop, upright
    up['head'] = np.asarray(up['head'], float) + [-8, 0, 0]  # the head raised
    for s in 'LR':  # the arms at his sides, as the upright trunk carries the shoulders
        up['hand' + s] = biped.shoulder(mod, sk, up, s) + np.array(mod.HANG[s]) * [1.6, 1.0, 0.5]  # (out from the tunic's skirts)
    c.key(s0 - 18, ease='smooth', **up)
    c.key(s0 - 4, ease='smooth', **dict(up, chest=np.asarray(up['chest'], float) + [-2, 0, 0], jaw=(6, 0, 0)))
    c.key(s1 + 10, ease='smooth', **dict(up, jaw=(4, 0, 0)))
    c.key(f - 8, ease='smooth', **rest)
    c.key(f, ease='smooth', **rest)

    def words(fr, ch):  # the curse spoken: two lines, the mouth opening wide on their vowels
        if s0 - 4 <= fr <= s1 + 6:
            k = (fr - s0 + 4) / (s1 - s0 + 10)
            ch.add('jaw', (8.0 * max(0.0, sin(tau * k * 7.0)) + 4.0 * max(0.0, sin(tau * k * 11.0 + 0.8)), 0.0, 0.0))
            ch.add('head', (-1.5 * sin(tau * k * 2.0), 1.5 * sin(tau * k * 1.5), 0.0))
    c.layer(words)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=s0 - 2)
    return c.layer(reachable(mod, sk))


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = b['hangL'], b['hangR']
    c = Clip('stagger', f, base=b)
    rest = dict(ZERO, hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(5, ease='out', hips=(0.0, 0.02, -0.08), hips_rot=(-8, 3, 2), spine=(-6, 0, 0), chest=(-12, 4, -3), neck=(-6, 0, 0), head=(-18, 5, -6), jaw=(14, 0, 0),
          hangL=hl + [0.1, 0.32, 0.18], hangR=hr + [-0.12, 0.36, 0.16], curlL=(20,), curlR=(20,), wristL=(-30, 0, 0), wristR=(-30, 0, 0))
    c.key(12, ease='smooth', hips=(0.0, 0.0, -0.09), hips_rot=(-6, 4, 2), spine=(-4, 0, 0), chest=(-9, 6, -3), neck=(-4, 2, 0), head=(-12, 8, -6), jaw=(10, 0, 0),
          hangL=hl + [0.06, 0.26, 0.14], hangR=hr + [-0.1, 0.28, 0.14], curlL=(28,), curlR=(28,), wristL=(-24, 0, 0), wristR=(-24, 0, 0))
    c.key(21, ease='smooth', hips=(0.0, -0.02, 0.0), hips_rot=(3, -2, 0), spine=(2, 0, 0), chest=(5, -4, 0), neck=(2, -3, 0), head=(6, -6, 2), jaw=(4, 0, 0),
          hangL=hl + [0.02, 0.06, 0.06], hangR=hr + [-0.02, 0.06, 0.04], curlL=(48,), curlR=(50,), wristL=(0, 0, 0), wristR=(0, 0, 0))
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
    # the phial raised high in the right hand, the left flung up before his face as the torch takes him
    raised = dict(rest, hips=(0.0, 0.0, -0.04), spine=(-3, 0, 0), chest=(-8, -6, 0), neck=(-2, 0, 0), head=(-6, 10, 0), jaw=(6, 0, 0),
                  handR=np.array([-0.24, 1.86, 0.12]), curlR=(70,), thumbR=(44,), wristR=(-20, 0, 0), elbowR=(-0.8, 0.0, -0.6),
                  handL=np.array([0.22, 1.5, 0.46]), curlL=(20,), wristL=(-40, 0, 20), elbowL=(0.8, -0.6, 0.0))
    c.key(5, ease='smooth', **dict(raised, handR=np.array([-0.56, 1.5, 0.14]), elbowR=(-0.8, 0.0, -0.6), handL=np.array([0.3, 1.2, 0.3]), chest=(-4, -3, 0), head=(-3, 5, 0)))  # (out from his side, then up: the elbow never flips)
    c.key(9, ease='out', **raised)
    for i, at in enumerate((12, 18, 24, 30)):  # he writhes in the fire, this way and that
        k = 1 if i % 2 else -1
        c.key(at, ease='smooth', **dict(raised, hips=(0.02 * k, -0.02 * i, -0.04), hips_rot=(2, 8 * k, 3 * k), spine=(2, 8 * k, 4 * k), chest=(-2 + 3 * i, 14 * k, 6 * k),
                                       head=(-4, -10 * k, 8 * k), jaw=(14, 0, 0), handR=np.array([-0.28 + 0.03 * k, 1.84 - 0.01 * i, 0.18]),
                                       handL=np.array([0.22, 1.42 - 0.03 * i, 0.44 + 0.02 * k]), curlL=(30 + 10 * (i % 2),)))
    c.key(33, ease='out', **dict(raised, hips=(0.0, -0.08, -0.04), chest=(6, 0, 0), head=(-2, 0, 0), jaw=(10, 0, 0), handR=np.array([-0.28, 1.74, 0.19]),
                                 curlR=(8,), thumbR=(6,), wristR=(10, 0, 0), handL=np.array([0.22, 1.36, 0.4])))  # the phial let fall
    shriek = dict(rest, hips=(0.0, -0.06, -0.06), hips_rot=(-6, 0, 0), spine=(-6, 0, 0), chest=(-14, 0, 0), neck=(-10, 0, 0), head=(-26, 0, 0), jaw=(30, 0, 0),
                  handL=np.array([0.3, 1.3, 0.12]), handR=np.array([-0.3, 1.3, 0.12]), curlL=(80,), curlR=(80,), thumbL=(40,), thumbR=(40,),
                  wristL=(-20, 0, 0), wristR=(-20, 0, 0))
    c.key(40, ease='smooth', **shriek)  # the head raised, and he shrieks
    c.key(47, ease='smooth', **dict(shriek, head=(-28, 2, 0), jaw=(32, 0, 0)))
    knees = dict(rest, hips=(0.0, -0.54, -0.1), hips_rot=(12, 0, 0), spine=(10, 0, 0), chest=(10, 0, 0), neck=(2, 0, 0), head=(4, 4, 2), jaw=(14, 0, 0),
                 handL=np.array([0.2, 0.62, 0.3]), handR=np.array([-0.2, 0.64, 0.3]), curlL=(70,), curlR=(70,),
                 footL=fl + [0.01, 0.0, -0.4], footR=fr + [-0.01, 0.0, -0.4], footL_rot=(88, b['footL_rot'][1], 0), footR_rot=(88, b['footR_rot'][1], 0),
                 kneeL=(0.15, -0.3, 1.0), kneeR=(-0.15, -0.3, 1.0))
    knees = rested(mod, sk, b, knees)
    c.key(56, ease='in', **knees)  # the knees give
    lying = dict(rest, hips=(0.0, -0.86, 0.66), hips_rot=(84, 4, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(-12, 0, 0), head=(-8, -46, 6), jaw=(20, 0, 0),
                 handL=np.array([0.38, 0.07, 1.24]), handR=np.array([-0.4, 0.07, 1.28]), curlL=(80,), curlR=(80,), thumbL=(40,), thumbR=(40,),
                 wristL=(0, 0, 0), wristR=(0, 0, 0), elbowL=(1.0, -0.4, -0.3), elbowR=(-1.0, -0.4, -0.3),
                 footL=fl + [0.02, 0.02, -0.86], footR=fr + [-0.04, 0.02, -0.82], footL_rot=(80, b['footL_rot'][1], 0), footR_rot=(80, b['footR_rot'][1] + 10, 0),
                 kneeL=(0.1, -1.0, 0.1), kneeR=(-0.1, -1.0, 0.1))
    lying = rested(mod, sk, b, uncarried(mod, lying, hips=False))
    c.key(63, ease='in', **dict(knees, hips=np.asarray(knees['hips']) + [0.0, -0.08, 0.26], hips_rot=(46, 4, 0), chest=(12, 2, 0), head=(-4, -20, 2),
                                handL=np.array([0.34, 0.36, 0.86]), handR=np.array([-0.34, 0.36, 0.88])))
    c.key(69, ease='in', **lying)  # over onto his face, the arms drawn up beside his head, the hands clenched
    c.key(73, ease='out', **dict(lying, hips=np.asarray(lying['hips']) + [0.0, 0.012, 0.0]))
    c.key(f, ease='hold', **lying)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 44)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death)
