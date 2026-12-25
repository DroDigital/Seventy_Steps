"""
The Terrible Old Man's stagger, his going, his coming and his phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for
them. Reeling, the frail body is rocked back onto the cane and the head comes back at once to what struck it. He does not die (the
tale leaves him living, data/bossDeathsWaking.ts): his `death` is a going back, a step back and down onto the cane, the head bowed, the
whole of him leaning on it and still, held so while the death's own treatment takes him into the fog. His coming (`arrive`, bid by his
scene: data/cutscenesMore.ts) is the sheet's: bent over a bottle at his table, the left hand at it and the mouth working, as one who
talks to his bottles; then he turns his head, and lifts it, and smiles ("leaning quietly on his knotted cane and smiling hideously").
His phase's change (`phase`) is his straightening (2026-12-21): bearing down on the cane, shaking, he sags and cries out, then lets the
stoop go a bone at a time and rises into the tall lean man, the hands still, the cane taken in a new grip at his side; his second phase
keeps that carriage (its `<clip>@1`s: src/data/modelStages.ts). Every pose and timing invented, fitting
(the sheet).
"""

from __future__ import annotations

import numpy as np

from biped_blow import place, reachable
from keykit import Clip

from terrible_old_man_blows import carried, planted, struck
from terrible_old_man_clips import FEET, GAME


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('stagger', f, base=b)
    c.key(0, **rest)
    c.key(6, ease='out', **dict(struck(mod, sk, rest, [-0.27, 1.12, 0.22], [-0.33, 0.02, 0.4], pitch=-7, head=-14),
                                jaw=(10, 0, 0), hips_rot=(-5, 3, 2), handL=np.asarray(rest['handL'], float) + [0.06, 0.12, 0.03]))
    c.key(15, ease='smooth', **dict(struck(mod, sk, rest, [-0.28, 1.08, 0.26], [-0.33, 0.02, 0.38], pitch=-3, head=-6),
                                    jaw=(6, 0, 0), handL=np.asarray(rest['handL'], float) + [0.04, 0.08, 0.03]))
    c.key(24, ease='smooth', **struck(mod, sk, rest, [-0.3, 1.06, 0.3], [-0.32, 0.02, 0.34], pitch=4, head=3))  # caught on the cane
    c.key(f, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('death', f, base=b)
    c.key(0, **rest)
    c.key(10, ease='out', **dict(struck(mod, sk, rest, [-0.27, 1.1, 0.24], [-0.33, 0.02, 0.4], pitch=-6, head=-10), jaw=(8, 0, 0)))
    bowed = struck(mod, sk, dict(rest, hips=(0.0, -0.06, -0.02)), [-0.22, 0.94, 0.36], [-0.28, 0.0, 0.42], pitch=16, head=18)
    bowed = place(mod, sk, dict(bowed, curlL=(70,), elbowL=(0.5, -0.4, 0.5)), 'L', 'palmL', [-0.16, 1.01, 0.37])  # both hands on the cane's head, the left over the right
    c.key(24, ease='smooth', handL=[0.06, 1.04, 0.42], elbowL=(0.6, -0.3, 0.3))  # (the left hand brought round before the coat to the cane)
    c.key(40, ease='smooth', **dict(bowed, jaw=(2, 0, 0)))
    c.key(f, ease='smooth', **dict(bowed, head=(20, 0, 0), jaw=(0, 0, 0)))  # and still, held so: the fog takes him
    c.mark(cry=4)
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def arrive(sk, mod):
    """Laid over what he plays as his scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk, hang=False)
    rest = carried(b)
    c = Clip('arrive', 150, base=b)
    c.key(0, **rest)
    over = dict(rest, chest=(6, -8, 0), neck=(6, -10, 0), head=(16, -24, 6))
    over = place(mod, sk, dict(over, curlL=(55,), thumbL=(30,), elbowL=(0.6, -0.6, 0.2), wristL=(-20, 0, 0)), 'L', 'palmL', [0.26, 1.16, 0.4])
    c.key(12, ease='smooth', **over)  # bent over a bottle at his left, the hand at it
    for k, fr in enumerate(range(18, 76, 6)):  # talking to it
        c.key(fr, ease='smooth', **dict(over, jaw=(3 + 7 * (k % 2), 0, 0), head=(16 + (k % 2), -24, 6)))
    c.key(96, ease='smooth', **dict(rest, head=(-2, 6, 0), neck=(0, 3, 0)))  # he turns, and looks up from under the brow
    c.key(112, ease='out', **dict(rest, head=(-6, 2, 0), jaw=(5, 0, 0)))  # and the mouth opens in the beard: "smiling hideously"
    c.key(134, ease='smooth', **dict(rest, head=(-5, 1, 0), jaw=(4, 0, 0)))
    c.key(150, ease='smooth', **rest)
    c.mark(cry=112)
    planted(c, 150)
    return c.layer(reachable(mod, sk))


SWAP = 60  # the frame of `phase` from which the game plays his second phase's clips under it (modelPlayer.ts: its `swap` marker): as his hands go still, for what plays under the act shakes them until then
LEAN = (6, 24)  # he bears down on the cane, the left hand brought onto it over the right, shaking harder and harder
BREAK = 34  # the break: his knees give, he sags his deepest over the cane, and cries out
SPINE = (38, 60)  # then the stoop let go a bone at a time from the bottom up: the back,
CHEST = (44, 70)  # the chest and the shoulders drawn back,
NECK = (52, 76)  # the neck,
HEAD = (58, 84)  # and the head, lifted last, the chin over its mark, and settled
HIPS = (40, 66)  # the knees straightened under him as he rises
LET = (46, 60)  # the left hand let go of the cane; its shaking dies out; it closes hard, and opens still
GRIP = (64, 74, 88)  # the cane lifted, the right hand's grip turned round its head, and set down again at his side, upright


def _shudder(f0, f1, f2, size=3.0):
    """A layer: his old frame shaking as he bears down, from `f0` to its height at `f1` (the break), dying away by `f2`: the spine, the
    chest, the neck and the head jerked on uneven beats of seven to ten a second, the hips jolted."""
    from math import exp, pi, sin

    def layer(f, ch):
        if not f0 < f < f2:
            return
        if f < f1:
            env = sin(0.5 * pi * (f - f0) / (f1 - f0)) ** 2
        else:
            u = (f - f1) / (f2 - f1)
            env = exp(-2.5 * u) * (1.0 - u)
        for k, (bone, scale) in enumerate((('spine', 0.5), ('chest', 1.0), ('neck', 0.6), ('head', 0.9))):
            a = size * env * scale
            ch.add(bone, (a * sin(0.83 * f + 1.3 * k), 0.6 * a * sin(1.07 * f + 0.7 * k), 0.5 * a * sin(0.91 * f + 2.1 * k)))
        ch.add('hips', (0.0, 0.004 * env * sin(0.97 * f), 0.0))
    return layer


def _tremor(c, f0, f1, f2, f3, most=2.4):
    """A layer: his hands' shaking (terrible_old_man_clips.shaking), as he has it from `f0`, swelling to `most` times at `f1`, held to `f2`
    and dying out by `f3`: after it his hands are still."""
    from math import cos, pi

    from terrible_old_man_clips import shaking as shake

    def ease(t):
        t = min(1.0, max(0.0, t))
        return 0.5 - 0.5 * cos(pi * t)

    def layer(f, ch):
        if f >= f3:
            return
        k = 1.0 + (most - 1.0) * ease((f - f0) / (f1 - f0)) if f < f2 else most * (1.0 - ease((f - f2) / (f3 - f2)))
        shake(f, ch, k)
    return layer


def phase(sk, mod):
    """Laid over what he plays as his second phase begins (`act`), from his first phase's carriage to his second's (2026-12-21: the
    author's "smooth but visceral"; before it the clip drew him up and stooped him again, for the player had no carriage of a phase). He
    bears down on the cane, both hands on it, shaking harder and harder, his frame shuddering; at the break his knees give and he sags his
    deepest over it with a cry; then he lets the stoop go a bone at a time from the bottom up, the back, the chest and shoulders, the neck,
    the head lifted last, as the knees straighten under him; the left hand leaves the cane, its shaking dies out, it closes hard and opens
    still; and the cane is lifted, turned in a new grip and set down at his side: "the tall, lean, Terrible Old Man", who stays so. Nothing
    wounds him: no blood. Its sounds are marked where the motion makes them (`snd_*`: data/creatureFoley.ts).

    The clip is solved in his first phase's carriage throughout (`stage` nought) and keys the second's difference on each bone of it, each
    on its own beat (`up`), so it ends in his second's carried pose to the bone (tools/creatures/seams.py)."""
    import terrible_old_man as made
    b0 = mod.base(sk, hang=False, stage=0)
    b1 = mod.base(sk, hang=False, stage=1)
    n = 120
    c = Clip('phase', n, base=b0)
    r0, r1 = carried(b0), carried(b1)
    d = {name: np.asarray(made.CARRIED[1][name], float) - np.asarray(made.CARRIED[0][name], float) for name in made.CARRIED[0]}

    def up(name, share=1.0, plus=(0.0, 0.0, 0.0)):
        """The bone `name` at `share` of the way into his second carriage, and `plus` over it."""
        return np.asarray(r0[name], float) + share * d[name] + np.asarray(plus, float)
    c.key(0, **r0)
    # the strain: bearing down on the cane, the left hand brought onto it over the right, the shoulders hunched up, the head bowed
    lean = struck(mod, sk, dict(r0, hips=(0.0, -0.012, 0.006)), [-0.3, 1.04, 0.32], [-0.31, 0.02, 0.33], pitch=5, head=6)
    lean = place(mod, sk, dict(lean, curlL=(72,), thumbL=(40,), elbowL=(0.5, -0.4, 0.5), wristL=(-18, 0, 0)), 'L', 'palmL', [-0.24, 1.1, 0.33])
    c.key(LEAN[0], ease='smooth', **{k: v for k, v in r0.items() if k in ('handL', 'elbowL', 'curlL', 'thumbL', 'wristL')})
    c.key(LEAN[1], ease='smooth', **{k: v for k, v in lean.items() if k in ('handL', 'elbowL', 'curlL', 'thumbL', 'wristL', 'handR')})
    c.key(LEAN[0], ease='linear', spine=r0['spine'], chest=r0['chest'], neck=r0['neck'], head=r0['head'], clavL=(0, 0, 0), clavR=(0, 0, 0), jaw=(0, 0, 0))
    c.key(LEAN[1] + 4, ease='smooth', spine=lean['spine'], chest=lean['chest'], neck=lean['neck'], head=lean['head'], clavL=(0, 0, 3.5), clavR=(0, 0, -3.5),
          jaw=(3, 0, 0))
    c.key(0, hips=r0['hips'])
    c.key(LEAN[1], ease='smooth', hips=lean['hips'])
    # the break: the knees give and he sags his deepest over the cane, the jaw thrown open on his cry
    c.key(BREAK, ease='out', hips=(0.0, -0.045, 0.012))
    c.key(BREAK, ease='out', spine=up('spine', 0.0, (3.0, 0, 0)), chest=up('chest', 0.0, (9.0, 0, 0)), neck=up('neck', 0.0, (4.0, 0, 0)),
          head=up('head', 0.0, (10.0, 0, 0)), jaw=(16, 0, 0), clavL=(0, 0, 4.5), clavR=(0, 0, -4.5))
    c.key(BREAK + 4, ease='smooth', jaw=(12, 0, 0))
    # the rise: the knees straighten, and the stoop goes a bone at a time from the bottom up, each a little past its mark and settled
    c.key(HIPS[0], ease='smooth', hips=(0.0, -0.04, 0.012))
    c.key(HIPS[1], ease='smooth', hips=up('hips'))
    c.key(SPINE[0], ease='smooth', spine=up('spine', 0.0, (3.0, 0, 0)))
    c.key(SPINE[1], ease='smooth', spine=up('spine', 1.0, (-1.2, 0, 0)))
    c.key(CHEST[0], ease='smooth', chest=up('chest', 0.0, (8.0, 0, 0)), clavL=(0, 0, 4.0), clavR=(0, 0, -4.0))
    c.key(CHEST[1], ease='smooth', chest=up('chest', 1.0, (-2.5, 0, 0)), clavL=(0, 0, -1.5), clavR=(0, 0, 1.5))  # the shoulders drawn back and down
    c.key(NECK[0], ease='smooth', neck=up('neck', 0.0, (4.0, 0, 0)), jaw=(6, 0, 0))
    c.key(NECK[1], ease='smooth', neck=up('neck', 1.0, (-1.5, 0, 0)), jaw=(1, 0, 0))
    c.key(HEAD[0], ease='smooth', head=up('head', 0.0, (9.0, 0, 0)))
    c.key(HEAD[1], ease='smooth', head=up('head', 1.0, (-4.0, 2.0, 0)))  # the chin up over its mark: he looks down his nose at you
    # the left hand lets go of the cane and hangs; its shaking dies (`_tremor`); it closes hard into a fist, and opens slowly, still
    c.key(LET[0], ease='smooth', **{k: v for k, v in lean.items() if k in ('handL', 'elbowL', 'wristL')}, curlL=lean['curlL'], thumbL=lean['thumbL'])
    c.key(LET[0] + 7, ease='smooth', handL=[0.04, 1.06, 0.42], elbowL=(0.7, -0.2, 0.2))  # (brought round before the coat, not through the thigh)
    c.key(LET[1], ease='smooth', handL=b1['handL'], elbowL=b1['elbowL'], wristL=(-6, 0, 2), curlL=(88,), thumbL=(55,))
    c.key(LET[1] + 6, ease='smooth', curlL=(88,), thumbL=(55,))
    c.key(80, ease='smooth', wristL=b1['wristL'], curlL=b1['curlL'], thumbL=b1['thumbL'])
    # the cane: still bearing him through the rise, then lifted clear, the grip turned round its head, and set down at his side, upright
    c.key(LET[0], ease='smooth', handR=lean['handR'], tip=r0['tip'], wristR=r0['wristR'], elbowR=r0['elbowR'])
    c.key(GRIP[0], ease='smooth', handR=np.asarray(r0['handR'], float) + [0.0, 0.03, 0.0], tip=r0['tip'], wristR=r0['wristR'], elbowR=r0['elbowR'])
    mid = (np.asarray(r0['handR'], float) + np.asarray(b1['handR'], float)) / 2 + [0.0, 0.09, 0.0]
    c.key(GRIP[1], ease='out', handR=mid, tip=(np.asarray(r0['tip'], float) + np.asarray(b1['tip'], float)) / 2 + [0.0, 0.11, 0.0],
          wristR=(np.asarray(r0['wristR'], float) + np.asarray(b1['wristR'], float)) / 2, elbowR=b1['elbowR'])
    c.key(GRIP[2] - 3, ease='smooth', handR=np.asarray(b1['handR'], float) + [0.0, 0.02, 0.0], tip=np.asarray(b1['tip'], float) + [0.0, 0.03, 0.0],
          wristR=b1['wristR'], elbowR=b1['elbowR'])
    c.key(GRIP[2], ease='in', handR=b1['handR'], tip=b1['tip'])  # set down hard: the knock of it
    # and he smiles: "leaning quietly on his knotted cane and smiling hideously"
    c.key(92, ease='smooth', jaw=(1, 0, 0))
    c.key(100, ease='smooth', jaw=(6, 0, 0))
    c.key(110, ease='smooth', jaw=(4, 0, 0))
    # settled into his second carriage: on the last frame every bone his second phase's, as `idle@1` and `stagger@1` begin
    end = dict(r1)
    for name in d:
        end[name] = up(name)
    c.key(n, ease='smooth', **end)
    c.layer(_shudder(10, BREAK, 72, size=3.2))
    c.layer(_tremor(c, 0, BREAK - 4, LET[0], LET[1] + 2))
    c.mark(cry=BREAK, swap=SWAP, snd_creak=12, snd_crack=[SPINE[0] + 4, CHEST[0] + 10], snd_breath=HEAD[0] - 2, snd_cane=GRIP[2], snd_laugh=96)
    planted(c, n)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
