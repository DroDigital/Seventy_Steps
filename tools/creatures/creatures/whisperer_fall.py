"""
The Whisperer in Akeley's Chair: its stagger, its fall, its coming and its phase's change (docs/CREATURE_MODELS.md §8), on the game's
frames for them. Reeling, it is thrown back into the chair, the head wabbling violently ("the head ... wabbled violently", at the
narrator's fear) and then stopping dead. Its fall (decided 8; data/bossDeathsWaking.ts): the buzz stops; the gown sags empty into the
seat (the `empty` morph); the hood and the face drop into its folds and the hands into the lap, the scarf's ends slide off and the
bandages off the feet; all of it stays (`model.keeps`: the rule of 2026-12-14), and what was in it is gone. Its coming (`arrive`): nothing
moves as the camera finds it; with its first words its head nods once, stiffly, and holds. Its phase's change (`phase`): the head
wabbles violently, then stops dead, squared on the investigator, the shiver risen. Every pose and timing but the tale's invented,
fitting (the sheet).
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from whisperer_clips import GAME, HUM, carried, pose


def wabble(c, b, frames, k=1.0, seed=0.0):
    """The head wabbling violently: a quick uneven shake about each axis on the frames given, growing then dying away."""
    rng = np.random.default_rng(int(seed * 1000) + 7)
    for i, f in enumerate(frames):
        s = k * (0.6 + 0.4 * np.sin(np.pi * (i + 0.5) / len(frames)))
        h = rng.uniform(-1, 1, 3) * [10.0, 22.0, 14.0] * s
        c.key(f, ease='smooth', **pose(b, head=h, neck=h * 0.35, morph_quiver=[HUM * 1.4]))


def stagger(sk, mod, give=1.0):
    """`give`: how far it is thrown back (the second body's thing sits against the chair's back, and gives half: whisperer_eldritch.py)."""
    F = GAME['moves']['stagger']['frames']
    b = carried(sk, mod)
    c = Clip('stagger', F, base=b)
    c.key(0, **b)
    thrown = dict(chest=(-3, 0, 0), belly=(-1.5, 0, 0), hips=(-0.5, 0, 0), upperArmL=(4.5, 0, 0), upperArmR=(4.5, 0, 0))
    thrown = {k: np.asarray(v) * give for k, v in thrown.items()}
    c.key(4, ease='out', **pose(b, head=(-7 * give, 0, 0), neck=(-2 * give, 0, 0), **thrown))  # thrown back against the chair (it fills it: a jolt)
    wabble(c, pose(b, **thrown), [8, 11, 14, 17, 20], give, seed=0.2)
    c.key(23, ease='out', **pose(b, **{k: np.asarray(v) * 0.4 for k, v in thrown.items()}))  # and stopping dead
    c.key(F, ease='smooth', **b)
    return c


EMPTY = 46  # the frame the gown is empty by


def nought_till_moved(c):
    """Every offset (`<bone>_at`) held at nought until the key before its first own: a channel keyed late otherwise holds its first value
    from frame 0 (keykit), and the hood would drop the instant it died."""
    frames = sorted({k[0] for keys in c.keys.values() for k in keys})
    for name, keys in c.keys.items():
        if not name.endswith('_at'):
            continue
        first = min(k[0] for k in keys)
        before = [f for f in frames if f < first]
        for f in {before[0], before[-1]} if before else ():
            keys.append((f, np.zeros(3), 'smooth'))
    return c


def death(sk, mod):
    F = GAME['moves']['death']['frames']
    b = carried(sk, mod)
    c = Clip('death', F, base=b)
    c.key(0, **b)
    c.key(5, ease='out', **pose(b, head=(-4, 0, 0), morph_quiver=[-HUM]))  # the buzz stops; a last stiffening
    c.key(14, ease='in', **pose(b, head=(4, 0, 0), morph_quiver=[-HUM], morph_empty=[0.25]))
    down = dict(
        morph_quiver=[-HUM], morph_empty=[1.0],
        head=(48, 8, 18), head_at=(0.02, -0.43, 0.14), face=(30, 0, -6), face_at=(0.0, -0.05, 0.04),  # the hood and the face into the folds
        handL=(38, 0, 8), handL_at=(0.0, -0.11, -0.05), handR=(40, 0, -10), handR_at=(0.0, -0.11, -0.04),  # the hands into the lap
        scarfL0=(25, 0, 35), scarfR0=(25, 0, -40), scarfL1=(20, 0, 10), scarfR1=(20, 0, -10),  # the scarf's ends slid off to the sides
        footL=(28, 0, 6), footL_at=(0.0, -0.02, 0.06), footR=(26, 0, -6), footR_at=(0.0, -0.02, 0.07),  # the bandages off the feet
    )
    c.key(EMPTY, ease='smooth', **pose(b, **{k: v for k, v in down.items() if k not in ('head', 'head_at')},
                                          head=(30, 4, 10), head_at=(0.01, -0.3, 0.1)))
    c.key(58, ease='in', **pose(b, **down))  # the hood falls the last of the way into the seat
    c.key(F, ease='smooth', **pose(b, **dict(down, head=(50, 8, 20), head_at=(0.02, -0.44, 0.14))))
    return nought_till_moved(c)


def arrive(sk, mod):
    """Laid over what it plays as its scene bids (render/models/modelPlayer.ts `act`): still while the camera finds it; at its first
    words (the scene's whisper, 0.9 s in) the head nods once, stiffly, and holds."""
    b = carried(sk, mod)
    c = Clip('arrive', 150, base=b)
    c.key(0, **b)
    c.key(52, **b)
    nod = pose(b, head=(9, 0, 0), neck=(3, 0, 0), morph_quiver=[HUM * 1.6])
    c.key(58, ease='out', **nod)  # one stiff nod
    c.key(64, ease='out', **pose(b, head=(2, 0, 0), neck=(1, 0, 0), morph_quiver=[HUM * 1.4]))
    c.key(120, **pose(b, head=(2, 0, 0), neck=(1, 0, 0), morph_quiver=[HUM * 1.4]))  # and holds
    c.key(150, ease='smooth', **b)
    c.mark(cry=54)
    return c


def phase(sk, mod):
    """Laid over what it plays as its next phase begins (`act`)."""
    b = carried(sk, mod)
    c = Clip('phase', 120, base=b)
    c.key(0, **b)
    wabble(c, b, list(range(6, 70, 4)), 1.2, seed=0.7)
    squared = pose(b, head=(-3, 0, 0), neck=(-1, 0, 0), morph_quiver=[HUM * 1.8])
    c.key(73, ease='out', **squared)  # stops dead, squared on the investigator
    c.key(104, **squared)
    c.key(120, ease='smooth', **b)
    c.mark(cry=6)
    return c


def made():
    return (stagger, death, arrive, phase)
