"""
Dr Muñoz's change of phase (2026-12-21, the boss rework programme; docs/creature_models/dr_munoz.md, Phase), laid over what he plays
as his second phase begins (render/models/modelPlayer.ts `act`). "Cool Air": the pump of his cold room fails, and the cold that "had
been keeping him alive" goes; a dead man, he holds together by will ("that strange and terrible will"), and his flesh goes on giving
way. Struck by it, he clutches himself, the arms wrapped hard about his chest, and staggers back a step; a shudder builds up through his
spine to the head and breaks in a choked cry; he sags, the knees going; then by will he rises, a bone at a time from the hips up, the
head last, into a laboured, bowed carriage, and lets go of himself, a hand at a time. His flesh gives on its own beats as he does
(dr_munoz_decay): the face sags, the skin of the face and hands slackens into the bone and goes dark, and his blood, which is dark,
seeps out at the collar and then at the cuffs as the hands come away (a few drops let fall from each: `seep_` markers). Only the
seeping is a wound: no gush.

The clip is solved in his first phase's carriage throughout (`stage` nought) and keys the second's difference on each bone of it, each
on its own beat (`up`), so it ends in his second's carried pose to the bone (tools/creatures/seams.py). Every pose and timing invented,
fitting (the sheet).
"""

from __future__ import annotations

from math import exp, pi, sin

import numpy as np

from biped_blow import held, reachable
from keykit import Clip

from dr_munoz_hands import clasped

PUMP = 4  # the pump fails: he is struck rigid, the head come up and turned to listen, the hands thrown open
CLUTCH = (12, 30)  # his arms wrapped hard about his chest, each hand gripping the other side of it
STEP = (22, 32)  # staggered back: the right foot back a step, the hips back and down, the trunk folded over the arms
BREAK = 58  # the shudder's height: the head jerked back, the choked cry; then he sags
SAG = (60, 78)  # the knees going, the trunk folding, the head hung, the right shoulder dropped
RETURN = (90, 104)  # the right foot drawn back under him as he rises
HIPS = (80, 112)  # his will raising him a bone at a time, from the hips up:
SPINE = (84, 116)
CHEST = (88, 122)
NECK = (94, 128)
HEAD = (100, 138)  # the head last, lifted to regard what is before him
LET = {'R': (96, 120), 'L': (106, 132)}  # each hand let go of himself and lowered to hang, the right first
DECAY = {'sag': (36, 72), 'slack': (52, 100), 'collar': (64, 118), 'cuffs': (92, 134)}  # his flesh giving way, each on its own beat
SWAP = 112  # the frame from which the game plays his second phase's clips under it (modelPlayer.ts: its `swap` marker)
SEEPS = {'seep_neck': [70, 88], 'seep_handR': [106], 'seep_handL': [120]}  # a few drops let fall where his blood seeps
FEET = ('heelL', 'ballL', 'heelR', 'ballR')


def _shudder(f0, f1, f2, size=2.4):
    """A layer: the shudder of the failing body, from `f0` to its height at `f1` (the break), dying away by `f2`: the spine first, then
    the chest, the neck and the head, each a frame after the one under it, jerked on uneven beats; the clutching fingers with it."""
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
            ch.add(bone, (a * sin(0.97 * g + 1.3 * k), 0.7 * a * sin(1.21 * g + 0.5 * k), 0.6 * a * sin(0.83 * g + 1.7 * k)))
        u = (f - f0) / (f2 - f0)
        ch.add('hips', (0.0, 0.003 * sin(pi * u) * sin(1.07 * f), 0.0))
        for s, ph in (('L', 0.0), ('R', 1.9)):
            ch['curl' + s] = (float(ch.v('curl' + s)[0]) + 5.0 * sin(pi * u) * sin(1.31 * f + ph),)
    return layer


def phase(sk, mod):
    import dr_munoz as made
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
    # the pump fails: struck rigid, drawn up, the head come up and turned to his left, toward the machine; the hands thrown open
    c.key(PUMP, ease='out', hips=(0.0, 0.005, -0.006), spine=(-2, 0, 0), chest=(-5, 2, 0), neck=(-3, 4, 0), head=(-8, 12, 2), jaw=(6, 0, 0),
          curlL=(2,), curlR=(4,), thumbL=(0,), thumbR=(0,), clavL=(0, 0, 3), clavR=(0, 0, -3))
    # his arms wrapped hard about his chest: the right hand low on his left side, the left over it high on his right, the palms in
    folded = dict(r0, hips=(0.0, -0.03, -0.05), hips_rot=(6, -2, 0), spine=(5, -2, 0), chest=(9, -4, 1), neck=(4, 0, 0), head=(8, -4, 0),
                  elbowL=(0.8, -0.3, 0.4), elbowR=(-0.7, -0.6, 0.3))
    clutch = clasped(mod, sk, folded, 'R', (0.15, 1.06, 0.075), (-0.6, 0.0, -0.8))
    clutch = clasped(mod, sk, clutch, 'L', (-0.155, 1.2, 0.085), (0.6, 0.0, -0.8))  # (the left forearm over the right)
    arms = ('handL', 'handR', 'elbowL', 'elbowR', 'wristL', 'wristR')
    c.key(PUMP + 2, ease='smooth', **{k: r0[k] for k in arms})
    for s, f in (('R', CLUTCH[0] - 4), ('L', CLUTCH[0])):  # (each brought up before him first, and so about him: never through him)
        way = (np.asarray(r0['hand' + s], float) + np.asarray(clutch['hand' + s], float)) / 2 + [0.0, 0.04, 0.2]
        c.key(f, ease='smooth', **{'hand' + s: way, 'elbow' + s: clutch['elbow' + s], 'wrist' + s: np.asarray(clutch['wrist' + s], float) * 0.5})
    c.key(CLUTCH[0] + 4, ease='smooth', **{k: clutch[k] for k in ('handR', 'elbowR', 'wristR')}, curlR=(30,), thumbR=(20,))  # (the right first,
    c.key(CLUTCH[0] + 8, ease='smooth', **{k: clutch[k] for k in ('handL', 'elbowL', 'wristL')}, curlL=(30,), thumbL=(20,))  # the left over it)
    c.key(CLUTCH[1], ease='linear', **{k: clutch[k] for k in arms}, curlL=(52,), curlR=(54,), thumbL=(34,), thumbR=(34,))  # gripping harder
    c.key(PUMP + 6, ease='smooth', head=(-6, 10, 2), neck=(-2, 3, 0), jaw=(3, 0, 0))
    # staggered back a step, the right foot set back, the trunk folded over his arms
    fr = np.asarray(b0['footR'], float)
    back = fr + [-0.02, 0.0, -0.17]
    c.key(STEP[0], ease='smooth', footR=fr, footR_rot=b0['footR_rot'])
    c.key(STEP[0] + 5, ease='smooth', footR=(fr + back) / 2 + [0.0, 0.045, 0.0], footR_rot=(12, 12, 0))
    c.key(STEP[1], ease='out', footR=back, footR_rot=(0, 14, 0))
    c.key(CLUTCH[0] + 4, ease='smooth', hips=(0.0, -0.006, 0.0), spine=(1, 0, 0), chest=(3, -1, 0), neck=(2, 0, 0), head=(2, 2, 0))
    c.key(STEP[1] + 2, ease='out', **{k: folded[k] for k in ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head')}, jaw=(2, 0, 0))
    c.key(BREAK - 10, ease='smooth', hips=(0.0, -0.034, -0.04), hips_rot=(7, -2, 1), spine=(6, -2, 0), chest=(11, -4, 2), neck=(6, 0, 0), head=(12, -4, 2))
    # the break: the head jerked back, the chest recoiling, the jaw open on the choked cry
    c.key(BREAK, ease='out', chest=(4, -2, 0), neck=(-6, 2, 0), head=(-16, 6, 4), jaw=(16, 0, 0))
    c.key(BREAK + 4, ease='smooth', jaw=(12, 0, 0))
    # he sags: the knees going, the trunk folding, the head hung, the right shoulder dropping
    sunk = dict(hips=(0.0, -0.085, -0.05), hips_rot=(9, -2, -2), spine=(8, -2, 2), chest=(14, -4, 4), neck=(6, 0, 0), head=(7, 9, -6))  # (the head hung away from the hand at his shoulder)
    c.key(SAG[0] - 4, ease='smooth', hips=(0.0, -0.04, -0.042), hips_rot=(7, -2, 0), spine=(5, -2, 0))
    c.key(SAG[1] - 4, ease='in', **{k: np.asarray(v, float) * 1.04 for k, v in sunk.items()})  # (a little past, and caught)
    c.key(SAG[1], ease='smooth', **sunk)
    c.key(SAG[1] - 6, ease='smooth', jaw=(6, 0, 0))
    c.key(SAG[0] + 6, ease='smooth', clavR=(0, 0, 0))
    c.key(SAG[1] + 4, ease='smooth', clavR=up('clavR', 1.4), clavL=up('clavL', 0.6))
    c.key(BREAK + 2, ease='smooth', **{k: clutch[k] for k in arms})
    c.key(SAG[1], ease='smooth', **clasped(mod, sk, dict(clutch, **sunk), 'R', (0.15, 1.05, 0.075), (-0.6, 0.0, -0.8)))  # (held on as he sinks)
    # by will he rises into his second carriage, a bone at a time from the hips up, each a little past its mark and settling
    c.key(RETURN[0], ease='smooth', footR=back, footR_rot=(0, 14, 0))
    c.key((RETURN[0] + RETURN[1]) // 2, ease='smooth', footR=(fr + back) / 2 + [0.0, 0.03, 0.0], footR_rot=(10, 10, 0))
    c.key(RETURN[1], ease='smooth', footR=fr, footR_rot=b0['footR_rot'])
    c.key(HIPS[0], ease='smooth', hips=np.asarray(sunk['hips']) + [0.0, 0.004, 0.0], hips_rot=sunk['hips_rot'])
    c.key(HIPS[1] - 8, ease='smooth', hips=up('hips', 1.0, (0.0, 0.006, 0.004)), hips_rot=up('hips_rot', 1.0, (1.0, 0.0, 0.0)))
    c.key(HIPS[1], ease='smooth', hips=up('hips'), hips_rot=up('hips_rot'))
    c.key(SPINE[0], ease='smooth', spine=sunk['spine'])
    c.key(SPINE[1], ease='smooth', spine=up('spine', 1.0, (-1.0, 0, 0)))
    c.key(CHEST[0], ease='smooth', chest=sunk['chest'])
    c.key(CHEST[1] - 6, ease='smooth', chest=up('chest', 1.0, (-1.5, 0, 0)))
    c.key(CHEST[1], ease='smooth', chest=up('chest'))
    c.key(NECK[0], ease='smooth', neck=sunk['neck'])
    c.key(NECK[1], ease='smooth', neck=up('neck', 1.0, (-1.0, 0, 0)))
    c.key(HEAD[0], ease='smooth', head=sunk['head'], jaw=(5, 0, 0))
    c.key(HEAD[1] - 10, ease='smooth', head=up('head', 1.0, (-4.0, -2.0, 1.0)), jaw=up('jaw', 1.0, (1.0, 0, 0)))  # lifted past its mark, to regard
    c.key(HEAD[1], ease='smooth', head=up('head'), jaw=up('jaw'))
    c.key(n - 4, ease='smooth', clavR=up('clavR'), clavL=up('clavL'))
    # his flesh giving way, each on its own beat, the darkening soaking in after the fall of the face
    for name, (f0, f1) in DECAY.items():
        c.key(f0, ease='linear', **{'morph_' + name: [0.0]})
        c.key(f1, ease='smooth', **{'morph_' + name: [1.0]})
    # and he lets go of himself, a hand at a time: the wrist leading off his chest, the fingers trailing, down to hang heavy
    for s in 'LR':
        f0, f1 = LET[s]
        keep = ('hand' + s, 'elbow' + s, 'wrist' + s)
        c.key(f0, ease='smooth', **{k: clutch[k] for k in keep}, **{'curl' + s: (50.0,), 'thumb' + s: (30.0,)})
        off = dict(clutch, **{'elbow' + s: b1['elbow' + s]})
        off['hand' + s] = (np.asarray(clutch['hand' + s], float) + np.asarray(b1['hand' + s], float)) / 2 + [0.0, 0.0, 0.08]
        off['wrist' + s] = (np.asarray(clutch['wrist' + s], float) + np.asarray(b1['wrist' + s], float)) / 2 + [-12.0, 0.0, 0.0]
        c.key((f0 + f1) // 2, ease='smooth', **{k: off[k] for k in keep}, **{'curl' + s: (28.0,), 'thumb' + s: (14.0,)})
        c.key(f1, ease='smooth', **{k: b1[k] for k in keep}, **{'curl' + s: b1['curl' + s], 'thumb' + s: b1['thumb' + s]})
    end = dict(r1)
    for name in d:
        end[name] = up(name)
    end.update(footR=fr, footR_rot=b0['footR_rot'])
    c.key(n, ease='smooth', **end)
    c.layer(_shudder(STEP[0], BREAK, 96))
    c.mark(cry=BREAK, swap=SWAP, snd_pump=1, snd_cry=BREAK, snd_slacken=DECAY['sag'][0] + 6, snd_seep=SEEPS['seep_neck'][0] - 2,
           snd_rattle=HEAD[0] + 8, **SEEPS)
    c.plant('heelL', 0, n)
    c.plant('ballL', 0, n)
    for a in ('heelR', 'ballR'):
        c.plant(a, 0, STEP[0])
        c.plant(a, STEP[1], RETURN[0])
        c.plant(a, RETURN[1], n)
    return c.layer(reachable(mod, sk))
