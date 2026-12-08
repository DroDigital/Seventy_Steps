"""
Lilith's stagger, her fall, her coming and her phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for them. The tale
gives her coming ("the insane titter of a naked phosphorescent thing which swam into sight, scrambled ashore, and climbed up to squat
leeringly on a carved golden pedestal") and her end (the pedestal shoved into the water, "never dredged up"; data/bossDeathsWaking.ts:
"She goes over with it into the black water, sinking from the feet, her phosphorescence going out"). Every pose and timing is invented,
fitting (the sheet). Reeling, she is knocked up out of her crouch, the jaw open, the claws thrown out, and drops back into it. Her
fall: a shriek, the body flung back, the arms clawing up at the air, and she sinks into a deep crouch, the arms still raised, the face
up; the treatment takes her down into the water from there. Her coming (`arrive`, bid by her scene: data/cutscenesMore.ts): squatted low
as she climbed up, leering, she titters, and rises into her crouch. Her phase's change (`phase`): drawn up tall, the arms flung wide and
the head back, a long titter, and down again.
"""

from __future__ import annotations

import numpy as np

from biped_blow import place, reachable
from keykit import Clip

from lilith_blows import carried, hooked
from lilith_clips import FEET, GAME, titter


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = np.array(b['hangL']), np.array(b['hangR'])
    c = Clip('stagger', f, base=b)
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0),
                hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'])
    c.key(0, **rest)
    c.key(5, ease='out', **dict(rest, hips=(0.0, 0.03, -0.07), hips_rot=(-10, 5, 3), spine=(-8, 0, 0), chest=(-16, 6, -4), neck=(-8, 0, 0), head=(-20, 8, -10),
                                jaw=(18, 0, 0), hangL=hl + [0.14, 0.22, -0.04], hangR=hr + [-0.12, 0.18, -0.06], curlL=(0,), curlR=(0,)))
    c.key(14, ease='smooth', **dict(rest, hips=(0.0, 0.0, -0.09), hips_rot=(-6, 6, 3), spine=(-5, 0, 0), chest=(-9, 7, -4), neck=(-4, 2, 0), head=(-9, 6, -6),
                                    jaw=(10, 0, 0), hangL=hl + [0.08, 0.14, -0.02], hangR=hr + [-0.07, 0.1, -0.03], curlL=(10,), curlR=(10,)))
    c.key(24, ease='smooth', **dict(rest, hips=(0.0, -0.03, 0.01), hips_rot=(5, -2, 0), spine=(4, 0, 0), chest=(6, -3, 0), neck=(-3, -1, 0), head=(-2, -3, 4),
                                    jaw=(4, 0, 0), hangL=hl + [0.02, 0.03, 0.03], hangR=hr + [-0.01, 0.02, 0.03]))
    c.key(f, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    r = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(0, **r)
    flung = dict(r, hips=(0.0, 0.03, -0.08), hips_rot=(-12, 0, 0), spine=(-10, 0, 0), chest=(-18, 0, 0), neck=(-10, 0, 0), head=(-26, 0, 0), jaw=(26, 0, 0),
                 elbowL=(0.6, 0.0, -0.6), elbowR=(-0.6, 0.0, -0.6), **hooked('L', 'R', curl=40.0))
    flung = place(mod, sk, flung, 'L', 'clawL', [0.56, 1.84, 0.1])
    flung = place(mod, sk, flung, 'R', 'clawR', [-0.5, 1.9, 0.16])  # a shriek, the body flung back, the claws up at the air
    c.key(10, ease='out', **flung)
    c.key(24, ease='smooth', **dict(flung, head=(-24, 6, 10), jaw=(22, 0, 0)))
    sunk = dict(r, hips=(0.0, -0.4, -0.1), hips_rot=(14, 0, 0), spine=(4, 0, 0), chest=(-4, 0, 0), neck=(-10, 0, 0), head=(-24, -6, -8), jaw=(16, 0, 0),
                kneeL=(0.55, 0, 1), kneeR=(-0.55, 0, 1), elbowL=(0.6, 0.0, -0.6), elbowR=(-0.6, 0.0, -0.6), **hooked('L', 'R', curl=60.0))
    sunk = place(mod, sk, sunk, 'L', 'clawL', [0.42, 1.3, 0.24])
    sunk = place(mod, sk, sunk, 'R', 'clawR', [-0.36, 1.38, 0.3])  # sunk into a deep crouch, the arms still clawing up, the face up
    c.key(50, ease='in', **sunk)
    down = dict(sunk, hips=(0.0, -0.44, -0.12), head=(-28, -8, -12), jaw=(20, 0, 0), **hooked('L', 'R', curl=80.0))
    down = place(mod, sk, down, 'L', 'clawL', [0.4, 1.34, 0.2])
    down = place(mod, sk, down, 'R', 'clawR', [-0.34, 1.42, 0.26])
    c.key(f, ease='smooth', **down)  # held so: the water takes her from the feet
    c.layer(titter(24, 46, size=6.0, beats=4.0))
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def _squatted(mod, sk, b):
    keys = dict(carried(b), kneeL=(0.6, 0, 1), kneeR=(-0.6, 0, 1), hips=(0.0, -0.44, -0.08), hips_rot=(22, 0, 0), spine=(10, 0, 0), chest=(14, 0, 0),
                neck=(-16, 0, 0), head=(-20, 8, 14), jaw=(8, 0, 0), elbowL=(0.7, -0.3, -0.5), elbowR=(-0.7, -0.3, -0.5))
    keys = place(mod, sk, keys, 'L', 'clawL', [0.3, 0.46, 0.5])
    return place(mod, sk, keys, 'R', 'clawR', [-0.28, 0.5, 0.5])  # squatted, the long arms over her knees, leering


def arrive(sk, mod):
    """Laid over what she plays as her scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk, hang=False)
    n = 160
    c = Clip('arrive', n, base=b)
    r = dict(carried(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(0, **r)
    sq = _squatted(mod, sk, b)
    c.key(14, ease='smooth', **sq)
    c.key(60, ease='smooth', **dict(sq, head=(-22, 12, 18), jaw=(10, 0, 0)))
    c.key(90, ease='smooth', **dict(sq, head=(-18, -8, -12), jaw=(6, 0, 0)))
    c.layer(titter(54, 104, size=12.0, beats=10.0))  # the insane titter
    c.key(112, ease='smooth', **dict(sq, head=(-20, 4, 8)))
    c.key(140, ease='smooth', **dict(r, head=(-6, 6, 10)))  # and she rises into her crouch
    c.key(n, ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, n)
    c.mark(cry=54)
    return c.layer(reachable(mod, sk))


def phase(sk, mod):
    """Laid over what she plays as a phase begins (`act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('phase', 120, base=b)
    r = carried(b)
    c.key(0, **r)
    tall = dict(r, hips=(0.0, 0.05, -0.02), spine=(-8, 0, 0), chest=(-16, 0, 0), neck=(-10, 0, 0), head=(-24, 0, 0), jaw=(16, 0, 0),
                elbowL=(0.5, -0.4, -0.6), elbowR=(-0.5, -0.4, -0.6), **hooked('L', 'R', curl=10.0))
    tall = place(mod, sk, tall, 'L', 'clawL', [0.9, 1.5, 0.0])
    tall = place(mod, sk, tall, 'R', 'clawR', [-0.9, 1.5, 0.0])  # drawn up tall, the arms flung wide, the head back
    c.key(22, ease='smooth', **tall)
    c.key(78, ease='smooth', **dict(tall, head=(-26, 4, 8), chest=(-18, 2, 0)))
    c.layer(titter(24, 84, size=14.0, beats=11.0))
    c.key(102, ease='smooth', **dict(r, head=(-8, 4, 8)))
    c.key(120, ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, 120)
    c.mark(cry=24)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
