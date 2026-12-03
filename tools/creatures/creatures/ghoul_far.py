"""
What the ghoul does from afar (docs/CREATURE_MODELS.md §10: "at least two ranged ones"), both from its tales. The bone: a thing
of the graveyards ("Pickman's Model": they feed there), it claws one out of the ground and hurls it overhand, the hand at the
point the simulation looses its bolt from, on that frame (check.py). The glibber: the ghouls "meep" and "glibber" ("The
Dream-Quest of Unknown Kadath"); it rears to its height and gives voice, and the hearing takes the mind.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip

from ghoul_blows import polar, rest_keys
from ghoul_clips import GAME, base


def ghoul_bone(sk, mod):
    m = GAME['moves']['ghoul_bone']
    f, loose = m['frames'], m['volley']['frame']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    out = np.array([0.0, GAME.get('aim') or GAME['height'] * 0.6, GAME['radius'] + 0.3])  # where the bolt leaves (systems/projectiles.ts launch)
    k = loose / 48.0  # the clip was keyed for a throw at frame 48: its beats keep their shares if the move's frame moves
    c = Clip('ghoul_bone', f, base=b)
    c.key(0, **rest_keys(b))
    # it looks to the ground at its right and claws at it, twice: something comes up in its fist (the neck carried up and turned, the head bent
    # down from it: a head dropped from the shoulders drives its jaw into its chest, selfhit.py)
    c.key(8 * k, ease='out', hips=(-0.02, -0.06, 0.02), chest=(8, -10, 0), neck=(-13, -8, 0), head=(8, -8, -4), jaw=(0, 0, 0), handR=np.array([-0.72, 0.24, 0.6]), handR_rot=(20, 0, 0), curlR=(30,))
    c.key(14 * k, ease='smooth', handR=np.array([-0.7, 0.22, 0.3]), handR_rot=(35, 0, 0), curlR=(55,), head=(10, -10, -4))
    c.key(19 * k, ease='smooth', handR=np.array([-0.74, 0.26, 0.62]), handR_rot=(15, 0, 0), curlR=(20,))
    c.key(25 * k, ease='smooth', hips=(-0.02, -0.06, 0.02), chest=(8, -10, 0), neck=(-13, -8, 0), head=(6, -6, -2), jaw=(0, 0, 0), handR=np.array([-0.7, 0.22, 0.34]), handR_rot=(30, 0, 0), curlR=(70,),
          handL=hl, handL_rot=(0, 0, 0), spreadL=(0,), hips_rot=(0, 0, 0), spine=(0, 0, 0))
    # it rears onto its haunches, the arm drawn back high behind its head, the other out before it; its eyes on its mark
    c.key(36 * k, ease='smooth', hips=(0.0, -0.02, -0.12), hips_rot=(-16, -8, 0), spine=(-8, -6, 0), chest=(-10, -14, -4), neck=(-4, 10, 0), head=(-10, 14, 2), jaw=(18, 0, 0),
          handR=polar(118, 0.7, 1.6), handR_rot=(-70, -60, 0), curlR=(70,), elbowR=(-0.8, -0.2, -0.5), handL=np.array([0.4, 0.85, 0.75]), handL_rot=(-30, 0, 0), spreadL=(12,),
          earL=(20, 0, 0), earR=(20, 0, 0))
    c.key(43 * k, ease='in', hips=(0.0, -0.03, -0.04), hips_rot=(-8, -2, 0), spine=(-4, -2, 0), chest=(-4, -4, 0), handR=np.array([-0.55, 2.02, 0.22]), handR_rot=(-80, -20, 0), curlR=(70,), elbowR=(-0.8, -0.2, -0.5))  # over the top, the arm long: the hand never passes close by its own shoulder
    # the throw: overhand, the fist opening where the game looses the bolt before its muzzle; still reared as it lets go (the trunk
    # follows the arm down after), the head turned to its left off the line of its own arm
    c.key(loose - 2, ease='linear', hips=(0, -0.03, -0.08), hips_rot=(-12, 0, 0), spine=(-6, 0, 0), chest=(-6, 0, 0), neck=(-8, 9, 0), head=(-7, 18, 1), jaw=(24, 0, 0),
          handR=np.array([-0.32, 1.78, 0.5]), handR_rot=(-70, -8, 0), curlR=(50,), elbowR=(-0.8, -0.3, -0.45))
    c.key(loose, ease='linear', hips=(0, -0.03, -0.04), hips_rot=(-8, 2, 0), spine=(-3, 2, 0), chest=(-2, 4, 1), neck=(-9, 11, 0), head=(-5, 25, 0), jaw=(26, 0, 0),
          handR=out + [0.01, 0.08, -0.26], handR_rot=(-55, 0, 0), curlR=(0,), spreadR=(14,), elbowR=(-0.8, -0.4, -0.4), handL=np.array([0.5, 0.6, 0.6]), handL_rot=(-10, 0, 0))
    c.key(loose + 7, ease='out', hips=(0.02, -0.08, 0.1), hips_rot=(4, 8, 0), spine=(5, 8, 0), chest=(12, 18, 3), neck=(-2, -8, 0), head=(-2, -10, 0), jaw=(10, 0, 0),
          handR=np.array([-0.05, 0.55, 0.85]), handR_rot=(30, 20, 0), curlR=(10,), spreadR=(6,), elbowR=(-0.7, -0.5, -0.3), handL=hl + [0, 0, 0.05], handL_rot=(0, 0, 0), spreadL=(0,), earL=(8, 0, 0), earR=(8, 0, 0))
    left = f - loose - 7
    c.key(loose + 7 + left * 0.34, ease='smooth', hips=(0, -0.05, 0.05), hips_rot=(2, 3, 0), spine=(2, 3, 0), chest=(6, 6, 0), neck=(0, -2, 0), head=(-2, 0, 0), jaw=(6, 0, 0),
          handR=np.array([-0.5, 0.5, 0.6]), handR_rot=(20, 0, 0), curlR=(6,), spreadR=(0,), elbowR=(-0.6, 0.1, -0.8), handL=hl + [0, 0, 0.03])
    c.key(loose + 7 + left * 0.66, ease='smooth', hips=(0, -0.02, 0.02), hips_rot=(0, 1, 0), spine=(1, 1, 0), chest=(2, 2, 0), head=(-1, 0, 0), jaw=(3, 0, 0), handR=hr + [0, 0.06, 0.08], handR_rot=(12, 0, 0),
          handL=hl)
    c.key(f, ease='smooth', **rest_keys(b))
    c.mark(loose=loose, cry=int(30 * k))
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, f)
    c.plant('palmL', 0, int(26 * k))
    return c


def ghoul_glibber(sk, mod):
    m = GAME['moves']['ghoul_glibber']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = base(sk, mod)
    hl, hr = b['handL'], b['handR']
    c = Clip('ghoul_glibber', f, base=b)
    c.key(0, **rest_keys(b))
    # it comes up off its hands to all its height, the head thrown back as it fills its chest
    c.key(s0 * 0.3, ease='out', hips=(0, 0.02, -0.1), hips_rot=(-14, 0, 0), spine=(-8, 0, 0), chest=(-10, 0, 0), neck=(-2, 0, 0), head=(4, 0, 0), jaw=(6, 0, 0),
          handL=hl + [-0.15, 0.5, 0.1], handR=hr + [0.15, 0.5, 0.1], handL_rot=(40, 0, 0), handR_rot=(40, 0, 0), curlL=(30,), curlR=(30,))
    c.key(s0 * 0.66, ease='smooth', hips=(0, 0.05, -0.16), hips_rot=(-22, 0, 0), spine=(-10, 0, 0), chest=(-14, 0, 0), neck=(-12, 0, 0), head=(-22, 0, 0), jaw=(10, 0, 0),
          handL=np.array([0.5, 1.05, 0.25]), handR=np.array([-0.5, 1.05, 0.25]), handL_rot=(30, 0, 0), handR_rot=(30, 0, 0), curlL=(40,), curlR=(40,), earL=(-8, 0, -12), earR=(-8, 0, 12))  # (the ears laid back and out along the skull, clear of the hump)
    # the cry: the head thrust forward, the jaws working, the claws opened at the air
    c.key(s0 - 2, ease='in', hips=(0, 0.05, -0.15), hips_rot=(-20, 0, 0), spine=(-9, 0, 0), chest=(-8, 0, 0), neck=(2, 0, 0), head=(-2, 0, 0), jaw=(30, 0, 0),
          handL=np.array([0.55, 1.1, 0.4]), handR=np.array([-0.55, 1.1, 0.4]), handL_rot=(-10, 0, 0), handR_rot=(-10, 0, 0), curlL=(10,), curlR=(10,), spreadL=(16,), spreadR=(16,),
          earL=(24, 0, 0), earR=(24, 0, 0))
    c.key((s0 + s1) / 2, ease='smooth', hips=(0, 0.04, -0.14), hips_rot=(-18, 0, 0), spine=(-8, 0, 0), chest=(-6, 0, 0), neck=(2, 0, 0), head=(-6, 0, 0), jaw=(26, 0, 0),
          handL=np.array([0.58, 1.12, 0.42]), handR=np.array([-0.58, 1.12, 0.42]))
    c.key(s1 + 2, ease='smooth', hips=(0, 0.03, -0.13), hips_rot=(-17, 0, 0), spine=(-8, 0, 0), chest=(-8, 0, 0), neck=(0, 0, 0), head=(4, 0, 0), jaw=(8, 0, 0),
          handL=np.array([0.55, 0.9, 0.35]), handR=np.array([-0.55, 0.9, 0.35]), handL_rot=(10, 0, 0), handR_rot=(10, 0, 0), curlL=(20,), curlR=(20,), spreadL=(4,), spreadR=(4,),
          earL=(6, 0, 0), earR=(6, 0, 0))
    down = f - s1 - 2
    c.key(s1 + 2 + down * 0.55, ease='smooth', hips=(0, -0.03, -0.04), hips_rot=(-5, 0, 0), spine=(-2, 0, 0), chest=(-2, 0, 0), head=(2, 0, 0), jaw=(4, 0, 0),
          handL=hl + [0, 0.08, 0], handR=hr + [0, 0.08, 0], handL_rot=(10, 0, 0), handR_rot=(10, 0, 0), curlL=(6,), curlR=(6,), spreadL=(0,), spreadR=(0,))
    c.key(f, ease='smooth', **rest_keys(b))

    def voice(fr, ch):  # while it glibbers: the jaw flaps, the head weaves, the chest shudders, the claws paw
        if s0 - 2 < fr < s1 + 2:
            on = sin(pi * (fr - s0 + 2) / (s1 - s0 + 4)) ** 0.5
            ch.add('jaw', (9 * on * sin(tau * fr * 8 / 60), 0, 0))
            ch.add('head', (0, 9 * on * sin(tau * fr * 1.7 / 60), 5 * on * sin(tau * fr * 1.7 / 60 + 1.2)))
            ch.add('chest', (2 * on * sin(tau * fr * 8 / 60), 0, 0))
            ch.add('handL', (0, 0.05 * on * sin(tau * fr * 3 / 60), 0.03 * on * sin(tau * fr * 3 / 60 + 1.5)))
            ch.add('handR', (0, -0.05 * on * sin(tau * fr * 3 / 60), 0.03 * on * sin(tau * fr * 3 / 60 + 4.6)))
    c.layer(voice)
    c.mark(cry=s0 - 2)
    for a in ('hoofL', 'hoofR'):
        c.plant(a, 0, f)
    return c
