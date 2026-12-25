"""
Ephraim Waite's stagger, his fall, his coming and his phase's change (docs/CREATURE_MODELS.md §8), in Asenath's body, on the game's
frames for them. Reeling, the small body is rocked back on its heels and the head comes back to what struck it first. His fall is the
tale's end of that body: "the dwarfed, humped figure"; "What they finally found inside Edward's oddly-assorted clothes was mostly
liquescent horror": the body slumps inside its coat, the knees going, down onto them and forward over them, the head last, and the
death's own treatment takes it to ruin from the feet up (data/bossDeathsWaking.ts). His coming (`arrive`, bid by his scene:
data/cutscenesRest.ts) is the sheet's: still, the head down; then the eyes come up and blaze ("old Ephraim's soul glaring out of that
she-devil's eyes"). His phase's change (`phase`, 2026-12-21, the boss rework programme) is the exchange made visible: Ephraim takes
her body for his own, and her carriage, her hands and her face become his (`_exchange`). Every pose and timing invented, fitting (the
sheet).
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


SWAP = 104  # the frame of `phase` from which the game plays his second phase's clips under it (modelPlayer.ts: its `swap` marker)
JOLT = 6  # his soul driven into her: she is struck rigid, the hands thrown open, the head snapped back, a gasp
CLUTCH = (16, 34)  # her hands at her temples, the elbows out, as the mind is taken
BREAK = 44  # the break: the face wrenched aside, the cry; from here she is his
HIPS = (46, 82)  # his stoop come on bone by bone, from the knees up:
SPINE = (48, 88)
CHEST = (52, 96)
NECK = (58, 102)
HEAD = (62, 112)  # the head thrust up out of the stoop last, to glare
FACE = {'glare': (50, 72), 'brow': (56, 80), 'mouth': (64, 88), 'gaunt': (70, 104)}  # his face come up in hers, each on its own beat
DOWN = (50, 66)  # the hands, flung off her head on the cry, drawn down and clawing
HOOK = {'L': (64, 88), 'R': (70, 96)}  # each hand's fingers hooked into his grip, the wrists turned in


def _convulse(f0, f1, f2, size=2.6):
    """A layer: the shudder of the exchange through her, from `f0` to its height at `f1` (the break), dying away by `f2`: the hips first,
    the spine, the chest, the neck and the head, each a frame after the one under it, jerked on uneven beats."""
    from math import exp, pi, sin

    def layer(f, ch):
        if not f0 < f < f2:
            return
        for k, (bone, scale) in enumerate((('spine', 0.4), ('chest', 0.8), ('neck', 0.7), ('head', 1.0))):
            g = f - k
            if g < f1:
                env = sin(0.5 * pi * max(0.0, g - f0) / (f1 - f0)) ** 2
            else:
                u = min(1.0, (g - f1) / (f2 - f1))
                env = exp(-3.0 * u) * (1.0 - u)
            a = size * env * scale
            ch.add(bone, (a * sin(0.91 * g + 1.1 * k), 0.7 * a * sin(1.13 * g + 0.6 * k), 0.6 * a * sin(0.79 * g + 1.9 * k)))
        u = (f - f0) / (f2 - f0)
        ch.add('hips', (0.0, 0.003 * sin(pi * u) * sin(1.03 * f), 0.0))
    return layer


def phase(sk, mod):
    """Laid over what she plays as his second phase begins (`act`), from his first phase's carriage, Asenath's, to his second's, his.
    His soul is driven into her: she is struck rigid with a gasp, the hands thrown open; she clutches at her temples, shuddering harder
    as the mind is taken; at the break her face is wrenched aside and she cries out; then old Ephraim settles into her a bone at a time,
    the knees bending, the back stooping, the head thrust up out of it last; his face comes up in hers (the eyes narrowed to his glare, the
    brow knit, the mouth set, the cheeks hollowed: ephraim_waite_face); and her hands come down off her head and hook into his grip.
    The exchange wounds nothing: no blood.

    The clip is solved in his first phase's carriage throughout (`stage` nought) and keys the second's difference on each bone of it, each
    on its own beat (`up`), so it ends in his second's carried pose to the bone (tools/creatures/seams.py)."""
    import ephraim_waite as made
    b0 = mod.base(sk, hang=False, stage=0)
    b1 = mod.base(sk, hang=False, stage=1)
    n = 150
    c = Clip('phase', n, base=b0)
    r0, r1 = dict(held(b0)), dict(held(b1))
    d = {name: np.asarray(made.CARRIED[1][name], float) - np.asarray(made.CARRIED[0][name], float) for name in made.CARRIED[0]}

    def up(name, share=1.0, plus=(0.0, 0.0, 0.0)):
        """The bone `name` at `share` of the way into his second carriage, and `plus` over it."""
        return np.asarray(r0[name], float) + share * d[name] + np.asarray(plus, float)
    c.key(0, **r0)
    # the jolt: struck rigid, drawn up and back, the hands thrown open, a gasp
    c.key(JOLT, ease='out', hips=(0.0, 0.006, -0.012), spine=(-3, 0, 0), chest=(-7, 0, 0), neck=(-4, 0, 0), head=(-10, 0, 0), jaw=(10, 0, 0),
          curlL=(0,), curlR=(0,), thumbL=(0,), thumbR=(0,), clavL=(0, 0, 3), clavR=(0, 0, -3))
    # her hands at her temples, the elbows out, the fingers spread and pressing; the head bowed into them
    clutch = dict(r0, chest=(2, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), elbowL=(0.5, -0.5, 0.7), elbowR=(-0.5, -0.5, 0.7),
                  wristL=(-20, 40, 0), wristR=(-20, -40, 0), curlL=(26,), curlR=(26,), thumbL=(8,), thumbR=(8,))
    clutch = place(mod, sk, clutch, 'L', 'palmL', [0.125, 1.49, 0.045])  # the palms flat on her temples, the fingers up into the hair,
    clutch = place(mod, sk, clutch, 'R', 'palmR', [-0.125, 1.49, 0.045])  # the elbows before her face (the wrist bent 42 degrees)
    arms = ('handL', 'handR', 'elbowL', 'elbowR', 'wristL', 'wristR')
    c.key(JOLT + 2, ease='smooth', **{k: r0[k] for k in arms})
    c.key(CLUTCH[0], ease='smooth', **{k: clutch[k] for k in arms}, curlL=(20,), curlR=(24,))
    c.key(CLUTCH[1], ease='linear', **{k: clutch[k] for k in arms}, curlL=(34,), curlR=(36,), thumbL=(14,), thumbR=(14,))
    c.key(CLUTCH[0] + 2, ease='smooth', hips=(0.0, -0.004, 0.004), spine=(1, 0, 0), chest=(2, 0, 0), neck=(4, 0, 0), head=(8, 0, 0), jaw=(4, 0, 0),
          clavL=(0, 0, 4), clavR=(0, 0, -4))
    c.key(CLUTCH[1], ease='smooth', head=(10, -4, 3), jaw=(6, 0, 0))
    # the break: the face wrenched aside and up, the jaw thrown open on the cry
    c.key(BREAK, ease='out', head=(-14, 10, -8), neck=(-5, 4, -3), chest=(-4, 3, -1), jaw=(16, 0, 0))
    c.key(BREAK + 8, ease='smooth', head=(-10, 8, -6), jaw=(10, 0, 0))
    # and her hands flung off her head on the cry, the fingers sprung open, the palms out
    flung = dict(r0, chest=(-4, 3, -1), elbowL=(0.8, -0.4, 0.4), elbowR=(-0.8, -0.4, 0.4), wristL=(-10, 10, 0), wristR=(-10, -10, 0))
    flung = place(mod, sk, flung, 'L', 'palmL', [0.3, 1.5, 0.2])
    flung = place(mod, sk, flung, 'R', 'palmR', [-0.31, 1.48, 0.21])
    c.key(BREAK - 3, ease='smooth', **{k: clutch[k] for k in arms})
    c.key(BREAK + 2, ease='out', **{k: flung[k] for k in arms}, curlL=(6,), curlR=(8,), thumbL=(0,), thumbR=(0,))
    # his stoop comes on a bone at a time from the knees up, each a little past its mark and settling
    c.key(HIPS[0], ease='smooth', hips=(0.0, -0.006, 0.002))
    c.key(HIPS[1] - 8, ease='smooth', hips=up('hips', 1.0, (0.0, -0.008, -0.002)))
    c.key(HIPS[1], ease='smooth', hips=up('hips'))
    c.key(SPINE[0], ease='smooth', spine=up('spine', 0.0, (0.5, 0, 0)))
    c.key(SPINE[1], ease='smooth', spine=up('spine', 1.0, (1.0, 0, 0)))
    c.key(CHEST[0], ease='smooth', chest=up('chest', 0.0, (-2.0, 2.0, -1.0)), clavL=(0, 0, 3), clavR=(0, 0, -3))
    c.key(CHEST[1], ease='smooth', chest=up('chest', 1.0, (1.5, 0, 0)), clavL=(0, 0, 2.5), clavR=(0, 0, -2.5))  # (the shoulders drawn up and round)
    c.key(NECK[0], ease='smooth', neck=up('neck', 0.0, (-1.0, 6.0, -3.0)))
    c.key(NECK[1], ease='smooth', neck=up('neck', 1.0, (1.0, 0, 0)))
    c.key(HEAD[0], ease='smooth', head=up('head', 0.0, (4.0, 10.0, -6.0)), jaw=(4, 0, 0))
    c.key(HEAD[1] - 10, ease='smooth', head=up('head', 1.0, (-3.0, 0.0, 0.0)), jaw=(1, 0, 0))  # thrust up past its mark, to glare
    c.key(HEAD[1], ease='smooth', head=up('head'))
    # his face come up in hers, each on its own beat, a little past and settled
    for name, (f0, f1) in FACE.items():
        c.key(f0, ease='linear', **{'morph_' + name: [0.0]})
        c.key(f1 - 6, ease='smooth', **{'morph_' + name: [1.1]})
        c.key(f1, ease='smooth', **{'morph_' + name: [1.0]})
    # her hands drawn down off her head, clawing; then each hooked into his grip as it hangs
    claw = dict(r0, elbowL=(0.8, 0.0, -0.4), elbowR=(-0.8, 0.0, -0.4), wristL=(-14, 0, 0), wristR=(-14, 0, 0))
    claw = place(mod, sk, claw, 'L', 'palmL', [0.16, 1.16, 0.2])
    claw = place(mod, sk, claw, 'R', 'palmR', [-0.16, 1.14, 0.2])
    c.key(DOWN[0], ease='smooth', **{k: flung[k] for k in arms})
    c.key(DOWN[1], ease='smooth', **{k: claw[k] for k in arms}, curlL=(70,), curlR=(70,), thumbL=(30,), thumbR=(30,))
    for s in 'LR':
        f0, f1 = HOOK[s]
        c.key(f0, ease='smooth', **{'curl' + s: (58.0,), 'thumb' + s: (20.0,)})
        c.key(f1 - 6, ease='smooth', **{'curl' + s: (68.0,), 'thumb' + s: (38.0,)})
        c.key(f1, ease='smooth', **{'curl' + s: b1['curl' + s], 'thumb' + s: b1['thumb' + s]})
        c.key(f0 + 6, ease='smooth', **{k + s: claw[k + s] for k in ('hand', 'elbow', 'wrist')})
        c.key(f1 + 4, ease='smooth', **{k + s: b1[k + s] for k in ('hand', 'elbow', 'wrist')})
    # he stands in her and glares, breathing hard through the set mouth
    c.key(118, ease='smooth', jaw=(2, 0, 0))
    c.key(130, ease='smooth', jaw=(0, 0, 0))
    end = dict(r1)
    for name in d:
        end[name] = up(name)
    c.key(n, ease='smooth', **end)
    c.layer(_convulse(JOLT, BREAK, 84))
    c.mark(cry=BREAK, swap=SWAP, snd_gasp=JOLT, snd_exchange=BREAK, snd_creak=[SPINE[0] + 6, CHEST[0] + 14], snd_knuckle=HOOK['L'][0] + 10,
           snd_rasp=114)
    for a in FEET:
        c.plant(a, 0, n)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
