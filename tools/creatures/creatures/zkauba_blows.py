"""
The spells and the blow of Zkauba in his costume, and how he takes one (docs/creature_models/zkauba.md, Phase 19a). He works with the key and with
hands that are not made for mittens: he levels it at you and turns it as in a lock; brings the other mitten to it for the turning rays; drops to
a squat and fans what comes out of his left sleeve across him; and steps back into the coffin-shaped clock, his arms crossed on his breast, to come
out of it beside you with a black claw where a mitten was. Struck, he gives where a man has no joint. Frames and windows are the game's.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import zkauba_life as life
import zkauba_rig as rig_
from zkauba_hold import Feet, eased, puts, shivers, twitch
from zkauba_kit import WITHIN, bump, goes, held, path, smooth, stands, trail
from zkauba_life import MOVES, Dressed, sided

_K = rig_.unit(np.array([0.42, 0.86, 0.30]))
KEY = (_K, np.array([0.058, 0.142, 0.030]) + 0.085 * _K)  # the way the key's bit lies in the mitten, and where its end is from the wrist
OUT = 0.135  # how far the left claw comes out of its mitten
CLAW = (np.array([0.0, 1.0, 0.0]), rig_.props.joints(np.zeros(3), np.eye(3), rig_.CLAW)['f1'][2] + [0.0, OUT, 0.0])
LOOSED = np.array([0.0, 1.33, 0.87])  # where the game looses a bolt (systems/projectiles.ts)
RAY = 1.35  # and how high his rays go out, on his own middle line
FEET = {s: life.rest()['foot' + s] for s in 'LR'}
BEHIND = np.array([0.0, 0.0, -0.98])  # where the clock comes for him
BESIDE = np.array([0.0, 0.0, -0.31])  # and where it stands when it has carried him: he steps out of it to where the game has put him
CROSSED = {  # his arms on his breast, as they are laid in a coffin
    'handR': (0.035, 1.135, 0.185), 'pointR': (0.62, 0.76, 0.10), 'palmR': (0.05, 0.10, -1.0), 'elbowR': (-0.72, -0.60, 0.10),
    'handL': (-0.035, 1.185, 0.225), 'pointL': (-0.62, 0.76, 0.06), 'palmL': (-0.05, 0.10, -1.0), 'elbowL': (0.72, -0.60, 0.10),
}


def clip(name, frames=None, **more):
    return Dressed(name, frames or MOVES[name]['frames'], base=life.rest(), **more)


def begins(c, *names):
    """The named channels held at the carried pose from the first frame to the last (their keys come between)."""
    b = life.rest()
    for n in names:
        c.key(0, 'smooth', **{n: b[n]})
        c.key(c.frames, 'smooth', **{n: b[n]})
    return c


BODY = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head')
ARM_R = ('handR', 'pointR', 'palmR', 'elbowR', 'clavR', 'mittR', 'thmR')
ARM_L = ('handL', 'pointL', 'palmL', 'elbowL', 'clavL', 'mittL', 'thmL')


def alive(c, much=1.0, seed=0.0, ribs=0.6):
    """What never rests in him, let go at the clip's ends."""
    n = c.frames

    def goes_on(f, ch):
        e = eased(f, n) * much
        u = f / 150.0
        life.breathes(ch, u, 3, e, seed)
        life.stirs(ch, u, ribs * e, 2, seed)
        ch['sway'] = np.array([2.8 * e, u + seed])
    return c.layer(goes_on)


def ended(c, **more):
    trail(c)
    return alive(c, **more)


def drawn(c, tip, way, roll, much):
    """The key levelled in his right mitten, turned `roll` from the way that bends the wrist least."""
    return puts(c, 'R', KEY, tip, way, (1.0, 0.1, 0.0), lambda f: 160.0 + float(roll(f)[0]), much)


# -- the key ----------------------------------------------------------------------------------------------------------------------------------


def spell():
    """The key is drawn back to his breast, put out at you, and turned as in a lock: on the turn two signs go off it, and the lock kicks."""
    n, go = MOVES['zkauba_spell']['frames'], MOVES['zkauba_spell']['volley']['frame']
    c = begins(clip('zkauba_spell'), *BODY, *ARM_R, *ARM_L)
    b = life.rest()
    c.key(11, 'smooth', hips=(-0.030, -0.045, -0.050), hips_rot=(0, -8, 0), spine=(-2, -6, 0), chest=(-4, -13, 3), neck=(3, 9, 0), head=(1, 13, -4))
    c.key(13, 'smooth', handR=(-0.215, 1.215, 0.205), elbowR=(-0.90, -0.10, -0.55), clavR=(0, 0, -4), mittR=(20, 0, 0))
    c.key(15, 'smooth', handL=(0.330, 0.930, 0.190), pointL=(0.05, -0.62, 0.78), palmL=(-0.55, -0.70, -0.45), clavL=(0, 0, 8))
    c.key(go - 8, 'smooth', hips=(0.012, -0.060, 0.060), hips_rot=(0, 6, 0), spine=(4, 4, 0), chest=(6, 9, -3), neck=(1, -6, 0), head=(-8, -7, 3))
    c.key(go - 7, 'out', handR=(-0.085, 1.290, 0.475), elbowR=(-0.86, -0.48, -0.15), clavR=(0, 6, -2), mittR=(26, 0, 0))
    c.key(go - 5, 'smooth', handL=(0.365, 1.060, 0.215), pointL=(0.35, -0.05, 0.93), palmL=(-0.30, -0.94, 0.05))
    c.key(go, 'in', handR=(-0.080, 1.285, 0.505), hips=(0.012, -0.065, 0.075), chest=(7, 11, -3))
    c.key(go + 3, 'out', handR=(-0.105, 1.345, 0.430), hips=(0.004, -0.052, 0.030), chest=(1, 6, -1), head=(-11, -5, 5), clavR=(0, 0, -7))
    c.key(go + 10, 'smooth', handR=(-0.090, 1.300, 0.455), chest=(4, 7, -2), hips=(0.004, -0.050, 0.035), head=(-7, -6, 2), clavR=(0, 3, -2))
    c.key(go + 16, 'smooth', handL=(0.355, 0.990, 0.210), pointL=(0.20, -0.50, 0.84), palmL=(-0.45, -0.82, -0.30))
    c.key(n - 14, 'smooth', handR=(-0.230, 1.100, 0.330), hips=(0.0, -0.036, 0.0), chest=(3, 1, 1))
    c.key(n - 9, 'smooth', handL=b['handL'] + np.array([0.0, 0.02, 0.03]))
    Feet(c, b, life.META).step('R', 6, 18, FEET['R'] + [0.0, 0.0, -0.10]).step('L', 17, 28, FEET['L'] + [0.0, 0.0, 0.115]).step('L', n - 24, n - 12, FEET['L']).step('R', n - 17, n - 5, FEET['R'])
    way = path((0, (0.1, 0.5, 0.8)), (13, (0.12, 0.62, 0.78)), (go - 7, (0.03, 0.02, 1.0)), (go, (0.0, -0.02, 1.0)), (go + 3, (0.0, 0.20, 0.98)), (go + 10, (0.0, 0.02, 1.0)), (n, (0.1, 0.4, 0.9)))
    roll = path((0, -30), (go - 8, -48, 'smooth'), (go - 5, -44, 'smooth'), (go, 38, 'in'), (go + 4, 52, 'out'), (go + 14, 40), (n - 14, 0, 'smooth'), (n, 0))
    tip = path((0, (-0.20, 1.24, 0.55)), (13, (-0.13, 1.33, 0.44), 'smooth'), (go - 7, LOOSED + [0.0, 0.01, -0.07], 'out'), (go, LOOSED, 'in'), (go + 3, LOOSED + [0.0, 0.09, -0.10], 'out'), (go + 10, LOOSED + [0.0, 0.02, -0.06], 'smooth'), (n - 14, (-0.14, 1.26, 0.64), 'smooth'))
    drawn(c, tip, way, roll, lambda f: held(f, 2, 14, n - 26, n - 8))
    c.layer(lambda f, ch: ch.add('handR', (0.0, 0.0045 * shivers(f, 14, go - 3), 0.004 * shivers(f + 1, 14, go - 3))))
    return ended(c.mark(loose=go), ribs=0.8)


LEVEL = dict(tieL=(0.0,), hips=(0.018, -0.075, 0.045), hips_rot=(0, 9, 0), spine=(5, 5, 1), chest=(7, 11, 2), neck=(0, -9, 0), head=(-9, -13, -5), handR=(-0.060, 1.300, 0.430), elbowR=(-0.30, -0.80, -0.35),
             handL=(0.105, 1.255, 0.475), pointL=(-0.42, 0.10, 0.90), palmL=(-0.55, 0.82, -0.10), elbowL=(0.80, -0.58, -0.10), clavR=(0, 6, -3), clavL=(0, -6, 6), mittR=(26, 0, 0), mittL=(22, 0, 0), thmR=(0, 0, 0), thmL=(0, 0, 6))
OTHER = dict(tieL=(0.0,), hips=(-0.045, -0.105, 0.030), hips_rot=(0, -13, -2), spine=(4, -7, -2), chest=(5, -15, -5), neck=(1, 11, 0), head=(-6, 17, 8), handR=(-0.175, 1.225, 0.440), elbowR=(-0.30, -0.80, -0.35),
             handL=(0.120, 1.330, 0.440), pointL=(-0.60, 0.22, 0.77), palmL=(-0.45, 0.55, -0.70), elbowL=(0.86, -0.45, 0.0), clavR=(0, 4, 4), clavL=(0, -8, -2), mittR=(30, 0, 0), mittL=(26, 0, 0), thmR=(0, 0, 0), thmL=(0, 0, 8))
AIM = (0.0, 0.0, 1.0)
LEVELLED = np.array([0.0, RAY, 0.72])  # where the key's end is then


def rays():
    """The first ray: the key is brought up level in the one mitten and the other comes under it, the coat straining at the ribs; the ray kicks both
    hands up and his face back, and he has the key level again as the second begins."""
    n, go = MOVES['zkauba_rays']['frames'], MOVES['zkauba_rays']['shot']['frame']
    c = clip('zkauba_rays')
    b = life.rest()
    begins_at = {k: b[k] for k in LEVEL}
    c.key(0, 'smooth', **begins_at)
    c.key(12, 'smooth', hips=(-0.026, -0.036, -0.055), hips_rot=(0, -7, 0), spine=(-3, -5, 0), chest=(-6, -11, 0), neck=(4, 8, 0), head=(2, 11, 4))
    c.key(14, 'smooth', handR=(-0.180, 1.180, 0.225), elbowR=(-0.92, -0.20, -0.45), clavR=(0, 0, -5))
    c.key(20, 'smooth', tieL=(0.4,), handL=(0.190, 1.060, 0.300), pointL=(-0.30, 0.10, 0.94), palmL=(-0.60, 0.60, -0.30), clavL=(0, 0, 9))
    c.key(32, 'smooth', **{**LEVEL, 'hips': (0.014, -0.085, 0.030)})
    c.key(go - 2, 'smooth', **{**LEVEL, 'handR': (-0.060, 1.292, 0.418), 'handL': (0.105, 1.248, 0.463)})
    kick = {**LEVEL, 'handR': (-0.075, 1.365, 0.360), 'handL': (0.112, 1.320, 0.405), 'chest': (0, 9, 3), 'spine': (1, 4, 1), 'hips': (0.012, -0.060, -0.010), 'head': (-14, -9, -7)}
    c.key(go + 2, 'out', **kick)
    c.key(n, 'smooth', **LEVEL)
    Feet(c, b, life.META).step('R', 4, 16, STANCE['R'], yaw=-24.0).step('L', 18, 30, STANCE['L'], yaw=8.0)
    way = path((0, (0.1, 0.5, 0.8)), (14, (0.10, 0.50, 0.85)), (32, AIM), (go, AIM), (go + 2, (0.02, 0.16, 0.98)), (n, AIM))
    roll = path((0, -30), (30, -20, 'smooth'), (go, 0), (n, 0))
    tip = path((0, (-0.20, 1.24, 0.55)), (14, (-0.08, 1.30, 0.46), 'smooth'), (32, LEVELLED, 'smooth'), (go - 2, LEVELLED - [0.0, 0.008, 0.012], 'smooth'), (go + 2, LEVELLED + [0.0, 0.075, -0.075], 'out'), (n, LEVELLED, 'smooth'))
    drawn(c, tip, way, roll, lambda f: smooth(3, 18, f))

    def strains(f, ch):
        s = shivers(f, 22, go - 1, 3.4)
        ch.add('handR', (0.002 * s, 0.005 * s, 0.0)).add('handL', (-0.002 * s, 0.005 * s, 0.0)).add('head', (0.0, 0.0, 0.9 * s))
        for k, sign in rig_.SIDES.items():
            ch.add(f'rib{k}_at', (sign * 0.035 * held(f, 24, 38, go, go + 5), 0.0, 0.030 * held(f, 24, 38, go, go + 5)))
        ch['sway'] = np.array([2.7 * smooth(0, 10, f), f / 150.0])
    trail(c)
    return c.layer(strains)


STANCE = {'R': FEET['R'] + np.array([-0.040, 0.0, -0.13]), 'L': FEET['L'] + np.array([0.030, 0.0, 0.10])}


def rays_2():
    """The second, from the other hip: he drags the key across and down, the mitten under it slipping over the top, and looses it before you have
    done moving; then the whole of it is put away."""
    n, go = MOVES['zkauba_rays_2']['frames'], MOVES['zkauba_rays_2']['shot']['frame']
    c = clip('zkauba_rays_2')
    b = life.rest()
    c.key(0, 'smooth', **LEVEL)
    c.key(7, 'smooth', **{**LEVEL, 'handR': (-0.170, 1.255, 0.440), 'handL': (0.060, 1.270, 0.400), 'chest': (9, 2, 0), 'hips': (0.0, -0.110, 0.0), 'head': (-4, 2, 3), 'pointL': (-0.62, -0.05, 0.78), 'palmL': (-0.35, -0.10, -0.93)})
    c.key(18, 'smooth', **OTHER)
    c.key(go - 1, 'smooth', **{**OTHER, 'handR': (-0.172, 1.220, 0.425), 'handL': (0.120, 1.324, 0.428)})
    c.key(go + 3, 'out', **{**OTHER, 'handR': (-0.180, 1.300, 0.365), 'handL': (0.128, 1.400, 0.375), 'chest': (-2, -13, -7), 'hips': (-0.040, -0.085, -0.020), 'head': (-13, 13, 11)})
    c.key(go + 12, 'smooth', **{**OTHER, 'handR': (-0.190, 1.215, 0.420), 'handL': (0.140, 1.270, 0.420), 'chest': (4, -10, -4), 'head': (-6, 12, 5)})
    c.key(n - 16, 'smooth', tieL=(0.8,), handL=(0.300, 0.930, 0.220), pointL=(0.0, -0.70, 0.71), palmL=(-0.70, -0.40, -0.55), clavL=(0, 0, 9), handR=(-0.235, 1.110, 0.350), hips=(-0.012, -0.045, 0.0), hips_rot=(0, -4, 0), chest=(3, -4, 0))
    c.key(n, 'smooth', **{k: b[k] for k in LEVEL})
    feet = Feet(c, {**b, 'footL': STANCE['L'], 'footR': STANCE['R'], 'footL_rot': (0.0, 8.0, 0.0), 'footR_rot': (0.0, -24.0, 0.0)}, life.META)
    feet.step('L', 5, 15, FEET['L'] + np.array([0.05, 0.0, -0.06]), yaw=20.0).step('L', n - 27, n - 15, FEET['L'], yaw=4.0).step('R', n - 18, n - 6, FEET['R'], yaw=-9.0)
    way = path((0, AIM), (7, (0.06, -0.12, 0.98)), (18, AIM), (go, AIM), (go + 3, (0.0, 0.18, 0.98)), (go + 12, AIM), (n, (0.1, 0.4, 0.9)))
    roll = path((0, 0), (18, 38, 'smooth'), (go, 34), (go + 3, 48, 'out'), (go + 14, 30), (n - 12, 0, 'smooth'), (n, 0))
    tip = path((0, LEVELLED), (7, LEVELLED + [-0.12, -0.09, -0.05], 'smooth'), (18, LEVELLED + [0.0, 0.0, -0.03], 'smooth'), (go - 1, LEVELLED + [0.0, -0.006, -0.045], 'smooth'), (go + 3, LEVELLED + [0.0, 0.08, -0.12], 'out'), (go + 12, LEVELLED + [-0.03, -0.01, -0.05], 'smooth'), (n - 12, (-0.15, 1.25, 0.60), 'smooth'))
    drawn(c, tip, way, roll, lambda f: 1.0 - smooth(n - 24, n - 7, f))

    def strains(f, ch):
        s = shivers(f, 14, go - 1, 3.4)
        ch.add('handR', (0.002 * s, 0.005 * s, 0.0)).add('handL', (-0.002 * s, 0.005 * s, 0.0))
        for k, sign in rig_.SIDES.items():
            ch.add(f'rib{k}_at', (sign * 0.035 * held(f, 12, 22, go, go + 5), 0.0, 0.030 * held(f, 12, 22, go, go + 5)))
        ch['sway'] = np.array([2.7 * (1.0 - smooth(n - 10, n, f)), 53.0 / 150.0 + f / 150.0])
    trail(c)
    return c.layer(strains)


# -- the prism --------------------------------------------------------------------------------------------------------------------------------


def prism():
    """He starts up, drops to a squat a man's knees would not take, and what is in his left sleeve comes out of the mitten and is drawn across him,
    from his right hip to his left, a sign leaving it at each finger's breadth."""
    n, go = MOVES['zkauba_prism']['frames'], MOVES['zkauba_prism']['volley']['frame']
    c = begins(clip('zkauba_prism'), *BODY, *ARM_R, *ARM_L, 'size_clawL', 'openL', 'spreadL', 'slideL')
    b = life.rest()
    c.key(8, 'smooth', hips=(0.0, 0.004, -0.02), chest=(-6, 4, -2), head=(-9, -4, 2), handL=(0.330, 0.960, 0.200), pointL=(-0.10, -0.45, 0.89), palmL=(-0.75, -0.45, -0.35), clavL=(0, 0, 13))
    c.key(25, 'smooth', hips=(-0.045, -0.320, -0.035), hips_rot=(4, -16, -3), spine=(9, -9, -2), chest=(13, -17, -5), neck=(-6, 13, 0), head=(-13, 19, -5))
    c.key(27, 'smooth', handL=(-0.195, 0.985, 0.330), pointL=(-0.86, -0.22, 0.46), palmL=(0.10, -0.95, -0.28), elbowL=(0.75, 0.20, 0.55), clavL=(0, -10, 0))
    c.key(20, 'smooth', handR=(-0.300, 1.090, 0.200), pointR=(0.20, 0.72, 0.66), palmR=(0.85, 0.10, -0.40), clavR=(0, 0, -6))
    c.key(33, 'smooth', handR=(-0.330, 1.180, 0.150), pointR=(-0.05, 0.93, 0.36), palmR=(0.92, 0.05, 0.10))
    c.key(14, 'smooth', size_clawL=(life.HID,), slideL=(0.0,), openL=(0, 0), spreadL=(0,))
    c.key(29, 'out', size_clawL=(1.0,), slideL=(OUT,), openL=(-26, -14), spreadL=(0,))
    c.key(go - 6, 'smooth', handL=(-0.205, 0.975, 0.345), hips=(-0.050, -0.335, -0.030), chest=(14, -19, -5))
    c.key(go, 'in', handL=(0.060, 1.020, 0.560), pointL=(0.10, -0.10, 0.99), palmL=(0.55, -0.80, -0.20), elbowL=(0.95, 0.10, 0.05), openL=(18, 4), spreadL=(10,), chest=(11, 2, 0), hips_rot=(4, 2, 0), hips=(-0.005, -0.325, 0.010))
    c.key(go + 8, 'out', handL=(0.430, 1.110, 0.380), pointL=(0.78, 0.10, 0.62), palmL=(0.30, -0.86, 0.40), elbowL=(0.75, -0.30, -0.60), openL=(30, 10), spreadL=(14,), chest=(8, 20, 5), hips_rot=(3, 13, 2), hips=(0.040, -0.310, 0.0))
    c.key(go + 9, 'smooth', head=(-14, -12, 6), neck=(-4, -10, 0))
    c.key(go + 20, 'smooth', handL=(0.445, 1.060, 0.340), openL=(20, 14), hips=(0.030, -0.290, 0.0), chest=(9, 14, 3), spreadL=(8,))
    c.key(go + 28, 'smooth', size_clawL=(1.0,), slideL=(0.10,), openL=(-14, -10))
    c.key(n - 9, 'smooth', size_clawL=(life.HID,), slideL=(0.0,), openL=(0, 0), hips=(0.004, -0.040, 0.0), handL=(0.360, 0.850, 0.140), pointL=(0.12, -0.96, 0.25), palmL=b['palmL'], chest=(3, 2, 1))
    Feet(c, b, life.META).step('L', 9, 20, FEET['L'] + np.array([0.075, 0.0, 0.03]), yaw=24.0).step('R', 13, 24, FEET['R'] + np.array([-0.065, 0.0, -0.05]), yaw=-26.0).step('L', n - 27, n - 15, FEET['L'], yaw=4.0).step('R', n - 18, n - 6, FEET['R'], yaw=-9.0)
    c.key(0, 'smooth', kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(24, 'smooth', kneeL=sided('L', 0.75, 0.0, 0.8), kneeR=sided('R', 0.75, 0.0, 0.8))
    c.key(n - 22, 'smooth', kneeL=sided('L', 0.75, 0.0, 0.8), kneeR=sided('R', 0.75, 0.0, 0.8))
    c.key(n, 'smooth', kneeL=b['kneeL'], kneeR=b['kneeR'])
    tip = path((14, (-0.20, 0.95, 0.42)), (29, (-0.56, 0.98, 0.42), 'smooth'), (go - 6, (-0.54, 0.99, 0.46), 'smooth'), (go, LOOSED, 'in'), (go + 8, (0.72, 1.30, 0.52), 'out'), (go + 20, (0.70, 1.20, 0.46), 'smooth'))
    way = path((14, (-0.7, -0.1, 0.7)), (29, (-0.86, -0.10, 0.50), 'smooth'), (go - 6, (-0.80, -0.06, 0.60), 'smooth'), (go, (0.02, 0.10, 1.0), 'in'), (go + 8, (0.84, 0.06, 0.54), 'out'), (go + 20, (0.80, 0.0, 0.60), 'smooth'))
    puts(c, 'L', CLAW, tip, way, (0.0, -1.0, 0.0), path((20, 0), (go, 0), (go + 8, -24, 'out')), lambda f: held(f, 14, 27, go + 16, go + 30), gives=0.3)
    return ended(c.mark(loose=go), ribs=0.9)


# -- the clock --------------------------------------------------------------------------------------------------------------------------------


IN = MOVES['zkauba_clock']['effect']['window'][0]  # the frame it has carried him


def into():
    """The clock stands up out of a slit behind him; its door swings; he goes in backward, crossing his arms, and it shuts. On the frame it carries him it
    is beside you, shut, its hands going round, and something in it knocks."""
    n = MOVES['zkauba_clock']['frames']
    c = clip('zkauba_clock')
    b = life.rest()
    names = (*BODY, *CROSSED, 'clavL', 'clavR', 'mittL', 'mittR')
    c.key(0, 'smooth', **{k: b[k] for k in names})
    there = float(BEHIND[2] + WITHIN[2])
    c.key(7, 'smooth', hips=(0.0, -0.055, 0.035), chest=(8, 0, 0), spine=(4, 0, 0), neck=(2, 0, 0), head=(-4, 6, 3))
    c.key(15, 'smooth', hips=(0.0, -0.170, there * 0.34), chest=(-2, -5, -2), head=(3, 9, 0))
    c.key(21, 'smooth', hips=(0.0, -0.120, there * 0.80))
    c.key(26, 'out', hips=(0.0, -0.030, there), hips_rot=(0, 0, 0), spine=(-2, 0, 0), chest=(-3, 0, 0), neck=(6, 0, 0), head=(8, 0, 0))
    c.key(13, 'smooth', handR=(-0.270, 1.110, 0.300), elbowR=(-0.85, -0.45, -0.25))
    c.key(25, 'smooth', clavL=(0, -6, 0), clavR=(0, 6, 0), mittL=(24, 0, 0), mittR=(24, 0, 0), **CROSSED)
    here = np.array([0.0, -0.030, float(BESIDE[2] + WITHIN[2])])
    c.key(IN - 1, 'linear', hips=(0.0, -0.030, there), chest=(-3, 0, 0), head=(8, 0, 0))
    c.key(IN, 'linear', hips=here, chest=(-3, 0, 0))
    c.key(IN + 5, 'linear', hips=here)
    c.key(n, 'smooth', **SHUT)
    f = Feet(c, b, life.META)
    f.step('R', 7, 15, sided('R', 0.105, 0.085, 0.0) + [0.0, 0.0, there * 0.62], yaw=-3.0, lift=0.09)
    f.step('L', 13, 22, sided('L', 0.105, 0.085, 0.0) + [0.0, 0.0, there], yaw=3.0, lift=0.13)
    f.step('R', 19, 27, sided('R', 0.105, 0.085, 0.0) + [0.0, 0.0, there], yaw=-3.0, lift=0.11)
    for s in 'LR':
        at = sided(s, 0.105, 0.085, 0.0)
        c.key(IN - 1, 'linear', **{'foot' + s: at + [0.0, 0.0, there]})
        c.key(IN, 'linear', **{'foot' + s: at + [0.0, 0.0, here[2]]})

    def comes(f, ch):
        there_ = f < IN - 0.5
        door = 112.0 * (smooth(6, 14, f) - smooth(22, IN - 2, f)) if there_ else 3.5 * twitch(f, (IN + 7, 3, 1.0), (IN + 14, 3, 1.4))
        stands(ch, f, BEHIND if there_ else BESIDE, 0.0, opens=(0, 9), door=max(0.0, door), turned=goes(f + 40.0 * smooth(24, 50, f)))
        ch['skirt'] = ch.v('skirt') * (1.0 - smooth(18, 26, f))
        ch['tight'] = np.array([smooth(12, 22, f)])
        k = twitch(f, (IN + 7, 4, 1.0), (IN + 14, 4, -1.0))
        ch.add('clock_rot', (0.0, 0.0, 0.9 * k)).add('chest', (4.0 * k, 3.0 * k, 0.0))
    trail(c)
    c.layer(comes)
    return c


SHUT = dict(hips=(0.0, -0.030, float(BESIDE[2] + WITHIN[2])), hips_rot=(0, 0, 0), spine=(-2, 0, 0), chest=(-3, 0, 0), neck=(6, 0, 0), head=(8, 0, 0), clavL=(0, -6, 0), clavR=(0, 6, 0), mittL=(24, 0, 0), mittR=(24, 0, 0), **CROSSED)


def swept(deg, high, far):
    """A place for his right wrist `deg` degrees round him (positive to his right), `far` metres out from his middle."""
    a = np.radians(deg)
    return np.array([-np.sin(a) * far, high, np.cos(a) * far])


def hands():
    """The door is flung back and he comes out of it with his right arm, which is longer than it was: a black claw out of the mitten's end, laid round
    in front of him from his right to his left with all his weight after it. Then the claw is drawn in, and the clock goes as it came."""
    m = MOVES['zkauba_hands']
    n, (on, off) = m['frames'], m['hit']['window']
    c = clip('zkauba_hands')
    b = life.rest()
    c.key(0, 'smooth', **SHUT, size_clawR=(life.HID,), slideR=(0.0,), openR=(0, 0), spreadR=(0,), key=(0, 0, 0), tieR=(1.0,))
    c.key(10, 'smooth', hips=(-0.010, -0.110, -0.330), hips_rot=(0, -12, 0), spine=(8, -10, 0), chest=(12, -20, -4), neck=(-6, 12, 0), head=(-10, 18, 0))
    c.key(11, 'smooth', handR=(-0.170, 1.180, 0.060), pointR=(-0.35, 0.25, 0.90), palmR=(0.60, -0.70, 0.40), elbowR=(-0.80, -0.30, -0.10), clavR=(0, 4, -4))
    c.key(16, 'smooth', handR=(-0.400, 1.240, 0.230), pointR=(-0.72, 0.10, 0.69), palmR=(0.55, -0.45, 0.70), elbowR=(-0.75, 0.05, -0.30), clavR=(0, -4, -5))
    c.key(8, 'smooth', size_clawR=(life.HID,), slideR=(0.0,))
    c.key(22, 'out', size_clawR=(1.12,), slideR=(0.30,), openR=(6, -6), spreadR=(0,))
    c.key(9, 'smooth', tieR=(0.0,))
    c.key(off + 9, 'smooth', tieR=(0.0,))
    c.key(n - 6, 'smooth', tieR=(1.0,))
    c.key(on - 8, 'smooth', hips=(-0.035, -0.150, 0.060), hips_rot=(0, -26, -3), spine=(7, -14, -3), chest=(8, -30, -6), neck=(-4, 18, 0), head=(-8, 27, 4), clavR=(0, -16, -2))
    c.key(on - 7, 'smooth', handR=(-0.610, 1.290, 0.260), pointR=(-0.94, -0.02, 0.32), palmR=(0.32, -0.10, 0.94), elbowR=(-0.40, 0.25, -0.60))
    c.key(on, 'in', hips=(-0.090, -0.165, 0.170), hips_rot=(0, -20, -3), chest=(8, -26, -5), spine=(7, -12, -3))
    mid = 0.5 * (on + off)
    c.key(mid, 'linear', hips=(0.020, -0.175, 0.430), hips_rot=(3, 6, 0), spine=(12, 4, 0), chest=(15, 6, 1), neck=(-9, -4, 0), head=(-17, -6, -2), clavR=(0, 14, -2))
    c.key(off, 'linear', hips=(0.170, -0.175, 0.330), hips_rot=(0, 44, 4), spine=(9, 22, 4), chest=(10, 44, 8), neck=(-5, -16, 0), head=(-10, -22, -5), clavR=(0, 20, 0))
    c.key(off + 6, 'out', hips=(0.180, -0.155, 0.270), hips_rot=(0, 48, 4), spine=(8, 23, 4), chest=(9, 46, 8), clavR=(0, 18, 0), handR=(0.840, 1.215, 0.300), pointR=(0.93, -0.10, -0.34), palmR=(-0.34, -0.20, -0.92), elbowR=(-0.62, 0.15, -0.50))
    c.key(off + 14, 'smooth', hips=(0.050, -0.120, 0.180), chest=(8, 22, 4), hips_rot=(0, 22, 2), spine=(6, 12, 2), head=(-7, -14, -2), handR=(0.330, 1.120, 0.600), pointR=(0.66, 0.05, 0.75), palmR=(0.30, -0.80, -0.50), elbowR=(-0.45, -0.85, -0.20), clavR=(0, 4, 0), openR=(-16, -20), slideR=(0.24,), size_clawR=(1.05,))
    c.key(16, 'smooth', handL=(0.300, 0.970, 0.200), pointL=(0.30, -0.35, 0.89), palmL=(-0.55, -0.80, -0.10), elbowL=(0.85, -0.10, -0.50), clavL=(0, 6, 10))
    c.key(on, 'smooth', handL=(0.330, 1.050, 0.260), pointL=(0.35, 0.05, 0.93), palmL=(-0.40, -0.90, 0.05))
    c.key(off, 'smooth', handL=(0.300, 0.920, -0.090), pointL=(0.40, -0.75, -0.50), palmL=(-0.75, -0.55, 0.20), clavL=(0, -14, 4), elbowL=(0.75, 0.10, -0.65))
    c.key(n - 14, 'smooth', size_clawR=(life.HID,), slideR=(0.0,), openR=(0, 0), hips=(0.006, -0.050, 0.030), hips_rot=(0, 3, 0), chest=(4, 4, 1), spine=(3, 2, 0), handL=(0.350, 0.830, 0.080), clavL=(0, 0, 7), mittL=(8, 0, 0))
    c.key(off + 18, 'smooth', handR=(0.155, 1.095, 0.520))
    c.key(n - 5, 'smooth', handR=(-0.225, 1.080, 0.345))
    c.key(n, 'smooth', **{k: b[k] for k in SHUT}, size_clawR=(life.HID,), slideR=(0.0,), openR=(0, 0), spreadR=(0,), key=(0, 0, 0), tieR=(1.0,))
    foot = Feet(c, {**b, 'footL': sided('L', 0.105, 0.085, SHUT['hips'][2]), 'footR': sided('R', 0.105, 0.085, SHUT['hips'][2]), 'footL_rot': (0.0, 3.0, 0.0), 'footR_rot': (0.0, -3.0, 0.0)}, life.META)
    foot.step('L', 7, 18, sided('L', 0.200, 0.085, 0.330), yaw=2.0, lift=0.12).step('R', 17, on, sided('R', 0.215, 0.085, 0.140), yaw=-30.0, lift=0.10)
    foot.step('R', on + 2, off - 1, sided('R', 0.110, 0.085, 0.420), yaw=16.0, lift=0.07)
    foot.step('R', off + 7, off + 17, FEET['R'], yaw=-9.0).step('L', off + 13, off + 23, FEET['L'], yaw=4.0)
    bearing = path((on - 7, 98), (on, 90, 'in'), (off, -82, 'linear'), (off + 6, -98, 'out'), (off + 14, -60, 'smooth'))

    def comes(f, ch):
        k = held(f, on - 7, on, off, off + 5)
        if k > 0.0:  # (the claw's own way round: told in his own frame, whatever his breast does)
            deg = float(np.ravel(bearing(f))[0])
            ahead = np.cos(np.radians(deg))
            late = smooth(0.0, 80.0, -deg)
            p = swept(deg, 1.285 - 0.03 * ahead, 0.72 + 0.025 * ahead + 0.12 * late) + [0.0, 0.0, 0.30 * max(0.0, ahead) + 0.16 + 0.14 * late]
            a = np.radians(deg - 12.0)
            ch['handR'] = ch.v('handR') * (1.0 - k) + p * k
            out, along = np.array([-np.sin(a), -0.02, np.cos(a)]), np.array([np.cos(a), -0.12, np.sin(a)])
            ch['pointR'] = ch.v('pointR') * (1.0 - k) + out * k
            ch['palmR'] = ch.v('palmR') * (1.0 - k) + along * k
            ch['elbowR'] = ch.v('elbowR') * (1.0 - k) + np.array([-0.35, 0.25, -0.9]) * k
            ch.add('openR', (10.0 * bump(f, on - 4, off + 4), -8.0 * bump(f, on, off)))
        door = 164.0 * smooth(1, 11, f) - 6.0 * bump(f, 9, 17) - 164.0 * smooth(off + 16, n - 2, f)
        stands(ch, f, BESIDE, 0.0, opens=(-9, 0), shuts=(off + 4, off + 15), door=door, turned=goes(93.0 + f, smooth(0, n, f), 93.0 + n))
        ch['tight'] = np.array([1.0 - smooth(14, 28, f)])
        tuck = held(f, 6, 16, n - 20, n - 8)  # (the key lies back along the claw while it is used)
        ch.add('key', (-58.0 * tuck, 0.0, 0.0)).add('key_at', (0.0, 0.0, 0.0))
    trail(c)
    c.layer(comes)
    c.mark(hit0=on, hit1=off)
    return c


# -- what he does when he is struck, or steps aside ------------------------------------------------------------------------------------------------


def hurt(way):
    """A start each way, and what is under the coat starts too, a beat after."""
    n = 28
    c = begins(clip('hurt_' + way, n), *BODY, *ARM_R, *ARM_L)
    b = life.rest()
    go = {'front': dict(chest=(-15, 5, -3), spine=(-7, 0, 0), hips=(0.006, -0.050, -0.045), head=(15, -7, 6), neck=(6, 0, 0)),
          'back': dict(chest=(18, -4, 3), spine=(9, 0, 0), hips=(-0.006, -0.055, 0.055), head=(-17, 6, -5), neck=(-7, 0, 0)),
          'left': dict(chest=(4, -13, 13), spine=(2, -6, 7), hips=(-0.050, -0.050, 0.0), head=(-3, 12, -15), neck=(0, 5, -6)),
          'right': dict(chest=(3, 14, -12), spine=(2, 7, -7), hips=(0.050, -0.052, 0.0), head=(-4, -13, 14), neck=(0, -5, 7))}[way]
    c.key(4, 'out', **{k: v for k, v in go.items() if k not in ('head', 'neck')})
    c.key(6, 'out', head=go['head'], neck=go['neck'])
    c.key(13, 'smooth', chest=tuple(b['chest'][k] - 0.30 * (go['chest'][k] - b['chest'][k]) for k in range(3)), hips=(-0.3 * go['hips'][0], -0.045, -0.3 * go['hips'][2]))
    c.key(16, 'smooth', head=tuple(b['head'][k] - 0.35 * (go['head'][k] - b['head'][k]) for k in range(3)))
    sign = {'front': (0.02, 0.05, 0.06), 'back': (0.03, 0.06, -0.08), 'left': (0.08, 0.05, 0.0), 'right': (-0.02, 0.04, 0.02)}[way]
    c.key(6, 'out', handR=np.array(b['handR']) + [-sign[0], sign[1], sign[2]], clavR=(0, 0, -8), mittR=(26, 0, 0))
    c.key(7, 'out', handL=np.array(b['handL']) + [sign[0], sign[1] + 0.03, sign[2]], clavL=(0, 0, 14), pointL=(0.40, -0.80, 0.45), mittL=(20, 0, 0))
    c.key(17, 'smooth', handR=np.array(b['handR']) + [0.01, -0.02, 0.0], handL=np.array(b['handL']) + [0.0, -0.01, 0.0])

    def under(f, ch):
        for k, s in enumerate('LR'):
            a = bump(f, 4 + 3 * k, 17 + 3 * k)
            ch.add(f'rib{s}_at', (rig_.SIDES[s] * 0.050 * a, 0.02 * a, 0.045 * a))
    c.layer(under)
    return ended(c, ribs=0.0)


def stagger():
    """He gives at the wrong joint: one leg goes from under him below the knee, the key hand drops, the wax slips round; and the left mitten comes up and
    puts his face straight again."""
    n = MOVES['stagger']['frames']
    c = begins(clip('stagger', n), *BODY, *ARM_R, *ARM_L, 'mask', 'mask_at', 'hat')
    b = life.rest()
    c.key(5, 'out', hips=(0.030, -0.085, -0.060), hips_rot=(-3, 6, 5), spine=(-6, 4, -4), chest=(-12, 7, -8), neck=(5, 0, 3))
    c.key(7, 'out', head=(13, -9, 9), mask=(0, -15, -11), mask_at=(0.012, -0.010, 0.0), hat=(4, 0, 6))
    c.key(8, 'out', handR=(-0.340, 0.900, 0.250), pointR=(0.10, -0.55, 0.83), palmR=(0.92, -0.20, -0.25), clavR=(0, 0, 8), mittR=(4, 0, 0))
    c.key(8, 'out', handL=(0.410, 0.990, 0.130), pointL=(0.62, -0.55, 0.56), palmL=(-0.35, -0.83, -0.40), clavL=(0, 0, 14))
    c.key(14, 'smooth', handL=(0.330, 1.200, 0.260), pointL=(0.20, 0.40, 0.90), palmL=(-0.75, -0.50, -0.10))
    c.key(14, 'smooth', hips=(0.045, -0.150, -0.030), hips_rot=(2, 3, 7), spine=(8, 0, -3), chest=(12, -2, -5), head=(4, -4, 2), neck=(2, 0, 0))
    c.key(20, 'smooth', handL=(0.120, 1.440, 0.260), pointL=(-0.52, 0.80, -0.10), palmL=(-0.30, -0.05, -0.95), elbowL=(0.80, -0.55, 0.10), clavL=(0, -4, 6))
    c.key(20, 'smooth', mask=(0, -13, -10), mask_at=(0.012, -0.010, 0.0))
    c.key(25, 'smooth', mask=(0, 2, 2), mask_at=(0.0, 0.0, 0.0), hat=(0, 0, 0), handL=(0.075, 1.455, 0.265), pointL=(-0.50, 0.84, -0.10), head=(-3, 3, -5))
    c.key(23, 'smooth', hips=(0.010, -0.070, 0.0), hips_rot=(0, 0, 2), spine=(3, 0, 0), chest=(5, 0, 0))
    c.key(29, 'smooth', handL=(0.275, 1.170, 0.290), pointL=(0.15, 0.12, 0.98), palmL=(-0.94, 0.05, 0.10), elbowL=(0.80, -0.55, 0.10))  # (and down again fingers first: straight from the face to his side the hand turned over in a frame)
    c.key(27, 'smooth', handR=(-0.262, 1.020, 0.310))
    foot = Feet(c, b, life.META)
    foot.step('R', 2, 9, FEET['R'] + [-0.03, 0.0, -0.15], yaw=-20.0, lift=0.06).step('R', 20, 29, FEET['R'], yaw=-9.0)
    c.key(9, 'smooth', metaL=(life.META - 34.0,))
    c.key(20, 'smooth', metaL=(life.META,))
    c.layer(lambda f, ch: [ch.add(f'rib{s}_at', (rig_.SIDES[s] * 0.055 * bump(f, 5 + 4 * k, 20 + 4 * k), 0.0, 0.050 * bump(f, 5 + 4 * k, 20 + 4 * k))) for k, s in enumerate('LR')])
    return ended(c, ribs=0.0)


def evade():
    """He goes aside in a glide, low, the feet pattering under the hem as no man's do."""
    n = MOVES['evade']['frames']
    c = begins(clip('evade'), *BODY, *ARM_R, *ARM_L)
    b = life.rest()
    c.key(5, 'out', hips=(0.0, -0.165, 0.010), hips_rot=(4, 0, -5), spine=(8, 0, -3), chest=(11, 0, -5), neck=(-7, 0, 3), head=(-14, 0, 8))
    c.key(7, 'out', handR=(-0.225, 1.030, 0.260), handL=(0.300, 0.930, 0.150), clavL=(0, 0, 10), clavR=(0, 0, -4), pointL=(0.25, -0.75, 0.60))
    c.key(14, 'smooth', hips=(0.0, -0.140, 0.0), hips_rot=(2, 0, 3), chest=(8, 0, 4), head=(-9, 0, -4))

    def patters(f, ch):
        e = held(f, 0, 3, 14, 20)
        for s, late in (('L', 0.0), ('R', 0.5)):
            u = (f / 7.0 + late) % 1.0
            up = max(0.0, sin(tau * u)) * e
            ch.add('foot' + s, (0.0, 0.070 * up, 0.050 * np.cos(tau * u) * e)).add(f'foot{s}_rot', (22.0 * up, 0.0, 0.0)).add('meta' + s, (-24.0 * up,))
        ch.add('flare', (13.0 * bump(f, 1, 19),))
    c.layer(patters)
    return ended(c, ribs=0.5)


def clips(sk, mod):
    return [spell(), rays(), rays_2(), prism(), into(), hands(), *(hurt(w) for w in ('front', 'back', 'left', 'right')), stagger(), evade()]
