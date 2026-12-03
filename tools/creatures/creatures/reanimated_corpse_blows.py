"""
The reanimated corpse's blows at close quarters (docs/CREATURE_MODELS.md §8 to §10; its moveset is data/foeMovesLesser.ts, its sheet
docs/creature_models/movesets_phase3.md): each its move's frames, what strikes inside the game's hit sphere on the frames the
simulation opens it (check.py holds both; `biped.reach` brings a hand to where the game wounds from where the trunk has carried its
shoulder), its feet stepping as the simulation carries it (biped_gait.stepped, the trailing heel rising as it lunges). The claw:
the right hand drawn up and back at its right and raked down across it to its left ("clawed to death", II). The seize: both arms
flung wide and high, then brought together on what is before it, closed and torn back ("sprang at him and tore him to pieces",
VI). The batter: both fists raised over its head and hammered down as on a door ("the steady rattling at the back door", III),
then the head driven in ("it beat its head against the walls", II). Each rears up out of its stoop to strike (`armed`, REAR) and
sinks back into it as it recovers. What it does from afar is in reanimated_corpse_far.py.
"""

from __future__ import annotations

from math import radians, sin

import numpy as np

import biped
import biped_gait as gaitkit
from keykit import Clip

from reanimated_corpse_clips import GAME, uncarried

REAR = 0.55  # how far it rears up out of its crouch to strike: that share of its carriage taken back out


def polar(bearing, reach, height):
    """A point about the body: `bearing` degrees to its right of straight ahead (the game's arc), `reach` out, `height` up."""
    a = radians(bearing)
    return np.array([-sin(a) * reach, height, np.cos(a) * reach])


def ease(t):
    u = max(0.0, min(1.0, t))
    return u * u * (3 - 2 * u)


def centre(hit, f):
    """Where the game's hit sphere is on frame f: round its arc through the window (combat.ts hitCentre)."""
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    return polar(a0 + (a1 - a0) * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0))), hit['reach'], hit['height'])


def arc(a, b, k, pivot):
    """From `a` toward `b` by the share `k`, swung round `pivot` (about where the shoulder is): a hand brought down on its arm's length,
    not drawn in past the shoulder on the straight line between."""
    pa, pb = np.asarray(a, float) - pivot, np.asarray(b, float) - pivot
    la, lb = float(np.linalg.norm(pa)), float(np.linalg.norm(pb))
    ua, ub = pa / la, pb / lb
    w = float(np.arccos(np.clip(ua @ ub, -1.0, 1.0)))
    u = ua if w < 1e-4 else (np.sin((1 - k) * w) * ua + np.sin(k * w) * ub) / np.sin(w)
    return pivot + u * (la + (lb - la) * k)


def held(b):
    """Every channel a blow keys, as the body is carried: a blow's first key and its last."""
    return dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), clavL=(0, 0, 0), clavR=(0, 0, 0),
                handL=b['handL'], handR=b['handR'], wristL=b['wristL'], wristR=b['wristR'], curlL=b['curlL'], curlR=b['curlR'], thumbL=b['thumbL'],
                thumbR=b['thumbR'], elbowL=b['elbowL'], elbowR=b['elbowR'])


def armed(mod, sk, keys, **targets):
    """The key reared up out of its crouch (REAR), with each named hand (`L`, `R`) placed toward its target from where the reared trunk
    carries that shoulder; a hand it keys but does not name goes up with its shoulder."""
    out = uncarried(mod, keys, REAR)
    for s in 'LR':
        if s in targets:
            out['hand' + s] = biped.reach(mod, sk, out, s, targets[s])
        elif 'hand' + s in keys:
            out['hand' + s] = np.asarray(keys['hand' + s], float) + biped.shoulder(mod, sk, out, s) - biped.shoulder(mod, sk, keys, s)
    return out


def corpse_claw(sk, mod):
    """Its quick blow: the right arm drawn up and back at its right, the trunk wound after it; the nails raked down through the game's
    sphere as it goes round from its right to its left, the trunk unwinding and the left foot stepping in; carried through low at its
    left, and home."""
    m = GAME['moves']['corpse_claw']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('corpse_claw', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    drawn = dict(rest, hips=(0.0, 0.0, -0.02), hips_rot=(0, -6, 0), spine=(-2, -6, 0), chest=(-5, -12, 3), neck=(0, 6, 0), head=(-4, 10, -3), jaw=(14, 0, 0),
                 wristR=(-30, 0, 0), curlR=(10,), thumbR=(6,), elbowR=(-0.9, -0.4, -0.1), handL=b['handL'] + [0.03, 0.08, 0.12])
    c.key(4, ease='smooth', **armed(mod, sk, dict(drawn, hips_rot=(0, -3, 0), spine=(-1, -3, 0), chest=(-3, -6, 2), head=(-2, 5, -2), jaw=(8, 0, 0), elbowR=(-0.4, -0.6, -0.7)), R=[-0.52, 1.26, 0.1]))
    c.key(8, ease='out', **armed(mod, sk, drawn, R=polar(98, 0.42, 1.86)))
    coiled = dict(drawn, hips=(0.0, -0.01, -0.03), hips_rot=(0, -9, 0), spine=(-3, -9, 0), chest=(-7, -16, 4), neck=(0, 8, 0), head=(-5, 14, -4), jaw=(18, 0, 0),
                  wristR=(-38, 0, 0), curlR=(16,))
    c.key(h0 - 5, ease='smooth', **armed(mod, sk, coiled, R=polar(108, 0.4, 1.92)))
    for fr in range(h0 - 3, h1 + 2):  # the rake, a frame at a time: the trunk unwinds, the hand comes round through the sphere, falling
        go = ease((fr - h0 + 3) / (h1 - h0 + 4))
        p = min(1.0, max(0.0, (fr - h0) / (h1 - h0)))
        turn = -16 + 46 * go
        keys = dict(rest, hips=(0.0, -0.05 * go, 0.06 * go), hips_rot=(4 * go, turn * 0.3, 0), spine=(4 * go, turn * 0.3, 0), chest=(-6 + 20 * go, turn * 0.6, 3 - 5 * go),
                    neck=(0, -turn * 0.3, 0), head=(-4 + 4 * go, -turn * 0.45, -3), jaw=(18, 0, 0), wristR=(-30 + 40 * go, 0, 0), curlR=(16 + 40 * go,), thumbR=(10 + 14 * go,),
                    elbowR=(-0.9, -0.4, -0.1 - 0.5 * go), handL=b['handL'] + [0.03, 0.08, 0.12])
        if fr < h0:  # still coming, from where it was coiled toward the arc's first point
            target = polar(108, 0.4, 1.92) + (centre(hit, h0) + [0.0, 0.16, 0.0] - polar(108, 0.4, 1.92)) * ease((fr - h0 + 5) / 5)
        else:
            target = centre(hit, fr) + [0.0, 0.16 - 0.34 * p, 0.0]
        c.key(fr, ease='linear', **armed(mod, sk, keys, R=target))
    through = dict(rest, hips=(0.0, -0.04, 0.06), hips_rot=(4, 12, 0), spine=(5, 13, 0), chest=(16, 26, -3), neck=(0, -10, 0), head=(2, -16, 2), jaw=(12, 0, 0),
                   wristR=(14, 0, 0), curlR=(52,), thumbR=(24,), elbowR=(-0.6, -0.6, -0.5), handL=b['handL'] + [0.03, 0.06, 0.1])
    c.key(h1 + 7, ease='out', **armed(mod, sk, through, R=polar(-28, 0.68, 0.94)))
    c.key(h1 + 11, ease='smooth', **armed(mod, sk, dict(through, hips=(0.0, -0.03, 0.05), hips_rot=(3, 7, 0), spine=(4, 6, 0), chest=(12, 12, -2), head=(1, -8, 2),
                                                        wristR=(8, 0, 0), curlR=(44,), elbowR=(-0.7, -0.5, -0.5)), R=polar(-6, 0.56, 0.9)))
    c.key(h1 + 15, ease='smooth', **dict(rest, hips=(0.0, -0.015, 0.05), hips_rot=(2, 3, 0), chest=(7, 6, -1), head=(0, -3, 1), jaw=(8, 0, 0),
                                         handR=b['handR'] + [0.1, 0.06, 0.12], curlR=(34,)))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(12, f - m['motion']['window'][1] - 2), roll=22)
    c.mark(hit0=h0, hit1=h1, cry=max(2, h0 - 14))
    return c


WIDE = {'L': np.array([0.7, 1.58, 0.14]), 'R': np.array([-0.7, 1.56, 0.14])}  # the seize's arms flung wide and high


def corpse_seize(sk, mod):
    """Its heavy blow: both hands brought up before its chest, then flung wide and high as it rears; it lunges, and they close on what
    is before it as the game's sphere goes round; torn back to its chest, worried, and let go."""
    m = GAME['moves']['corpse_seize']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('corpse_seize', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    up = dict(rest, chest=(-4, 0, 0), neck=(-2, 0, 0), head=(-4, 0, 0), jaw=(14, 0, 0), wristL=(-24, 0, 0), wristR=(-24, 0, 0), curlL=(34,), curlR=(36,),
              thumbL=(20,), thumbR=(20,), elbowL=(0.9, -0.4, -0.2), elbowR=(-0.9, -0.4, -0.2))
    c.key(12, ease='out', **armed(mod, sk, up, L=[0.27, 1.2, 0.42], R=[-0.27, 1.18, 0.42]))  # (its painted attack's first frame)
    wide = dict(up, hips=(0.0, 0.0, -0.05), spine=(-4, 0, 0), chest=(-11, 0, 0), neck=(-6, 0, 0), head=(-8, 0, 0), jaw=(30, 0, 0), wristL=(-30, 0, 0), wristR=(-30, 0, 0),
                curlL=(-4,), curlR=(-2,), thumbL=(-8,), thumbR=(-8,), elbowL=(0.6, -0.6, -0.5), elbowR=(-0.6, -0.6, -0.5))
    c.key(h0 - 10, ease='smooth', **armed(mod, sk, wide, **WIDE))
    for fr in range(h0 - 8, h1 + 1):  # the lunge and the seizing: the hands come together across the arc, closing
        go = ease((fr - h0 + 9) / 9.0)
        p = min(1.0, max(0.0, (fr - h0) / (h1 - h0)))
        bear = (hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p) * go  # (the trunk turns after the sphere: + is to its right)
        keys = dict(wide, hips=(0.0, -0.06 * go, -0.05 + 0.13 * go), hips_rot=(0, -0.12 * bear, 0), spine=(-4 + 8 * go, -0.15 * bear, 0), chest=(-11 + 27 * go, -0.3 * bear, 0),
                    neck=(-6 + 6 * go, 0.1 * bear, 0), head=(-8 + 6 * go, 0.2 * bear, 0), jaw=(30 - 6 * go, 0, 0), curlL=(-4 + 74 * ease(p + 0.2),), curlR=(-2 + 74 * ease(p + 0.2),),
                    thumbL=(-8 + 48 * ease(p + 0.2),), thumbR=(-8 + 48 * ease(p + 0.2),), wristL=(-30 + 30 * go, 0, 0), wristR=(-30 + 30 * go, 0, 0),
                    elbowL=(0.8, -0.5, 0.0), elbowR=(-0.8, -0.5, 0.0))
        o = centre(hit, max(fr, h0))
        c.key(fr, ease='linear', **armed(mod, sk, keys, L=WIDE['L'] + (o + [0.13, 0.02, 0.0] - WIDE['L']) * go, R=WIDE['R'] + (o + [-0.13, 0.0, 0.0] - WIDE['R']) * go))
    torn = dict(rest, hips=(0.0, -0.03, 0.06), spine=(3, 0, 0), chest=(5, -4, 0), neck=(0, 0, 0), head=(4, 6, 6), jaw=(20, 0, 0), curlL=(76,), curlR=(78,),
                thumbL=(42,), thumbR=(42,), wristL=(10, 0, 0), wristR=(14, 0, 0), elbowL=(0.8, -0.2, -0.5), elbowR=(-0.8, -0.2, -0.5))
    torn = armed(mod, sk, torn, L=[0.24, 1.14, 0.42], R=[-0.26, 1.08, 0.38])
    c.key(h1 + 9, ease='out', **torn)
    for k, fr in enumerate(range(h1 + 14, h1 + 34, 5)):  # it worries what it holds
        s = 1 if k % 2 else -1
        c.key(fr, ease='smooth', **dict(torn, handL=torn['handL'] + [0.04 * s, 0.03, -0.02], handR=torn['handR'] + [0.04 * s, -0.03, -0.02],
                                         chest=torn['chest'] + [0, 6 * s, 2 * s], head=torn['head'] + [0, -8 * s, 0]))
    c.key(f - 10, ease='smooth', **dict(rest, hips=(0.0, -0.01, 0.02), chest=(3, 0, 0), handL=b['handL'] + [0.0, 0.08, 0.1], handR=b['handR'] + [0.0, 0.06, 0.12], jaw=(10, 0, 0)))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(12, f - m['motion']['window'][1] - 2), roll=30, leave=0.7)
    c.mark(hit0=h0, hit1=h1, cry=max(2, h0 - 10))
    return c


def bent(b):
    """As the fists' blow leaves it and the head's begins, as keyed: bent over what it beat down."""
    return dict(held(b), hips=(0.0, -0.06, 0.06), spine=(8, 0, 0), chest=(18, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), jaw=(12, 0, 0), curlL=(78,), curlR=(80,),
                thumbL=(40,), thumbR=(40,), wristL=(20, 0, 0), wristR=(20, 0, 0), elbowL=(0.8, 0.0, -0.6), elbowR=(-0.8, 0.0, -0.6))


def battered(sk, mod):
    """The same reared, the fists low before it."""
    return armed(mod, sk, bent(mod.base(sk, hang=False)), L=[0.13, 0.98, 0.62], R=[-0.13, 0.96, 0.62])


def corpse_batter(sk, mod):
    """The chain's first: both fists raised high over its head, arched back, and hammered down through the game's sphere."""
    m = GAME['moves']['corpse_batter']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('corpse_batter', f, base=b)
    rest = held(b)
    fists = dict(curlL=(78,), curlR=(80,), thumbL=(40,), thumbR=(40,))
    c.key(0, **rest)
    raised = dict(rest, **fists, chest=(-6, 0, 0), head=(-8, 0, 0), jaw=(16, 0, 0), elbowL=(0.8, -0.2, -0.4), elbowR=(-0.8, -0.2, -0.4))
    c.key(5, ease='smooth', **armed(mod, sk, dict(raised, chest=(-3, 0, 0), head=(-4, 0, 0), jaw=(10, 0, 0)), L=[0.21, 1.38, 0.44], R=[-0.21, 1.36, 0.44]))
    c.key(8, ease='smooth', **armed(mod, sk, dict(raised, chest=(-5, 0, 0), head=(-6, 0, 0), jaw=(13, 0, 0)), L=[0.19, 1.74, 0.38], R=[-0.19, 1.72, 0.38]))  # (up before its face, clear of it)
    c.key(11, ease='smooth', **armed(mod, sk, raised, L=[0.15, 1.95, 0.14], R=[-0.15, 1.93, 0.14]))
    top = dict(raised, hips=(0.0, 0.01, -0.03), spine=(-6, 0, 0), chest=(-13, 0, 0), neck=(-4, 0, 0), head=(-11, 0, 0), jaw=(24, 0, 0), wristL=(-20, 0, 0),
               wristR=(-20, 0, 0), elbowL=(0.9, 0.2, -0.3), elbowR=(-0.9, 0.2, -0.3))
    highL, highR = np.array([0.13, 2.0, 0.02]), np.array([-0.13, 1.98, 0.02])  # (each fist from where it was raised: from one point, the hands crossed)
    SHOULDER = {'L': np.array([0.21, 1.37, 0.06]), 'R': np.array([-0.21, 1.37, 0.06])}  # (about where the reared shoulders are as the fists come down)
    c.key(h0 - 5, ease='smooth', **armed(mod, sk, top, L=highL, R=highR))
    end = battered(sk, mod)
    for fr in range(h0 - 4, h1 + 1):  # down on what is before it by the window's first frame: the fists through the game's sphere
        k = ease((fr - h0 + 5) / 5.0)
        p = min(1.0, max(0.0, (fr - h0) / (h1 - h0)))
        keys = dict(rest, **fists, hips=(0.0, 0.01 - 0.07 * k, -0.03 + 0.09 * k), spine=(-6 + 14 * k, 0, 0), chest=(-13 + 31 * k, 0, 0), neck=(-4 + 8 * k, 0, 0),
                    head=(-11 + 17 * k, 0, 0), jaw=(24 - 12 * k, 0, 0), wristL=(-20 + 40 * k, 0, 0), wristR=(-20 + 40 * k, 0, 0),
                    elbowL=(0.9, 0.2 - 0.2 * k, -0.3 - 0.3 * k), elbowR=(-0.9, 0.2 - 0.2 * k, -0.3 - 0.3 * k))
        o = centre(hit, fr) + [0.0, 0.12 - 0.22 * p, 0.0]
        c.key(fr, ease='linear', **armed(mod, sk, keys, L=arc(highL, o + [0.12, 0, 0], k, SHOULDER['L']), R=arc(highR, o + [-0.12, 0, 0], k, SHOULDER['R'])))
    c.key(f, ease='out', **end)
    w = m['motion']['window']
    gaitkit.stepped(c, mod, w, m['motion']['distance'], 'L', after=max(4, min(12, f - w[1] - 1)), roll=24, leave=0.85)
    c.mark(hit0=h0, hit1=h1, cry=max(2, h0 - 16))
    return c


def corpse_batter_2(sk, mod):
    """The chain's second: it rears its head back from over what it beat down and drives it in, brow first, and reels from it."""
    m = GAME['moves']['corpse_batter_2']
    f, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk, hang=False)
    c = Clip('corpse_batter_2', f, base=b)
    start, keyed = battered(sk, mod), bent(b)
    c.key(0, **start)
    reared = dict(keyed, hips=(0.0, -0.04, 0.06), spine=(2, 0, 0), chest=(6, 0, 0), neck=(-16, 0, 0), head=(-24, 0, 0), jaw=(22, 0, 0))
    c.key(h0 - 6, ease='out', **armed(mod, sk, reared, L=[0.16, 1.02, 0.5], R=[-0.16, 1.0, 0.5]))
    driven = dict(keyed, hips=(0.0, -0.1, 0.16), hips_rot=(10, 0, 0), spine=(14, 0, 0), chest=(22, 0, 0), neck=(-6, 0, 0), head=(16, 0, 0), jaw=(2, 0, 0))
    c.key(h0, ease='in', **armed(mod, sk, driven, L=[0.2, 0.9, 0.62], R=[-0.2, 0.88, 0.62]))
    c.key(h1, ease='linear', **armed(mod, sk, dict(driven, hips=(0.0, -0.11, 0.18), chest=(24, 0, 0), head=(18, 0, 0)), L=[0.2, 0.88, 0.64], R=[-0.2, 0.86, 0.64]))
    dazed = dict(keyed, hips=(0.0, -0.06, 0.1), spine=(12, 2, 0), chest=(18, 3, 2), neck=(4, 0, 0), head=(-4, 4, 8), jaw=(20, 0, 0), curlL=(40,), curlR=(44,))
    c.key(h1 + 8, ease='out', **armed(mod, sk, dazed, L=[0.2, 0.92, 0.48], R=[-0.2, 0.9, 0.48]))  # (it recoils, dazed)
    c.key(h1 + 22, ease='smooth', **dict(held(b), hips=(0.0, -0.02, 0.05), spine=(4, 0, 0), chest=(6, 2, 0), head=(2, 3, 3), jaw=(12, 0, 0),
                                         handL=b['handL'] + [0.0, 0.08, 0.1], handR=b['handR'] + [0.0, 0.06, 0.12]))
    c.key(f, ease='smooth', **held(b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=min(12, f - m['motion']['window'][1] - 2), roll=26, leave=0.6)
    c.mark(hit0=h0, hit1=h1, cry=max(2, h0 - 8))
    return c


def blows():
    return (corpse_claw, corpse_seize, corpse_batter, corpse_batter_2)
