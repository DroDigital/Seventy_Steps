"""
The cultist's stagger and its fall (docs/CREATURE_MODELS.md §8), on the game's frames for them. Reeling, it is knocked up out of its
crouch and back on its heels, the knife arm flung out wide to its right and the left hand clutched to its chest, its head snapped
back; it hunches, shakes its head, and is in its crouch again. Its death: struck, it rears up rigid, the knife arm flung up and out;
its knees buckle and it drops back onto its haunches; it topples onto its back with its arms thrown wide, the knees still up; its
head rolls to its right and one knee falls out to its side. Lying, it rests on the ground and not in it (biped.lowest), and it lies
out of its crouch (its carriage taken back out): a body on its back lies flat.
"""

from __future__ import annotations

import numpy as np

import biped
from biped_blow import reachable
from keykit import Channels, Clip

from cthulhu_cultist_clips import GAME

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


def uncarried(mod, keys, share=1.0, hips=True):
    """A pose with its carriage (CARRY) taken back out by `share`: a body lying on its back lies flat, not hunched."""
    out = dict(keys)
    for name, v in mod.CARRY.items():
        if name == 'hips' and not hips:
            continue
        out[name] = np.asarray(out.get(name, (0.0, 0.0, 0.0)), float) - np.asarray(v, float) * share
    return out


def rested(mod, sk, base, keys, lift=0.004):
    """A lying pose's hips raised or lowered so that its lowest point rests on the ground."""
    ch = Channels({k: np.asarray(v, float) for k, v in {**base, **keys}.items()})
    low = biped.lowest(mod, sk, ch)
    out = dict(keys)
    out['hips'] = np.asarray(keys['hips'], float) + [0.0, lift - low, 0.0]
    return out


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = b['hangL'], b['hangR']
    c = Clip('stagger', f, base=b)
    rest = dict(ZERO, hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(5, ease='out', hips=(0.0, 0.03, -0.08), hips_rot=(-9, -4, -2), spine=(-6, 0, 0), chest=(-12, -6, 4), neck=(-8, 0, 0), head=(-24, -6, 8), jaw=(26, 0, 0),
          hangL=hl + [-0.16, 0.42, 0.24], hangR=hr + [-0.3, 0.32, -0.06], curlL=(70,), curlR=b['curlR'], wristL=(-40, 0, 0), wristR=(-10, 0, 0))  # (the left to its chest)
    c.key(11, ease='smooth', hips=(0.0, 0.01, -0.1), hips_rot=(-7, -5, -3), spine=(-5, 0, 0), chest=(-10, -8, 5), neck=(-6, -4, 0), head=(-16, -10, 10), jaw=(22, 0, 0),
          hangL=hl + [-0.14, 0.4, 0.22], hangR=hr + [-0.32, 0.28, -0.1], curlL=(64,), curlR=b['curlR'], wristL=(-36, 0, 0), wristR=(-6, 0, 0))
    c.key(19, ease='smooth', hips=(0.0, -0.05, 0.0), hips_rot=(6, 2, 0), spine=(6, 0, 0), chest=(10, 4, -2), neck=(4, 8, 0), head=(8, 16, -4), jaw=(12, 0, 0),
          hangL=hl + [-0.06, 0.16, 0.12], hangR=hr + [-0.06, 0.06, 0.08], curlL=(44,), curlR=b['curlR'], wristL=(-14, 0, 0), wristR=(4, 0, 0))
    c.key(25, ease='smooth', hips=(0.0, -0.02, 0.0), hips_rot=(2, -1, 0), spine=(2, 0, 0), chest=(3, -2, 0), neck=(1, -6, 0), head=(2, -12, 2), jaw=(8, 0, 0),
          hangL=hl + [0.0, 0.03, 0.03], hangR=hr + [0.0, 0.02, 0.02], curlL=b['curlL'], curlR=b['curlR'], wristL=(0, 0, 0), wristR=b['wristR'])  # it shakes its head
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)  # (it falls with its arms where they go, not where they would hang)
    hl, hr = np.asarray(b['handL']), np.asarray(b['handR'])
    fl, fr = np.asarray(b['footL']), np.asarray(b['footR'])
    c = Clip('death', f, base=b)
    rest = dict(ZERO, clavL=(0, 0, 0), clavR=(0, 0, 0), handL=hl, handR=hr, footL=fl, footR=fr, footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], curlL=b['curlL'],
                curlR=b['curlR'], thumbL=b['thumbL'], thumbR=b['thumbR'], wristL=b['wristL'], wristR=b['wristR'], elbowL=b['elbowL'], elbowR=b['elbowR'],
                kneeL=b['kneeL'], kneeR=b['kneeR'], toeL=(0,), toeR=(0,))
    c.key(0, **rest)
    # struck: it rears up rigid, the knife arm flung up and out, the left hand clawing at the wound
    rigid = uncarried(mod, dict(rest, hips=(0.0, 0.03, -0.04), chest=(-8, 6, 4), neck=(-4, 0, 0), head=(-20, 10, 6), jaw=(32, 0, 0),
                                handL=np.array([0.1, 1.18, 0.26]), handR=np.array([-0.58, 1.3, 0.08]), curlL=(66,), elbowR=(-0.4, -0.8, -0.4), wristR=(-30, 0, 0)), 0.6)
    c.key(7, ease='out', **rigid)
    # its knees buckle: it drops back onto its haunches, the arms falling
    haunch = dict(rest, hips=(0.0, -0.62, -0.34), hips_rot=(-4, 4, 2), spine=(6, 2, 0), chest=(10, 4, 2), neck=(4, 0, 0), head=(8, 8, 6), jaw=(22, 0, 0),
                  handL=np.array([0.48, 0.2, -0.24]), handR=np.array([-0.52, 0.22, -0.2]), curlL=(30,), elbowL=(0.6, -0.4, -0.6), elbowR=(-0.6, -0.4, -0.6),
                  kneeL=(0.4, 0.6, 1.0), kneeR=(-0.4, 0.6, 1.0), footL_rot=(-6, b['footL_rot'][1], 0), footR_rot=(-6, b['footR_rot'][1], 0))
    haunch = rested(mod, sk, b, haunch)
    c.key(16, ease='in', **dict(rest, hips=(0.0, -0.3, -0.16), hips_rot=(2, 2, 1), spine=(4, 0, 0), chest=(6, 4, 2), neck=(2, 0, 0), head=(2, 8, 4), jaw=(26, 0, 0),
                                handL=np.array([0.5, 0.56, 0.02]), handR=np.array([-0.6, 0.6, 0.0]), curlL=(44,), kneeL=(0.4, 0.3, 1.0), kneeR=(-0.4, 0.3, 1.0)))
    c.key(26, ease='out', **haunch)
    # it topples onto its back, the arms thrown wide on the ground, the knees still up
    lying = dict(rest, hips=(0.0, -0.8, -0.62), hips_rot=(-82, 2, 2), spine=(-2, 0, 0), chest=(-4, 0, 0), neck=(4, 0, 0), head=(6, -12, -4), jaw=(26, 0, 0),
                 handL=np.array([0.6, 0.06, -0.76]), handR=np.array([-0.64, 0.06, -0.54]), curlL=(24,), curlR=b['curlR'], wristL=(0, 0, 0), wristR=(10, 0, 0),
                 elbowL=(0.2, -1.0, 0.2), elbowR=(-0.2, -1.0, 0.2), footL=fl + [0.03, 0.0, -0.08], footR=fr + [-0.02, 0.0, -0.04],
                 footL_rot=(-4, b['footL_rot'][1], 0), footR_rot=(-4, b['footR_rot'][1], 0), kneeL=(0.2, 1.0, 0.3), kneeR=(-0.2, 1.0, 0.3))
    lying = rested(mod, sk, b, uncarried(mod, lying, hips=False))
    c.key(34, ease='in', **uncarried(mod, dict(haunch, hips=np.asarray(haunch['hips']) + [0.0, -0.06, -0.14], hips_rot=(-36, 3, 2), chest=(0, 2, 0), head=(-10, 2, 2),
                                               handL=np.array([0.52, 0.3, -0.42]), handR=np.array([-0.58, 0.32, -0.34]), jaw=(30, 0, 0)), 0.5, hips=False))
    c.key(42, ease='in', **lying)
    c.key(47, ease='out', **dict(lying, hips=np.asarray(lying['hips']) + [0.0, 0.01, 0.0], head=np.asarray(lying['head']) + [-6, 4, 0]))  # it settles
    c.key(54, ease='smooth', **lying)
    last = dict(lying, head=np.asarray(lying['head']) + [0, -26, -10], kneeL=(1.0, 0.5, 0.2), footL=np.asarray(lying['footL']) + [0.12, 0.0, -0.08],
                footL_rot=(-4, b['footL_rot'][1] - 20, -30), jaw=(18, 0, 0))
    c.key(66, ease='smooth', **last)  # the head rolls to its right and its left knee falls out to its side
    c.key(f, ease='hold', **last)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 14)
    return c.layer(reachable(mod, sk))
