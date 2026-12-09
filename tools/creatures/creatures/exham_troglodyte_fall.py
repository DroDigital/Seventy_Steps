"""
The Exham troglodyte's stagger and its fall (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, it is knocked back
off its hands onto its haunches, its hands pawing up before its face and its head snapped back, the jaw hanging; it drops forward onto
its hands again, shakes its head and is on all fours. Its death: struck, it rears up onto its knees, its arms clawing at the air and
its head thrown back; it sways, and topples onto its side; and there it is taken by the frenzy its kind's bones were all found in
("invariably in postures of daemoniac frenzy", "The Rats in the Walls"): the back arched, the limbs clawing and drawn up, the jaw wide;
it twitches, and lies so. Lying, it rests on the ground and not in it (biped.lowest).
"""

from __future__ import annotations

import numpy as np

from biped_blow import reachable, rested
from keykit import Clip

from exham_troglodyte_clips import GAME
from exham_troglodyte_gait import carried

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


def _limbs(b):
    return {k: np.asarray(b[k], float) for k in ('handL', 'handR', 'footL', 'footR')}


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    L = _limbs(b)
    c = Clip('stagger', f, base=b)
    rest = dict(ZERO, handL=L['handL'], handR=L['handR'], curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    back = dict(hips=(0.0, -0.1, -0.12), hips_rot=(-26, -4, 3), spine=(-6, 0, 0), chest=(-8, -4, 2), neck=(14, 0, 0), head=(-10, -8, 6), jaw=(30, 0, 0))
    c.key(6, ease='out', **back, handL=L['handL'] + [0.02, 0.34, 0.02], handR=L['handR'] + [0.04, 0.28, 0.06], curlL=(60,), curlR=(50,),
          wristL=(-30, 0, 0), wristR=(-20, 0, 0))  # (knocked back on its haunches, its hands up before its face)
    c.key(12, ease='smooth', **dict(back, hips=(0.0, -0.11, -0.1), hips_rot=(-22, -6, 4), head=(-4, -12, 8)), handL=L['handL'] + [0.0, 0.26, 0.05],
          handR=L['handR'] + [0.02, 0.22, 0.08], curlL=(56,), curlR=(46,), wristL=(-24, 0, 0), wristR=(-16, 0, 0))
    c.key(19, ease='in', hips=(0.0, -0.03, 0.02), hips_rot=(2, 2, 0), spine=(2, 0, 0), chest=(4, 2, 0), neck=(-2, 4, 0), head=(6, 8, -2), jaw=(14, 0, 0),
          **{k: v for k, v in rest.items() if k.startswith(('hand', 'curl', 'wrist'))})  # down on its hands again
    c.key(25, ease='smooth', hips=(0.0, -0.01, 0.0), neck=(0, -6, 0), head=(2, -14, 4), jaw=(8, 0, 0))  # it shakes its head
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return carried(c, mod, sk, (0, 1), 0.0, {'handL': (0, 20), 'handR': (0, 20)}, lift=0.0)  # (down again, its hands stay where they are set)


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk)
    L = _limbs(b)
    c = Clip('death', f, base=b)
    rest = dict(ZERO, **L, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'], elbowL=b['elbowL'], elbowR=b['elbowR'],
                kneeL=b['kneeL'], kneeR=b['kneeR'], footL_rot=b['footL_rot'], footR_rot=b['footR_rot'])
    c.key(0, **rest)
    # struck: it rears up onto its knees, its arms clawing at the air, its head thrown back
    reared = dict(rest, hips=(0.0, -0.12, -0.12), hips_rot=(-56, 2, -2), spine=(-10, 0, 0), chest=(-8, 4, 0), neck=(20, 0, 0), head=(4, 6, -4), jaw=(36, 0, 0),
                  handL=np.array([0.3, 1.18, 0.3]), handR=np.array([-0.2, 1.08, 0.42]), curlL=(40,), curlR=(70,), wristL=(-20, 0, 0), wristR=(10, 0, 0),
                  elbowL=(0.8, -0.2, -0.4), elbowR=(-0.8, 0.2, -0.4), kneeL=(0.6, 0.0, 1.0), kneeR=(-0.6, 0.0, 1.0), footL_rot=(30, 6, 0), footR_rot=(30, -4, 0))
    c.key(4, ease='smooth', handL=np.array([0.56, 0.55, 0.52]), handR=np.array([-0.56, 0.55, 0.52]))  # (out round its belly as they rise)
    c.key(9, ease='out', **mod.upright(reared))
    c.key(18, ease='smooth', **mod.upright(dict(reared, hips_rot=(-50, -4, 6), chest=(-6, -6, 4), head=(10, -10, 8), jaw=(30, 0, 0),
                                   handL=np.array([0.42, 0.96, 0.24]), handR=np.array([-0.32, 0.9, 0.36]), curlL=(64,), curlR=(80,))))  # it sways
    # it topples onto its right side
    side = dict(rest, hips=(-0.25, -0.5, -0.06), hips_rot=(0, 6, 84), spine=(-8, 0, -4), chest=(-10, 4, -6), neck=(-14, 0, 16), head=(-26, 8, 18), jaw=(40, 0, 0),
                handL=np.array([0.1, 0.64, 0.46]), handR=np.array([-0.85, 0.08, 0.7]), footL=np.array([-0.12, 0.52, -0.72]), footR=np.array([-0.42, 0.06, -0.78]),
                curlL=(80,), curlR=(70,), wristL=(-50, 0, 0), wristR=(-30, 0, 0), elbowL=(0.1, 0.6, -0.8), elbowR=(-0.1, -0.5, -0.8),
                kneeL=(0.1, 1.0, 0.6), kneeR=(-0.1, -1.0, 0.6), footL_rot=(-30, 0, 70), footR_rot=(-20, 0, 80))  # (the poles and the feet rolled with it)
    side = rested(mod, sk, b, side)
    c.key(27, ease='in', **dict(reared, hips=(-0.14, -0.3, -0.06), hips_rot=(-30, 2, 40), chest=(-10, 0, -6), head=(-6, 0, 10), handL=np.array([0.36, 0.7, 0.36]),
                                handR=np.array([-0.85, 0.4, 0.55])))  # (the right arm flung out from under its heavy chest)
    c.key(40, ease='in', **side)
    # the frenzy: the back arching, the limbs clawing and drawn up, the jaw wide; it twitches, and lies so
    arch = dict(side, spine=(-14, 0, -6), chest=(-16, 6, -8), neck=(-20, 0, 18), head=(-34, 10, 20), handL=np.array([0.16, 0.74, 0.56]),
                footL=np.array([-0.08, 0.62, -0.86]), curlL=(96,), curlR=(96,))
    arch = rested(mod, sk, b, arch)
    c.key(48, ease='out', **arch)
    c.key(53, ease='smooth', **dict(arch, head=np.asarray(arch['head']) + [6, -4, 0], handL=np.asarray(arch['handL']) + [0.04, -0.06, -0.04], jaw=(28, 0, 0)))
    c.key(58, ease='smooth', **dict(arch, footL=np.asarray(arch['footL']) + [0.0, 0.05, 0.06], curlL=(70,)))  # it twitches
    c.key(67, ease='smooth', **arch)
    c.key(f, ease='hold', **arch)
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death)
