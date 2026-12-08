"""
Ephraim Waite's stagger, his fall, his coming and his phase's change (docs/CREATURE_MODELS.md §8), in Asenath's body, on the game's
frames for them. Reeling, the small body is rocked back on its heels and the head comes back to what struck it first. His fall is the
tale's end of that body: "the dwarfed, humped figure"; "What they finally found inside Edward's oddly-assorted clothes was mostly
liquescent horror": the body slumps inside its coat, the knees going, down onto them and forward over them, the head last, and the
death's own treatment takes it to ruin from the feet up (data/bossDeathsWaking.ts). His coming (`arrive`, bid by his scene:
data/cutscenesRest.ts) is the sheet's: still, the head down; then the eyes come up and blaze ("old Ephraim's soul glaring out of that
she-devil's eyes"). His phase's change (`phase`) is the exchange felt in the body: a shudder through her, the face twisted for a moment
to one side, the hands clawed, and the will put back over it. Every pose and timing invented, fitting (the sheet).
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

from ephraim_waite_clips import FEET, GAME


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
    c.key(6, ease='out', **dict(rest, hips=(0.0, 0.005, -0.06), hips_rot=(-7, 4, 2), spine=(-5, 0, 0), chest=(-11, 5, -3), neck=(-5, 0, 0), head=(-15, 6, -5),
                                jaw=(10, 0, 0), hangL=hl + [0.06, 0.16, 0.04], hangR=hr + [-0.07, 0.18, 0.03], curlL=(8,), curlR=(8,)))
    c.key(14, ease='smooth', **dict(rest, hips=(0.0, -0.01, -0.07), hips_rot=(-5, 5, 2), spine=(-4, 0, 0), chest=(-7, 6, -3), neck=(-2, 2, 0), head=(-6, 4, -2),
                                    jaw=(6, 0, 0), hangL=hl + [0.04, 0.12, 0.03], hangR=hr + [-0.05, 0.13, 0.03], curlL=(20,), curlR=(20,)))
    c.key(24, ease='smooth', **dict(rest, hips=(0.0, -0.02, 0.01), hips_rot=(3, -2, 0), spine=(3, 0, 0), chest=(5, -3, 0), neck=(2, -1, 0), head=(4, -2, 1),
                                    hangL=hl + [0.01, 0.03, 0.03], hangR=hr + [-0.01, 0.03, 0.03], curlL=(40,), curlR=(40,)))
    c.key(f, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


SPREAD = {'tailR': (0.0, 0.0, -18.0), 'tailL': (0.0, 0.0, 18.0)}  # the coat's sides held out from the heels as she sinks


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    rest = dict(held(b))
    hung = {k: (0.0, 0.0, 0.0) for k in SPREAD}  # (the coat hangs as carried until she sags)
    c.key(0, **rest, **legs(b), **hung)
    c.key(8, ease='out', **dict(rest, hips=(0.0, 0.0, -0.03), chest=(-8, 0, 0), neck=(-4, 0, 0), head=(-14, 4, 0), jaw=(14, 0, 0), curlL=(70,), curlR=(70,)), **hung)
    sag = dict(rest, hips=(0.0, -0.2, 0.02), hips_rot=(12, 4, 3), spine=(8, 0, 0), chest=(14, 3, 4), neck=(10, 0, 0), head=(16, 6, 8), jaw=(10, 0, 0),
               curlL=(20,), curlR=(20,), elbowL=(0.6, 0.0, -0.8), elbowR=(-0.6, 0.0, -0.8))
    sag = place(mod, sk, sag, 'L', 'palmL', [0.31, 0.56, 0.24])
    sag = place(mod, sk, sag, 'R', 'palmR', [-0.3, 0.53, 0.26])
    c.key(28, ease='smooth', **sag, footL=b['footL'], footR=b['footR'], kneeL=(0.25, 0, 1), kneeR=(-0.25, 0, 1), **{k: tuple(0.6 * a for a in v) for k, v in SPREAD.items()})  # the knees go inside the coat, its sides going out from them
    knelt = dict(rest, hips=(0.0, -0.42, 0.06), hips_rot=(24, 6, 4), spine=(14, 0, 0), chest=(20, 4, 6), neck=(14, 0, 0), head=(24, 10, 14), jaw=(16, 0, 0),
                 curlL=(12,), curlR=(12,), wristL=(-50, 0, 0), wristR=(-50, 0, 0), elbowL=(0.7, 0.2, -0.4), elbowR=(-0.7, 0.2, -0.4))
    knelt = place(mod, sk, knelt, 'L', 'palmL', [0.27, 0.03, 0.62])
    knelt = place(mod, sk, knelt, 'R', 'palmR', [-0.26, 0.03, 0.64])
    kneel_legs = dict(footL=np.asarray(b['footL']) + [0.05, 0.0, -0.07], footR=np.asarray(b['footR']) + [-0.05, 0.0, -0.07],
                      footL_rot=(0, -5, 0), footR_rot=(0, 5, 0), kneeL=(0.3, 0, 1), kneeR=(-0.3, 0, 1))  # sunk on her heels inside the coat
    c.key(48, ease='in', **knelt, **kneel_legs, **SPREAD)  # down onto the knees and over them, onto the hands
    down = dict(knelt, hips=(0.0, -0.5, 0.1), chest=(26, 4, 8), neck=(14, 0, 0), head=(22, 12, 18), jaw=(8, 0, 0), curlL=(6,), curlR=(6,))
    down = place(mod, sk, down, 'L', 'palmL', [0.29, 0.03, 0.66])
    down = place(mod, sk, down, 'R', 'palmR', [-0.27, 0.03, 0.68])
    c.key(f, ease='smooth', **down, **kneel_legs, **SPREAD)  # held so: the ruin takes it from the feet up
    return c.layer(reachable(mod, sk))


def arrive(sk, mod):
    """Laid over what she plays as his scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('arrive', 150, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    bowed = dict(rest, chest=(4, 0, 0), neck=(10, 0, 0), head=(18, 0, 0), curlL=(20,), curlR=(20,))
    c.key(10, ease='smooth', **bowed)  # still, the head down
    c.key(80, ease='smooth', **dict(bowed, head=(19, 0, 0)))
    up = dict(rest, chest=(-3, 0, 0), neck=(2, 0, 0), head=(4, 0, 0), jaw=(0, 0, 0), curlL=(46,), curlR=(52,))
    c.key(100, ease='out', **up)  # and the eyes come up: the head lifted only so far that they look out from under the brow
    c.key(128, ease='smooth', **dict(up, head=(3, 0, 0)))
    c.key(150, ease='smooth', **rest)
    c.mark(cry=100)
    return c.layer(reachable(mod, sk))


def phase(sk, mod):
    """Laid over what she plays as his second phase begins (`act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('phase', 110, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    jolt = dict(rest, hips=(0.0, -0.01, -0.02), spine=(-3, 0, 0), chest=(-8, 0, 3), neck=(-4, 0, 0), head=(-12, -8, 10), jaw=(12, 0, 0),
                curlL=(80,), curlR=(80,), thumbL=(40,), thumbR=(40,), wristL=(-20, 0, 10), wristR=(-20, 0, -10))
    c.key(5, ease='snap', **jolt)  # the shudder of the exchange
    twist = dict(jolt, chest=(4, 6, -4), neck=(6, 8, -6), head=(10, 16, -16), jaw=(8, 0, 0), curlL=(10,), curlR=(10,), thumbL=(0,), thumbR=(0,),
                 elbowL=(0.6, -0.6, -0.4), elbowR=(-0.6, -0.6, -0.4))
    twist = place(mod, sk, twist, 'L', 'palmL', [0.3, 0.95, 0.2])
    twist = place(mod, sk, twist, 'R', 'palmR', [-0.3, 0.98, 0.18])
    c.key(18, ease='smooth', **twist)  # the face twisted aside, the hands clawed open
    for at, k in ((26, -1), (32, 1), (38, -1)):  # shaken, three times
        c.key(at, ease='smooth', **dict(twist, head=(10, 16 + 5 * k, -16 - 4 * k), chest=(4, 6 + 2 * k, -4)))
    c.key(56, ease='smooth', **dict(twist, head=(8, 12, -12)))
    c.key(76, ease='smooth', **dict(rest, chest=(-3, 0, 0), head=(-2, 0, 0), curlL=(50,), curlR=(56,)))  # and the will put back over it
    c.key(110, ease='smooth', **rest)
    c.mark(cry=6)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
