"""
Charles le Sorcier's carried clips (docs/CREATURE_MODELS.md §8). The tale shows him standing, speaking, throwing and leaping ("The
Alchemist"); how he waits is not told, so his idle is only a lean old body's: a shallow breath, the head turning slowly to regard what
is before him, the long white fingers crooking and easing at his sides. He walks bent, the head carried forward, the arms swinging
little in the tunic's sleeves; he hurries rather than runs, bent further. One clip the game lays over whatever plays
(render/models/modelPlayer.ts): `speak`, his jaw to his words (he speaks: the curse is his). Made for the game's frame data
(tools/creatures/export_data.mjs -> build/game.json); his feet are biped_gait.py's. His blows are in charles_le_sorcier_blows.py and
_throw.py, his curse, stagger and fall in _fall.py.
"""

from __future__ import annotations

import json
import os
from math import cos, sin, tau

import numpy as np

import biped
import biped_gait as gaitkit
from keykit import Clip
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['charles_le_sorcier']


def swung(s, forward, out=0.0):
    import charles_le_sorcier as made
    return biped.swung(made, s, forward, out)


def fingers(f, ch, k=1.0):
    """The long fingers crooking and easing, slowly, never in time with each other (each a whole number of beats in the idle's loop)."""
    a, b = sin(tau * f / 120.0), sin(tau * f / 90.0 + 1.1)
    ch['curlL'] = (float(ch.v('curlL', (38.0,))[0]) + 10.0 * k * a,)
    ch['curlR'] = (float(ch.v('curlR', (40.0,))[0]) + 10.0 * k * b,)
    ch.add('wristL', (3.0 * k * b, 0.0, 0.0))
    ch.add('wristR', (3.0 * k * a, 0.0, 0.0))


def idle(sk, mod):
    c = Clip('idle', 360, loop=True, base=mod.base(sk))

    def breath(f, ch):  # shallow: four breaths in the loop
        a = wander(f / 360.0, 4, seed=2.1)  # (four breaths, each a little longer or shorter than the last: motion.py)
        ch.add('chest', (-0.8 * a, 0.0, 0.0))
        ch.add('hips', (0.0, 0.002 * a, 0.0))
        ch.add('clavL', (0.0, 0.0, 0.6 * a))
        ch.add('clavR', (0.0, 0.0, 0.6 * a))
    # the head turned slowly to regard what is before him, held, and back
    c.key(0, head=(0, 0, 0), neck=(0, 0, 0))
    c.key(80, ease='smooth', head=(-2, 12, 2), neck=(0, 5, 0))
    c.key(140, ease='smooth', head=(-2, 11, 2), neck=(0, 5, 0))
    c.key(200, ease='smooth', head=(1, -3, 0), neck=(0, -1, 0))
    c.key(270, ease='smooth', head=(-1, -13, -2), neck=(0, -5, 0))
    c.key(310, ease='smooth', head=(-1, -12, -2), neck=(0, -5, 0))
    c.key(360, ease='smooth', head=(0, 0, 0), neck=(0, 0, 0))
    c.layer(breath)
    c.layer(lambda f, ch: fingers(f, ch))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 360)
    return c


def _walk_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.012 * sin(a - 0.5), -0.062 + 0.012 * cos(2 * (a - 0.3 * tau)), 0.0))  # bent, the knees a little given
    ch.add('hips_rot', (0.0, -5.0 * cos(a), 2.0 * sin(a - 0.5)))
    ch.add('spine', (0.0, 2.5 * cos(a), -1.0 * sin(a - 0.5)))
    ch.add('chest', (0.8 * cos(2 * a), 3.5 * cos(a), -1.0 * sin(a - 0.5)))
    ch.add('head', (0.6 * sin(2 * a), -2.5 * cos(a), 0.8 * sin(a - 0.5)))  # the head carried forward, its regard held ahead
    ch.add('hangL', swung('L', -12.0 * cos(a), 6.0))
    ch.add('hangR', swung('R', 12.0 * cos(a), 6.0))


walk = gaitkit.gait('walk', 66, 1.32, {'L': gaitkit.Foot(0.0, 0.63, lift=0.07, strike=12, push=18, flat=0.14, rise=0.64, yaw=-6),
                                       'R': gaitkit.Foot(0.5, 0.63, lift=0.07, strike=12, push=18, flat=0.14, rise=0.64, yaw=-7)},
                    _walk_carriage)


def _run_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.01 * sin(a - 0.4), -0.105 + 0.026 * cos(2 * (a - 0.27 * tau)), 0.03))
    ch.add('hips_rot', (6.0, -6.0 * cos(a), 2.0 * sin(a - 0.4)))
    ch.add('spine', (4.0, 3.0 * cos(a), -1.0 * sin(a - 0.4)))
    ch.add('chest', (6.0 + 1.5 * cos(2 * a), 5.0 * cos(a), -1.5 * sin(a - 0.4)))  # bent further, hurrying
    ch.add('head', (-8.0, -3.0 * cos(a), 1.0 * sin(a - 1.0)))
    ch.add('hangL', swung('L', 6.0 - 18.0 * cos(a), 14.0) + [0.0, 0.05, 0.0])
    ch.add('hangR', swung('R', 6.0 + 18.0 * cos(a), 14.0) + [0.0, 0.05, 0.0])
    ch['curlL'], ch['curlR'] = (50.0,), (52.0,)


run = gaitkit.gait('run', 44, 2.1, {'L': gaitkit.Foot(0.0, 0.46, lift=0.11, strike=10, push=22, flat=0.12, rise=0.56, yaw=-5),
                                    'R': gaitkit.Foot(0.5, 0.46, lift=0.11, strike=10, push=22, flat=0.12, rise=0.56, yaw=-6)},
                   _run_carriage)


def _turn_carriage(u, ch, swing):
    a = tau * u
    ch.add('hips', (0.008 * sin(a), -0.008 + 0.006 * cos(2 * a), 0.0))
    ch.add('chest', (0.0, 5.0, 0.0))
    ch.add('neck', (0.0, 6.0, 0.0))
    ch.add('head', (0.0, 10.0, 0.0))  # his regard goes first where he turns
    ch.add('hangL', swung('L', -5.0 * cos(a), 8.0))
    ch.add('hangR', swung('R', 5.0 * cos(a), 4.0))


turn = gaitkit.turn('turn', 50, 0.8, {'L': 0.0, 'R': 0.5}, _turn_carriage, lift=0.05)

hurt_front = gaitkit.flinch('hurt_front', 22, 4, hips=(0.0, 0.004, -0.04), spine=(-4, 0, 0), chest=(-9, 0, 2), neck=(-5, 0, 0), head=(-12, 3, -4),
                            hangL=(0.02, 0.07, -0.03), hangR=(-0.02, 0.06, -0.05))
hurt_back = gaitkit.flinch('hurt_back', 24, 5, hips=(0.0, -0.01, 0.045), spine=(5, 0, 0), chest=(9, 0, -2), neck=(4, 0, 0), head=(10, -3, 3),
                           hangL=(0.0, 0.03, 0.06), hangR=(0.0, 0.03, 0.06))
hurt_left = gaitkit.flinch('hurt_left', 22, 4, hips=(-0.025, -0.008, 0.0), hips_rot=(0, -3, 3), chest=(2, -8, 7), neck=(0, -5, 4), head=(3, -10, 8),
                           hangL=(0.05, 0.05, 0.0), hangR=(-0.01, 0.02, 0.0))
hurt_right = gaitkit.flinch('hurt_right', 22, 5, hips=(0.025, -0.01, 0.0), hips_rot=(0, 3, -3), chest=(3, 8, -8), neck=(0, 5, -4), head=(-2, 12, -10),
                            hangL=(0.01, 0.02, 0.0), hangR=(-0.05, 0.06, 0.02))


def speak(sk, mod):
    """His jaw to his words (a loop laid over whatever plays while he speaks): slow, deliberate, the mouth opening wide on the vowels."""
    c = Clip('speak', 60, loop=True, base=mod.base(sk))

    def mouth(f, ch):
        k = f / 60.0
        ch['jaw'] = (4.0 + 7.0 * max(0.0, sin(tau * k * 3.0)) + 3.0 * max(0.0, sin(tau * k * 5.0 + 1.1)), 0.0, 0.0)
        ch.add('head', (-1.5 * sin(tau * k * 2.0), 0.0, 0.0))
    c.layer(mouth)
    return c


def staged(make, k=1):
    """A clip maker for his phase `k`: the same clip made from that phase's carried pose (his module's STAGE: withered), named
    `<clip>@k` (src/data/modelStages.ts)."""
    def made(sk, mod):
        c = late(make, k)(sk, mod)
        c.name = f'{c.name}@{k}'
        return c
    made.__name__ = getattr(make, '__name__', 'clip') + f'@{k}'
    return made


def late(make, k=1):
    """A clip maker for a clip only his phase `k` plays (his module's STAGES): made from that phase's carried pose, under its own name."""
    def made(sk, mod):
        was = mod.STAGE[0]
        mod.STAGE[0] = k
        try:
            return make(sk, mod)
        finally:
            mod.STAGE[0] = was
    made.__name__ = getattr(make, '__name__', 'clip')
    return made


def fingered(make):
    """A clip maker whose clip has his fingers never still: a slow ripple run through each hand from the little finger to the first,
    the two hands out of step, the thumbs with them, in whole turns of the clip and nought on its first and last frames (so one clip
    meets the next as it did)."""
    def made(sk, mod):
        c = make(sk, mod)
        n = c.frames
        turns = max(1, round(n / 48))

        def ripple(f, ch):
            a = tau * turns * f / n
            for s_, off in (('L', 0.0), ('R', 2.1)):
                ch.add('fingers' + s_, [4.5 * (sin(a + off - 0.75 * (3 - i)) - sin(off - 0.75 * (3 - i))) for i in range(4)])
                ch.add('thumb' + s_, (3.0 * (sin(a + off + 1.0) - sin(off + 1.0)),))
        return c.layer(ripple)
    made.__name__ = getattr(make, '__name__', 'clip')
    return made


def _shudder(f0, f1, f2, size=4.0):
    """A layer: his body shuddering as it changes, from `f0` to its height at `f1` (the break), dying away by `f2`: the spine, the
    chest, the neck and the head jerked on uneven beats of six to nine a second, the hands shaking with them."""
    from math import exp, pi

    def layer(f, ch):
        if not f0 < f < f2:
            return
        if f < f1:
            env = sin(0.5 * pi * (f - f0) / (f1 - f0)) ** 2
        else:
            u = (f - f1) / (f2 - f1)
            env = exp(-2.5 * u) * (1.0 - u)
        for k, (bone, scale) in enumerate((('spine', 0.6), ('chest', 1.0), ('neck', 0.5), ('head', 0.8))):
            a = size * env * scale
            ch.add(bone, (a * sin(0.71 * f + 1.3 * k), 0.6 * a * sin(0.97 * f + 0.7 * k), 0.5 * a * sin(0.83 * f + 2.1 * k)))
        ch.add('hips', (0.0, 0.006 * env * sin(0.89 * f), 0.0))
        ch.add('hangL', (0.006 * env * sin(1.13 * f), 0.006 * env * sin(0.93 * f + 1.0), 0.0))
        ch.add('hangR', (0.006 * env * sin(1.07 * f + 2.0), 0.006 * env * sin(0.99 * f), 0.0))
    return layer


def _hiss(f0, f1, size=5.0):
    """A layer: the jaw shaking on the long hiss, from `f0`, dying away by `f1`."""
    def layer(f, ch):
        if f0 < f < f1:
            u = (f - f0) / (f1 - f0)
            ch.add('jaw', (size * (1.0 - u) * sin(1.9 * f), 0.0, 0.0))
            ch.add('head', (0.0, 1.5 * (1.0 - u) * sin(0.6 * f), 0.0))
    return layer


WITHER = (22, 60, 74)  # the flesh going from him: from, past its end (the skin drawn tighter than it stays), and settled
BREAK = 72  # his bent spine wrenched straight, the hiss
BRISTLE = (64, 72, 98, 126)  # the hair and the beard standing out: from, risen, held to, and half fallen


def phase(sk, mod):
    """His phase's change, laid over whatever plays ("The Alchemist"; rework 2: the author's "smooth but visceral"). Struck to the
    half, the elixir that has kept him six hundred years fails in him. He doubles over, the hands clawed to his belly, and retches
    blood, twice; he brings his hands up before his face and stares at them as the flesh goes from them, from his cheeks and from his
    frame within the tunic (`withered`), shuddering more and more; then "suddenly the fiendish glare returned, and with a shocking sound
    like the hissing of a serpent, the stranger raised a glass phial with the evident intent of ending my life": the right hand goes
    into the tunic at the breast for a phial, his bent spine cracks straight as he wrenches himself up, the hair and the beard standing
    out (`bristle`), the jaw wide on the hiss and blood on it, the phial high before him and the left hand flung out clawed; held;
    then he sinks into his stoop again, withered. Each change is on its own eased beat; its sounds and blood are marked where the
    motion makes them (`snd_*`, `gore_*`: data/creatureFoley.ts)."""
    b0, b1 = mod.base(sk, stage=0), mod.base(sk, stage=1)
    n = 138
    c = Clip('phase', n, base=b0)
    hl, hr = np.array(b0['hangL']), np.array(b0['hangR'])
    rest = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), hangL=hl, hangR=hr,
                fingersL=np.zeros(4), fingersR=np.zeros(4), spreadL=(0,), spreadR=(0,),
                curlL=b0['curlL'], curlR=b0['curlR'], thumbL=b0['thumbL'], thumbR=b0['thumbR'], wristL=b0['wristL'], wristR=b0['wristR'])
    c.key(0, **rest)
    doubled = dict(rest, hips=(0.0, -0.06, -0.03), hips_rot=(5, 0, 0), spine=(9, 0, 0), chest=(12, 0, 0), neck=(6, 0, 0), head=(16, 0, 0), jaw=(4, 0, 0),
                   hangL=hl + [-0.1, 0.14, 0.12], hangR=hr + [0.1, 0.12, 0.12], curlL=(70,), curlR=(70,), thumbL=(36,), thumbR=(36,))
    c.key(9, ease='out', **doubled)  # doubled over it, the hands clawed to his belly
    c.key(13, ease='smooth', **dict(doubled, chest=(16, 0, 0), neck=(2, 0, 0), head=(6, 0, 0), jaw=(22, 0, 0)))  # the first heave: blood
    c.key(19, ease='smooth', **dict(doubled, chest=(11, 0, 0), head=(14, 0, 0), jaw=(8, 0, 0)))
    c.key(25, ease='smooth', **dict(doubled, hips=(0.0, -0.085, -0.03), chest=(18, 0, 0), neck=(0, 0, 0), head=(4, 0, 0), jaw=(26, 0, 0)))  # the second, deeper
    stare = dict(rest, hips=(0.0, -0.07, -0.02), hips_rot=(3, 0, 0), spine=(5, 0, 0), chest=(6, 0, 0), neck=(4, 0, 0), head=(8, 0, 0), jaw=(8, 0, 0),
                 hangL=np.array([-0.055, -0.16, 0.3]), hangR=np.array([0.055, -0.16, 0.3]), curlL=(14,), curlR=(14,), thumbL=(4,), thumbR=(4,),
                 wristL=(-24.0, 0.0, 0.0), wristR=(-24.0, 0.0, 0.0))
    c.key(37, ease='smooth', **dict(stare, spreadL=(12,), spreadR=(12,)))  # the hands brought up before his face, the fingers spread: he stares at them
    c.key(47, ease='smooth', fingersL=(-6, 4, 14, 26), fingersR=(-4, 6, 18, 28))  # and they crook one after another from the little finger in
    c.key(57, ease='smooth', **dict(stare, hips=(0.0, -0.08, -0.02), chest=(8, 0, 0), head=(10, 0, 0), jaw=(12, 0, 0), curlL=(52,), curlR=(56,),
                                    thumbL=(22,), thumbR=(22,), fingersL=(10, 0, -4, 6), fingersR=(12, -2, -4, 4), spreadL=(4,), spreadR=(4,)))  # as they wither, the fingers crooking
    glare = dict(rest, chest=(2, 0, 0), neck=(10, 0, 0), head=(-12, 0, 0), jaw=(4, 0, 0))  # the glare returned: the head thrust forward, lifted to look out from under the brow
    c.key(63, ease='smooth', **dict(glare, hangR=np.array([0.0, -0.3, 0.17]), wristR=(-20.0, 0.0, -30.0), curlR=(40,),
                                    hangL=hl + [0.02, 0.08, 0.08], curlL=(60,)))  # the right hand into the tunic at the breast
    c.key(67, ease='smooth', **dict(glare, hips=(0.0, -0.03, 0.0), hangR=np.array([-0.06, -0.3, 0.24]), curlR=(70,), thumbR=(44,),
                                    hangL=hl + [0.04, 0.08, 0.06], curlL=(60,)))  # out, closed on a phial; gathered to rise
    raised = dict(glare, hips=(0.0, 0.012, -0.02), hips_rot=(-3, 0, 0), spine=(-5, 0, 0), chest=(-12, -4, 0), neck=(4, 0, 0), head=(-18, 4, 0), jaw=(26, 0, 0),
                  hangR=np.array([-0.06, 0.36, 0.14]), curlR=(70,), thumbR=(44,), wristR=(-30.0, 0.0, 0.0),
                  hangL=hl + [0.16, 0.14, -0.04], curlL=(22,), thumbL=(8,), wristL=(-20.0, 0.0, 10.0), spreadL=(16,), fingersL=(-12, -4, 6, 14))  # (the left a claw, fanned)
    c.key(BREAK, ease='out', **raised)  # wrenched up out of his stoop, the spine cracking straight: the phial high, the hiss
    c.key(100, ease='smooth', **dict(raised, hips=(0.0, 0.006, -0.02), chest=(-10, 3, 0), head=(-15, -4, 0), jaw=(16, 0, 0)))  # held, his regard on his slayer
    c.key(120, ease='smooth', **dict(glare, hangR=hr + [0.0, 0.08, 0.06], curlR=(60,), thumbR=(40,), hangL=hl + [0.03, 0.04, 0.0]))  # sinking into his stoop again
    c.key(n, ease='smooth', **rest)
    # the changes themselves, each on its own beat (a hold before a beat keyed 'linear')
    c.key(WITHER[0], ease='linear', morph_withered=(0.0,))
    c.key(WITHER[1], ease='smooth', morph_withered=(1.08,))  # drawn tighter than it stays
    c.key(WITHER[2], ease='smooth', morph_withered=(1.0,))
    c.key(n, ease='linear', morph_withered=b1['morph_withered'])
    c.key(BRISTLE[0], ease='linear', morph_bristle=(0.0,))
    c.key(BRISTLE[1], ease='out', morph_bristle=(1.0,))
    c.key(BRISTLE[2], ease='linear', morph_bristle=(1.0,))
    c.key(BRISTLE[3], ease='smooth', morph_bristle=b1['morph_bristle'])
    c.key(n, ease='linear', morph_bristle=b1['morph_bristle'])
    c.layer(_shudder(26, BREAK, 104, size=4.0))
    c.layer(_hiss(BREAK, 104))
    c.mark(cry=BREAK - 1, swap=BREAK, snd_retch=[8, 21], snd_wither=[WITHER[0] + 4, 44], snd_phial=62, snd_crack=[BREAK - 5, BREAK - 2], snd_hiss=BREAK,
           gore_jaw=[13, 25, BREAK + 1])
    return c


def clips(sk, mod):
    """His clips: what both his phases play, made for each (`<clip>@1`: withered); what only his second plays, made for it (his
    module's STAGES); the change between them, and his words."""
    import charles_le_sorcier_blows as blows
    import charles_le_sorcier_fall as fall
    import charles_le_sorcier_throw as throw
    from biped_blow import reachable

    def stagger(sk, mod):
        return fall.stagger(sk, mod).layer(reachable(mod, sk))
    both = [fingered(m) for m in (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, stagger, blows.charles_splash, blows.charles_poison,
                                  throw.charles_vial)]
    second = [fall.death, fingered(fall.charles_curse), fingered(throw.charles_vials)]
    out = [make(sk, mod) for make in both] + [staged(make)(sk, mod) for make in both] + [late(make)(sk, mod) for make in second]
    import charles_le_sorcier_arrive
    return out + [phase(sk, mod), speak(sk, mod), fingered(charles_le_sorcier_arrive.arrive)(sk, mod)]
