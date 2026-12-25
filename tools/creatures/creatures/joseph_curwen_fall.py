"""
Joseph Curwen's stagger, his fall, his coming and his phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for them. The
tale gives his end its matter ("a thin coating of fine bluish-grey dust") and his hands their habit ("a series of cabbalistic motions
with his forefingers"); every pose and timing is invented, fitting (the sheet). Reeling, he is pushed up out of his stoop and a hand
comes up from his side, the face unchanged. His fall: the formula turned back on him, he stiffens, both hands go up toward his face,
and then the body gives from the top down, the head first, the knees under it, on to his left knee, the right hand to the floor, the
head hung; the treatment (data/bossDeathsWaking.ts) greys him to dust from there. His coming (`arrive`, bid by his scene:
data/cutscenesBoss.ts): he stands turned to his table, the head bowed over it, turns to you, and raises both forefingers before his
breast as the voice comes. His phase's change (`phase`): the forefingers raised and drawn apart, and he looks up, as to the shaft of
light from the roof.
"""

from __future__ import annotations

import numpy as np

from biped_blow import place, reachable
from keykit import Clip

from joseph_curwen_arts import carried, pointing
from joseph_curwen_clips import FEET, GAME


def legs(b):
    return dict(footL=np.asarray(b['footL']), footR=np.asarray(b['footR']), footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], kneeL=b['kneeL'], kneeR=b['kneeR'],
                toeL=(0,), toeR=(0,))


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = np.array(b['hangL']), np.array(b['hangR'])
    c = Clip('stagger', f, base=b)
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0),
                hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(5, ease='out', **dict(rest, hips=(0.01, 0.006, -0.05), hips_rot=(-7, -3, -2), spine=(-6, 0, 0), chest=(-13, -4, 4), neck=(-3, 0, 0), head=(-9, -5, 4),
                                jaw=(5, 0, 0), hangL=hl + [0.03, 0.06, 0.0], hangR=hr + [0.02, 0.26, 0.14], curlR=(20,), wristR=(-30, 0, -10)))
    c.key(13, ease='smooth', **dict(rest, hips=(0.01, -0.01, -0.08), hips_rot=(-5, -4, -2), spine=(-4, 0, 0), chest=(-8, -5, 3), neck=(0, -2, 0), head=(-2, -3, 2),
                                    jaw=(2, 0, 0), hangL=hl + [0.02, 0.04, 0.02], hangR=hr + [0.01, 0.2, 0.12], curlR=(25,), wristR=(-24, 0, -8)))
    c.key(23, ease='smooth', **dict(rest, hips=(0.0, -0.018, 0.0), hips_rot=(4, 2, 0), spine=(3, 0, 0), chest=(5, 2, -1), neck=(2, 1, 0), head=(2, 1, 0),
                                    hangL=hl + [0.0, 0.02, 0.02], hangR=hr + [0.0, 0.06, 0.04]))
    c.key(f, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


SKIRTS = {'tailB': (24.0, 0.0, 0.0), 'tailBL': (22.0, 0.0, 16.0), 'tailBR': (14.0, 0.0, -8.0), 'tailF': (-16.0, 0.0, 0.0), 'tailFR': (-18.0, 0.0, -6.0),
          'tailFL': (-10.0, 0.0, 12.0), 'tailL': (0.0, 0.0, 24.0)}  # the skirts laid out behind the knelt heel and over the forward knee


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    rest = carried(b)
    hung = {k: (0.0, 0.0, 0.0) for k in SKIRTS}
    c.key(0, **rest, **legs(b), **hung)
    stiff = dict(rest, hips=(0.0, 0.01, -0.03), spine=(-4, 0, 0), chest=(-10, 0, 0), neck=(-6, 0, 0), head=(-16, 0, 0), jaw=(16, 0, 0),
                 curlL=(60,), curlR=(60,), elbowL=(0.8, -0.3, -0.3), elbowR=(-0.8, -0.3, -0.3))
    stiff = place(mod, sk, stiff, 'L', 'palmL', [0.18, 1.44, 0.32])
    stiff = place(mod, sk, stiff, 'R', 'palmR', [-0.18, 1.44, 0.32])  # stiffened, both hands come up toward his face
    c.key(10, ease='out', **stiff)
    c.key(22, ease='smooth', **dict(stiff, head=(-10, 4, 3), jaw=(10, 0, 0)))
    sag = dict(rest, hips=(0.0, -0.18, 0.02), hips_rot=(8, -3, -2), spine=(8, 0, 0), chest=(14, -2, -3), neck=(12, 0, 0), head=(24, -4, -6), jaw=(6, 0, 0),
               curlL=(50,), curlR=(30,), elbowL=(0.8, -0.3, -0.3), elbowR=(-0.7, -0.2, -0.4))
    sag = place(mod, sk, sag, 'L', 'palmL', [0.28, 1.06, 0.36])
    sag = place(mod, sk, sag, 'R', 'palmR', [-0.32, 1.0, 0.32])  # the head goes first, and the body after it, the hands fallen from the face
    c.key(36, ease='smooth', **sag, footL=b['footL'], footR=b['footR'], kneeL=(0.25, 0, 1), kneeR=(-0.25, 0, 1), **hung)
    knelt = dict(rest, hips=(0.0, -0.4, 0.08), hips_rot=(16, -4, -2), spine=(10, 0, 0), chest=(18, -2, -4), neck=(12, 0, 0), head=(26, -6, -8), jaw=(4, 0, 0),
                 curlL=(60,), curlR=(12,), wristR=(-50, 0, 0), elbowR=(-0.7, 0.2, -0.4), elbowL=(0.7, -0.2, -0.4))
    knelt = place(mod, sk, knelt, 'R', 'palmR', [-0.44, 0.03, 0.5])  # down on his left knee, the right hand to the floor
    knelt = place(mod, sk, knelt, 'L', 'palmL', [0.36, 0.62, 0.3])  # the left hung by his side
    kneel_legs = dict(footR=np.asarray(b['footR']) + [-0.02, 0.0, 0.16], footL=np.asarray(b['footL']) + [0.02, 0.0, -0.22],
                      footR_rot=(0, 6, 0), footL_rot=(-30, -6, 0), kneeL=(0.25, 0, 1), kneeR=(-0.25, 0, 1), **SKIRTS)
    c.key(54, ease='in', **knelt, **kneel_legs)
    down = dict(knelt, hips=(0.0, -0.44, 0.1), chest=(24, -2, -6), neck=(14, 0, 0), head=(30, -8, -10), jaw=(8, 0, 0), curlL=(70,))
    down = place(mod, sk, down, 'R', 'palmR', [-0.46, 0.03, 0.52])
    down = place(mod, sk, down, 'L', 'palmL', [0.36, 0.56, 0.32])
    c.key(f, ease='smooth', **down, **kneel_legs)  # held so: the dust takes him from there
    return c.layer(reachable(mod, sk))


def arrive(sk, mod):
    """Laid over what he plays as his scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk, hang=False)
    n = 150
    c = Clip('arrive', n, base=b)
    rest = carried(b)
    c.key(0, **rest)
    bowed = dict(rest, hips_rot=(0, 30, 0), spine=(4, 12, 0), chest=(8, 14, 0), neck=(10, 6, 0), head=(20, 4, 0), curlL=(50,), curlR=(50,),
                 elbowL=(0.7, -0.4, -0.4), elbowR=(-0.9, -0.3, -0.2))
    bowed = place(mod, sk, bowed, 'L', 'palmL', [0.5, 1.02, 0.24])
    bowed = place(mod, sk, bowed, 'R', 'palmR', [0.12, 1.02, 0.52])  # turned to his table at his left, bowed over it, both hands on its edge
    lifted = dict(rest, hips_rot=(0, 12, 0), chest=(4, 6, 0), elbowL=(0.8, -0.4, -0.3), elbowR=(-0.9, -0.3, -0.2))
    lifted = place(mod, sk, place(mod, sk, lifted, 'L', 'palmL', [0.34, 1.06, 0.22]), 'R', 'palmR', [-0.24, 1.08, 0.34])  # (the hands brought up clear of him)
    c.key(7, ease='smooth', **lifted)
    c.key(16, ease='smooth', **bowed)
    c.key(70, ease='smooth', **dict(bowed, head=(22, 6, 2), jaw=(2, 0, 0)))
    c.key(80, ease='smooth', **lifted)
    up = dict(rest, chest=(-2, 0, 0), head=(-3, 0, 0))
    c.key(92, ease='smooth', **dict(up, hips_rot=(0, 8, 0), chest=(0, 6, 0), head=(-2, -6, 0)))  # he turns from it to you
    raised = dict(up, chest=(-2, 0, 0), neck=(-2, 0, 0), head=(-4, 0, 0), elbowL=(0.8, -0.4, -0.2), elbowR=(-0.8, -0.4, -0.2), **pointing('L'), **pointing('R'))
    raised = place(mod, sk, raised, 'L', 'fingerL', [0.16, 1.42, 0.38])
    raised = place(mod, sk, raised, 'R', 'fingerR', [-0.16, 1.42, 0.38])  # both forefingers raised before his breast
    c.key(108, ease='smooth', **raised)
    c.key(134, ease='smooth', **dict(raised, head=(-5, 2, 0)))
    c.key(n, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, n)
    c.mark(cry=108)
    return c.layer(reachable(mod, sk))


def phase(sk, mod):
    """Laid over what he plays as a phase begins (`act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('phase', 120, base=b)
    rest = carried(b)
    c.key(0, **rest)
    near = dict(rest, chest=(2, 0, 0), head=(6, 0, 0), elbowL=(0.8, -0.4, -0.2), elbowR=(-0.8, -0.4, -0.2), **pointing('L'), **pointing('R'))
    near = place(mod, sk, near, 'L', 'fingerL', [0.06, 1.38, 0.36])
    near = place(mod, sk, near, 'R', 'fingerR', [-0.06, 1.38, 0.36])  # the forefingers raised together before him
    c.key(22, ease='smooth', **near)
    apart = dict(near, chest=(-8, 0, 0), neck=(-8, 0, 0), head=(-22, 0, 0), jaw=(4, 0, 0))
    apart = place(mod, sk, apart, 'L', 'fingerL', [0.4, 1.62, 0.3])
    apart = place(mod, sk, apart, 'R', 'fingerR', [-0.4, 1.62, 0.3])  # drawn apart and up, and he looks up as to the light from the roof
    c.key(56, ease='smooth', **apart)
    c.key(88, ease='smooth', **dict(apart, head=(-24, 3, 0)))
    c.key(104, ease='smooth', **dict(near, head=(-2, 0, 0)))
    c.key(120, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, 120)
    c.mark(cry=56)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
