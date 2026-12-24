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

import whisperer_change as beats
from whisperer_shed import shed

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
CRUMPLED = 0.4  # the split hood, crumpled about the neck of what comes up through it (of its size)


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
    """Laid over what it plays as its scene bids (render/models/modelPlayer.ts `act`): still while the camera finds it; then the
    head nods once, stiffly, and holds (as it talks, the lens on its face: data/cutscenesRest.ts, 2026-12-23)."""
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
    """Its change of phase (docs/PHASE_CHANGES.md; the beats: whisperer_change.py), the first body's half of it: this is what is left
    drawn in the chair while the second unfolds out of it (render/models/modelHusk.ts). What is in the gown gathers itself: the head
    jerks and wabbles, knots push out under the breast and the lap and move (`strain`, `heave`). Then the gown splits from the throat
    to the lap and the hood over the crown (`torn`), the waxen face comes away and falls to the floor (whisperer_shed.py), the hood is
    thrown back off what comes up through it; the sleeves are flung up as the great nippers come out and the hands fly from the cuffs; the
    knees are forced apart and the skirt thrown out by each lesser pair; the gown is dragged up as the thing rears to open its wings
    and falls back emptied into the seat (`empty`), the hood into its folds. It ends as the husk (`stagger@1`)."""
    b = carried(sk, mod)
    F = beats.FRAMES
    c = Clip('phase', F, base=b)
    t = beats.TEAR
    c.key(0, **b)
    c.key(beats.STRAIN, ease='out', **pose(b, head=(-9, 0, 0), neck=(-3, 0, 0), chest=(-2, 0, 0), morph_quiver=[HUM * 2.5]))
    heaving = [  # frame, strain, heave, the trunk's lean, the head's toss
        (12, 0.6, 0.0, (3, 2, 0), (10, -18, 8)), (18, 0.25, 0.8, (-4, -3, 0), (-12, 20, -10)), (24, 1.0, 0.3, (3, 1, 0), (8, -14, 12)),
        (29, 0.4, 1.0, (-5, -2, 0), (-10, 16, -8)), (t - 1, 1.0, 1.0, (-7, 0, 0), (-16, 0, 0)),
    ]
    held = lambda pitch: {f'upperArm{s}': (-1.5 * pitch, 0, 0) for s in 'LR'}  # noqa: E731  (the arms pitched against the trunk's lean, as its
    # flinches hold them: the limp hands stay on the knees, whisperer_clips.jerk)
    for f, strain, heave, lean, toss in heaving:
        arms = held(lean[0])
        c.key(f, ease='smooth', **pose(b, chest=lean, belly=np.asarray(lean) * 0.5, head=toss, neck=np.asarray(toss) * 0.3,
                                       morph_strain=[strain], morph_heave=[heave], morph_quiver=[HUM * 3.0], **arms))
    # it splits: the breast and the hood open, the hood thrown back off the ellipsoid as that comes up through it
    c.key(t - 1, ease='linear', morph_torn=[0.0])
    c.key(t + 4, ease='out', **pose(b, chest=(-6, 0, 0), belly=(-3, 0, 0), head=(-14, 0, 0), head_at=(0.0, -0.01, 0.0),
                                    morph_torn=[1.0], morph_strain=[0.5], morph_heave=[0.4], morph_quiver=[HUM], **held(-6)))
    # (2026-12-20: the split hood is not thrown back, where the chair's back and the gown's shoulders are: it crumples about the neck
    # of what comes up through it, `scale_head`, and is let fall with the gown)
    thrown = dict(chest=(-4, 0, 0), belly=(-2, 0, 0), head=(-18, 8, 6), head_at=(0.0, -0.03, 0.0), morph_torn=[1.0], morph_strain=[0.2], morph_heave=[0.2], morph_quiver=[0.0])
    for f, k in ((0, 1.0), (t - 1, 1.0), (beats.HEAD[1], CRUMPLED), (beats.SAG[0], CRUMPLED), (beats.SAG[1], 1.0), (F, 1.0)):
        c.key(f, ease='smooth', scale_head=np.array([k]))
    c.key(beats.HEAD[1], ease='smooth', **pose(b, **thrown, **held(-4)))
    c.key(beats.LIMBS[0] - 2, ease='smooth', **pose(b, **thrown, **held(-4)))
    # the sleeves flung up and forward as the great nippers come out of them (the chair's wings keep them from the sides), then limp
    a = beats.LIMBS[0]
    flung = {f'{n}{s}': v for s, m in (('L', 1), ('R', -1)) for n, v in (('upperArm', (-46, 0, 14 * m)), ('foreArm', (-10, 0, 20 * m)))}
    limp = {f'{n}{s}': v for s, m in (('L', 1), ('R', -1)) for n, v in (('upperArm', (-10, 0, 9 * m)), ('foreArm', (8, 0, 12 * m)))}
    c.key(a + 5, ease='snap', **pose(b, **dict(thrown, chest=(-8, 0, 0)), **flung))
    c.key(a + 22, ease='in', **pose(b, **thrown, **limp))
    # each lesser pair forces the knees apart and throws the skirt out
    for k, at in enumerate(beats.LIMBS[1:]):
        wide = 8.0 * (k + 1)
        knees = dict(thighL=(0, wide, 0), thighR=(0, -wide, 0))
        skirt = lambda lift, out: {f'gown{g}0': (lift, 0, out * (1 if g < 2 else -1) * (1.6 if g in (0, 3) else 0.6)) for g in range(4)}  # noqa: E731
        c.key(at - 2, ease='smooth', **pose(b, **thrown, **limp, **(dict(thighL=(0, wide - 8, 0), thighR=(0, 8 - wide, 0)) if k else {}), **skirt(-3.0 * k, 4.0 * k)))
        c.key(at + 5, ease='snap', **pose(b, **thrown, **limp, **knees, **skirt(-30, 14)))
        c.key(at + 13, ease='smooth', **pose(b, **thrown, **limp, **knees, **skirt(-3.0 * (k + 1), 4.0 * (k + 1))))
    # dragged up as it rears, and let fall emptied
    s0, s1 = beats.SAG
    opened = dict(thighL=(0, 16, 0), thighR=(0, -16, 0), **{f'gown{g}0': (-6, 0, 8 * (1 if g < 2 else -1) * (1.6 if g in (0, 3) else 0.6)) for g in range(4)})
    c.key(beats.WINGS[0], ease='smooth', **pose(b, **thrown, **limp, **opened, chest_at=(0, 0, 0), morph_empty=[0.0], morph_slack=[0.0]))
    c.key(s0, ease='smooth', **pose(b, **dict(thrown, chest=(-5, 0, 0)), **limp, **opened, chest_at=(0.0, 0.09, 0.04), morph_empty=[0.0], morph_slack=[0.0]))
    fallen = dict(
        morph_torn=[1.0], morph_empty=[1.0], morph_strain=[0.0], morph_heave=[0.0], morph_quiver=[0.0], chest=(6, 0, 0), chest_at=(0, 0, 0),
        head=(40, 10, 16), head_at=(0.03, -0.42, 0.1),  # the split hood down into the folds
        upperArmL=(-4, 0, 10), upperArmR=(-4, 0, -10), foreArmL=(16, 0, 14), foreArmR=(16, 0, -14),
        morph_slack=[1.0], **opened,  # (the scarf down with the gown it lies on: whisperer.py `_slack`)
    )
    c.key((s0 + s1) // 2, ease='in', **pose(b, **dict(fallen, morph_empty=[0.45], morph_slack=[0.45], head=(-10, 9, 10), head_at=(0.01, -0.2, 0.02))))
    c.key(s1, ease='in', **pose(b, **fallen))
    c.key(s1 + 8, ease='out', **pose(b, **dict(fallen, head=(44, 10, 18), head_at=(0.03, -0.44, 0.1))))  # (settling)
    c.key(F, ease='smooth', **pose(b, **dict(fallen, head=(44, 10, 18), head_at=(0.03, -0.44, 0.1))))
    nought_till_moved(c)
    m0, m1, mask = beats.MASK
    c.layer(shed(sk, mod, 'mask', m0, m1, mask, (-84, 28, 0), lift=0.1, into=(0.0, 0.0, -0.07)))  # the waxen face: on its back on the floor
    h0, h1, hands = beats.HANDS
    for prop, s, k in (('shedL', 1, 0), ('shedR', -1, 1)):
        c.layer(shed(sk, mod, prop, h0 + 2 * k, h1 + 3 * k, hands[k], (8 + 2 * k, s * (40 + 15 * k), s * (14 - 4 * k)), lift=0.12, into=(0.022 * s, 0.008, -0.045)))
    # (blood only: its sounds are marked on the Mi-Go's own clip of the same frames, whisperer_eldritch_fall.unfold, which the fight plays)
    c.mark(gore_chest=[t + 1, beats.LIMBS[1] + 2], gore_head=beats.HEAD[0] + 3, gore_upperArmL=a + 2, gore_upperArmR=a + 4, gore_hips=beats.LIMBS[2] + 2)
    return c


def husk(sk, mod):
    """What is left in the chair once the thing is out of it: the change's last frame, held (its carried pose in the second phase,
    `stagger@1`: where `phase` ends, tools/creatures/seams.py). The game never plays it: by then the body fought is the second."""
    import motion
    end = motion.channels(mod, phase(sk, mod), beats.FRAMES)
    c = Clip('stagger@1', 4, base=carried(sk, mod))
    for f in (0, 4):
        c.key(f, ease='linear', **{k: np.asarray(v, float) for k, v in end.items()})
    return c


def made():
    return (stagger, death, arrive, phase, husk)
