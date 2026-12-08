"""
Edward Hutchinson's stagger, his fall, his coming and his phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for them.
Every pose and timing invented, fitting (the sheet): the tale shows him do nothing with his body. Reeling, he hardly gives: the hooded
head turned aside, and back. His fall: his end in the tale is "a titan explosion", "the utter extirpation with all its inmates of the
ill-regarded Castle Ferenczy", and the game's (data/bossDeathsWaking.ts) the fire that bursts from his heart: struck through, he rears,
the arms flung out wide and the hooded head thrown back, the chest given up to it, and is held so for the treatment. His coming
(`arrive`, bid by his scene: data/cutscenesRest.ts, the ash's burst and the thunder) is the sheet's: he is there in the ash, bowed and
wrapped in the cloak, and rises to his height as it clears, the arms opening, and the hood comes up and settles about the face as he
looks at you on the thunder. His phase's change (`phase`): both long hands raised before him, palms up, the light between them changing
colour (the tale's "lights ... not always of the same colour"), and he looks at you through it.
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

from edward_hutchinson_clips import FEET, GAME


def planted(c, f):
    for a in FEET:
        c.plant(a, 0, f)


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = np.array(b['hangL']), np.array(b['hangR'])
    c = Clip('stagger', f, base=b)
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0),
                hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(6, ease='out', **dict(rest, hips=(0.0, 0.004, -0.05), hips_rot=(-5, 4, 2), spine=(-4, 0, 0), chest=(-8, 5, -3), neck=(-4, 0, 0), head=(-12, 7, -5),
                                jaw=(6, 0, 0), hangL=hl + [0.05, 0.1, 0.02], hangR=hr + [-0.05, 0.1, 0.02], curlL=(60,), curlR=(60,)))
    c.key(15, ease='smooth', **dict(rest, hips=(0.0, -0.012, -0.06), hips_rot=(-3, 5, 2), spine=(-3, 0, 0), chest=(-5, 6, -3), neck=(-2, 2, 0), head=(-4, 5, -2),
                                    jaw=(3, 0, 0), hangL=hl + [0.03, 0.07, 0.02], hangR=hr + [-0.03, 0.07, 0.02], curlL=(50,), curlR=(50,)))
    c.key(25, ease='smooth', **dict(rest, hips=(0.0, -0.016, 0.01), hips_rot=(2, -2, 0), spine=(2, 0, 0), chest=(3, -3, 0), neck=(2, -1, 0), head=(3, -2, 1),
                                    hangL=hl + [0.01, 0.02, 0.02], hangR=hr + [-0.01, 0.02, 0.02]))
    c.key(f, ease='smooth', **rest)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    struck = dict(rest, hips=(0.0, -0.02, -0.04), hips_rot=(-4, 0, 0), spine=(-4, 0, 0), chest=(6, 0, 0), neck=(4, 0, 0), head=(10, 0, 0), jaw=(8, 0, 0),
                  curlL=(70,), curlR=(70,), elbowL=(0.8, -0.4, -0.3), elbowR=(-0.8, -0.4, -0.3))
    struck = place(mod, sk, struck, 'L', 'palmL', [0.1, 1.3, 0.32])
    struck = place(mod, sk, struck, 'R', 'palmR', [-0.1, 1.28, 0.32])  # both hands to the heart, as the fire takes it
    c.key(10, ease='out', **struck)
    c.key(30, ease='smooth', **dict(struck, chest=(8, 0, 0), head=(14, 0, 0), jaw=(10, 0, 0)))
    reared = dict(rest, hips=(0.0, -0.03, -0.05), hips_rot=(-8, 0, 0), spine=(-8, 0, 0), chest=(-14, 0, 0), neck=(-10, 0, 0), head=(-20, 0, 0), jaw=(16, 0, 0),
                  curlL=(0,), curlR=(0,), thumbL=(0,), thumbR=(0,), elbowL=(0.2, -0.9, -0.2), elbowR=(-0.2, -0.9, -0.2))
    reared = place(mod, sk, reared, 'L', 'palmL', [0.78, 1.66, 0.14])
    reared = place(mod, sk, reared, 'R', 'palmR', [-0.78, 1.66, 0.14])  # reared up, the arms flung out wide, the hooded head thrown back
    c.key(46, ease='out', **reared)
    c.key(f, ease='smooth', **dict(reared, chest=(-16, 0, 0), head=(-24, 0, 0)))  # held so: the fire bursts from him there
    c.mark(cry=10)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def arrive(sk, mod):
    """Laid over what he plays as his scene bids (render/models/modelPlayer.ts `act`), from 0.1 s: the ash bursts then, the thunder 1.1 s on."""
    b = mod.base(sk, hang=False)
    c = Clip('arrive', 132, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    wrapped = dict(rest, hips=(0.0, -0.12, -0.04), hips_rot=(12, 0, 0), spine=(12, 0, 0), chest=(20, 0, 0), neck=(6, 0, 0), head=(12, 0, 0), curlL=(70,),
                   curlR=(70,), elbowL=(0.9, -0.3, 0.1), elbowR=(-0.9, -0.3, 0.1))
    wrapped = place(mod, sk, wrapped, 'L', 'palmL', [0.1, 1.22, 0.41])
    wrapped = place(mod, sk, wrapped, 'R', 'palmR', [-0.1, 1.16, 0.38])  # bowed in the ash, the cloak drawn close about him by both hands
    c.key(5, ease='out', **wrapped)
    c.key(18, ease='smooth', **wrapped)
    opening = dict(rest, chest=(2, 0, 0), neck=(4, 0, 0), head=(12, 0, 0), curlL=(10,), curlR=(10,), elbowL=(0.8, -0.3, -0.4), elbowR=(-0.8, -0.3, -0.4))
    opening = place(mod, sk, opening, 'L', 'palmL', [0.5, 1.12, 0.3])
    opening = place(mod, sk, opening, 'R', 'palmR', [-0.5, 1.12, 0.3])  # he rises to his height as it clears, the arms opening
    c.key(56, ease='smooth', **opening)
    up = dict(opening, chest=(-2, 0, 0), neck=(-2, 0, 0), head=(-6, 0, 0))
    c.key(66, ease='out', **up)  # and the hood comes up and settles about the face as he looks at you, on the thunder
    c.key(100, ease='smooth', **dict(up, head=(-4, 2, 0)))
    c.key(132, ease='smooth', **rest)
    c.mark(cry=66)
    planted(c, 132)
    return c.layer(reachable(mod, sk))


def phase(sk, mod):
    """Laid over what he plays as his second phase begins (`act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('phase', 120, base=b)
    rest = dict(held(b))
    c.key(0, **rest)
    cupped = dict(rest, chest=(2, 0, 0), neck=(4, 0, 0), head=(10, 0, 0), curlL=(30,), curlR=(30,), wristL=(-30, 0, 30), wristR=(-30, 0, -30),
                  elbowL=(0.8, -0.3, -0.4), elbowR=(-0.8, -0.3, -0.4))
    cupped = place(mod, sk, cupped, 'L', 'palmL', [0.14, 1.24, 0.38])
    cupped = place(mod, sk, cupped, 'R', 'palmR', [-0.14, 1.24, 0.38])  # both long hands raised before him, palms up, the light between them
    c.key(26, ease='smooth', **cupped)
    c.key(52, ease='smooth', **dict(cupped, curlL=(16,), curlR=(16,)))
    c.key(70, ease='smooth', **dict(cupped, curlL=(40,), curlR=(40,), head=(4, 0, 0)))  # its colour changes as the fingers close on it
    c.key(94, ease='smooth', **dict(cupped, curlL=(20,), curlR=(20,), head=(-2, 0, 0), chest=(-1, 0, 0)))  # and he looks at you through it
    c.key(120, ease='smooth', **rest)
    c.mark(cry=52)
    planted(c, 120)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
