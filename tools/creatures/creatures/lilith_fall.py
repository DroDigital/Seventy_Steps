"""
Lilith's stagger, her fall, her coming and her phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for them. The tale
gives her coming ("the insane titter of a naked phosphorescent thing which swam into sight, scrambled ashore, and climbed up to squat
leeringly on a carved golden pedestal") and her end (the pedestal shoved into the water, "never dredged up"; data/bossDeathsWaking.ts:
"She goes over with it into the black water, sinking from the feet, her phosphorescence going out"). Every pose and timing is invented,
fitting (the sheet). Reeling, she is knocked up out of her crouch, the jaw open, the claws thrown out, and drops back into it. Her
fall: a shriek, the body flung back, the arms clawing up at the air, and she sinks into a deep crouch, the arms still raised, the face
up; the treatment takes her down into the water from there. Her coming (`arrive`, bid by her scene: data/cutscenesMore.ts): squatted low
as she climbed up, leering, she titters, and rises into her crouch. Her phase's change (`phase`, 2026-12-21): her unveiling, below.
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


UNVEIL = {'shut': 18, 'shoulder': (36, 62), 'elbow': (46, 72), 'fingers': (56, 82), 'snap': 86, 'hold': (90, 118), 'settle': 146}
# the wings' beats in her change (lilith_wingbeat.unveil): drawn shut by `shut`; the shoulders lift them away, the elbows open, the
# fingers spread, each beat over the last; the membrane snaps taut on `snap`; held spread wide over her flung arms; let down to the rest
BREAK = 40  # the break: the cry, and she begins to rise
RISE = {'hips': (40, 66, 92), 'spine': (42, 64, 100), 'chest': (46, 70, 116), 'neck': (50, 74, 124), 'head': (52, 78, 132)}
# each bone of her trunk: from the break up to and a little past her second carriage (the first two), and settled into it (the third)
PAST = {'hips': (0.0, 0.012, 0.0), 'spine': (-4.0, 0.0, 0.0), 'chest': (-9.0, 0.0, 0.0), 'neck': (-6.0, 0.0, 0.0), 'head': (-22.0, 0.0, 0.0)}
ARMS = (42, 62, 112, 138)  # the arms: from her clutch flung wide, held so through the titter, and let down into her second carriage
SWAP = 100  # (her second phase's clips under the act from here: src/data/modelStages.ts)


def _shudder(f0, f1, f2, size=3.0):
    """A layer: her gathered body shuddering, from `f0` to its height at `f1` (the break), dying away by `f2`: the spine, the chest, the
    neck and the head jerked on uneven beats, the hips jolted."""
    from math import exp, pi, sin

    def layer(f, ch):
        if not f0 < f < f2:
            return
        if f < f1:
            env = sin(0.5 * pi * (f - f0) / (f1 - f0)) ** 2
        else:
            u = (f - f1) / (f2 - f1)
            env = exp(-3.0 * u) * (1.0 - u)
        for k, (bone, scale) in enumerate((('spine', 0.5), ('chest', 1.0), ('neck', 0.7), ('head', 1.0))):
            a = size * env * scale
            ch.add(bone, (a * sin(0.91 * f + 1.3 * k), 0.6 * a * sin(1.13 * f + 0.7 * k), 0.5 * a * sin(0.87 * f + 2.1 * k)))
        ch.add('hips', (0.0, 0.005 * env * sin(1.01 * f), 0.0))
    return layer


def phase(sk, mod):
    """Laid over what she plays as her second phase begins (`act`), from her first phase's carriage to her second's: her unveiling
    (2026-12-21, the author's "smooth but visceral"; before it the clip only drew her up and let her down, the wings flaring). She gathers
    herself lower into her crouch, the claws drawn in to her breast and the wings drawn shut tight against her back, shuddering; on the
    break she rises a bone at a time from the hips to the head, past her height and settled, the arms flung wide and the head thrown back
    on a long titter, as the wings open over her in overlapping beats (lilith_wingbeat.unveil: the shoulders, the elbows, the fingers,
    the membrane snapping taut). Nothing wounds her: no blood. Its sounds are marked where the motion makes them (`snd_*`:
    data/creatureFoley.ts).

    The clip is solved in her first phase's carriage throughout (`stage` nought) and keys the second's difference on each bone of it,
    each on its own beat (`up`), so it ends in her second's carried pose to the bone (tools/creatures/seams.py)."""
    import lilith as made
    b0 = mod.base(sk, hang=False, stage=0)
    b1 = mod.base(sk, hang=False, stage=1)
    n = 150
    c = Clip('phase', n, base=b0)
    r0, r1 = carried(b0), carried(b1)
    d = {name: np.asarray(made.CARRIED[1][name], float) - np.asarray(made.CARRIED[0][name], float) for name in made.CARRIED[0]}

    def up(name, share=1.0, plus=(0.0, 0.0, 0.0)):
        """The bone `name` at `share` of the way into her second carriage, and `plus` over it."""
        return np.asarray(r0[name], float) + share * d[name] + np.asarray(plus, float)
    c.key(0, **r0)
    # gathered: lower into her crouch, the back hunched and the head bowed over the claws drawn in to her breast
    hug = dict(r0, elbowL=(0.4, -0.6, -0.4), elbowR=(-0.4, -0.6, -0.4), wristL=(10.0, -30.0, -10.0), wristR=(10.0, 30.0, 10.0), **hooked('L', 'R', curl=44.0))
    hug = place(mod, sk, hug, 'L', 'clawL', [0.1, 1.18, 0.26])
    hug = place(mod, sk, hug, 'R', 'clawR', [-0.1, 1.2, 0.27])  # the claws turned in, toward her own breast
    arm = ('handL', 'handR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'curlL', 'curlR', 'f1L', 'f1R', 'thumbL', 'thumbR')
    c.key(4, ease='linear', **{k: r0[k] for k in arm})
    c.key(20, ease='smooth', **{k: hug[k] for k in arm})
    c.key(BREAK - 2, ease='linear', **{k: hug[k] for k in arm})
    c.key(4, ease='linear', hips=r0['hips'], spine=r0['spine'], chest=r0['chest'], neck=r0['neck'], head=r0['head'], jaw=(0, 0, 0), clavL=(0, 0, 0), clavR=(0, 0, 0))
    c.key(22, ease='smooth', hips=(0.0, -0.04, -0.01), spine=up('spine', 0.0, (4.0, 0, 0)), chest=up('chest', 0.0, (8.0, 0, 0)), neck=up('neck', 0.0, (5.0, 0, 0)),
          head=up('head', 0.0, (9.0, 0, 0)), jaw=(4, 0, 0), clavL=(0, 0, 4.0), clavR=(0, 0, -4.0))
    # the break: she sinks her deepest, the jaw thrown open
    c.key(BREAK, ease='out', hips=(0.0, -0.06, -0.012), spine=up('spine', 0.0, (6.0, 0, 0)), chest=up('chest', 0.0, (10.0, 0, 0)),
          neck=up('neck', 0.0, (6.0, 0, 0)), head=up('head', 0.0, (11.0, 0, 0)), jaw=(18, 0, 0), clavL=(0, 0, 5.0), clavR=(0, 0, -5.0))
    # the rise, a bone at a time from the hips to the head: each up past its mark, then settled into it
    for name, (f0, f1, f2) in RISE.items():
        c.key(f0 + 2, ease='smooth', **{name: (np.asarray((0.0, -0.058, -0.012)) if name == 'hips' else up(name, 0.0, ({'spine': 6.0, 'chest': 10.0, 'neck': 6.0, 'head': 11.0}[name], 0, 0)))})
        c.key(f1, ease='smooth', **{name: up(name, 1.0, PAST[name])})
        c.key(f2, ease='smooth', **{name: up(name)})
    c.key(RISE['head'][1] + 18, ease='smooth', head=up('head', 1.0, (-24.0, 4.0, 8.0)))  # (the head thrown back, tipped as she titters)
    c.key(RISE['chest'][0] + 2, ease='smooth', clavL=(0, 0, 3.0), clavR=(0, 0, -3.0))
    c.key(RISE['chest'][1], ease='smooth', clavL=(0, 0, -4.0), clavR=(0, 0, 4.0))  # the shoulders thrown back and the breast opened
    c.key(RISE['chest'][2], ease='smooth', clavL=(0, 0, 0), clavR=(0, 0, 0))
    # the arms flung wide out of the clutch, the palms open to you, held so through the titter, and let down into her second carriage
    wide = dict(r0, elbowL=(0.5, -0.4, -0.6), elbowR=(-0.5, -0.4, -0.6), wristL=(-20.0, 0.0, -30.0), wristR=(-20.0, 0.0, 30.0), **hooked('L', 'R', curl=8.0))
    wide = place(mod, sk, wide, 'L', 'clawL', [0.94, 1.58, 0.06])
    wide = place(mod, sk, wide, 'R', 'clawR', [-0.94, 1.58, 0.06])
    c.key(ARMS[0], ease='linear', **{k: hug[k] for k in arm})
    c.key(ARMS[1], ease='out', **{k: wide[k] for k in arm})
    held_ = dict({k: wide[k] for k in arm}, handL=np.asarray(wide['handL'], float) + [0.03, 0.04, 0.02], handR=np.asarray(wide['handR'], float) + [-0.03, 0.05, 0.02])
    c.key(ARMS[2], ease='smooth', **held_)
    c.key(ARMS[3], ease='smooth', **{k: r1[k] for k in arm})
    c.layer(titter(BREAK, 112, size=14.0, beats=13.0))  # the long titter, from the break
    # settled into her second carriage: on the last frame every bone her second phase's, as `idle@1` and `stagger@1` begin
    end = dict(r1)
    for name in d:
        end[name] = up(name)
    c.key(n, ease='smooth', **end)
    c.layer(_shudder(6, BREAK, 66, size=3.4))
    for a in FEET:
        c.plant(a, 0, n)
    c.mark(cry=BREAK, swap=SWAP, snd_rustle=6, snd_creak=UNVEIL['shoulder'][0], snd_unfurl=UNVEIL['elbow'][0] + 2, snd_snap=UNVEIL['snap'], snd_titter=BREAK)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
