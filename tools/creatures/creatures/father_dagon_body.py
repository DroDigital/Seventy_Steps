"""
Father Dagon's blows of his whole body (their numbers data/bossMovesDream.ts; decided 2026-12-06, docs/CREATURE_REVIEWS.md §11). The
tide: he draws himself up to his height and lets his whole bulk fall forward onto both hands; the flood it throws is the wave, which
leaves on the frame his hands strike the water. The bellow is the tale's "it bowed its hideous head and gave vent to certain measured
sounds": the head bowed, the arms half round before him, the jaw working in a measure through the frames the mind is taken (his head
does not come down within a blade's reach in it: systems/hurt.ts opens nothing). The wade is the tale's dart ("darted like a
stupendous monster of nightmares to the monolith"): gathered down into the flood through its long wind-up, then thrown low and long
through the frames the simulation carries him, the arms out before him, and caught on his hands. The breach: he sinks to his arms and
heaves the whole trunk up out of the flood, the arms flung up and out; the ring is the water he lifts. After each that opens him he
is left bowed over his hands (the stoop).
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import held, reachable
from keykit import Clip

import father_dagon_hands as hands
from father_dagon_blows import ending
from father_dagon_clips import FEET, GAME, U, bowed, forth, legs
from father_dagon_fall import about, arms

TALL = dict(hips=(-0.02 * U, 0.03 * U, -0.03 * U), hips_rot=(-12, -4, -2), spine=(-8, -3, -1), chest=(-13, -5, -2), neck=(-2, 3, 0), head=(2, 5, 0), jaw=(12, 0, 0))  # drawn up to his height and back, turned a little, his weight on one foot (no higher than his legs let him: his heels stay down)


def dagon_tide(sk, mod):
    m = GAME['moves']['dagon_tide']
    f, at = m['frames'], m['wave']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('dagon_tide', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest, **legs(b))
    up = dict(rest, **TALL, curlL=(0,), curlR=(0,), wristL=(-30, 0, 0), wristR=(-30, 0, 0), elbowL=(0.9, -0.2, -0.3), elbowR=(-0.9, -0.2, -0.3))
    c.key(at - 26, ease='smooth', **arms(sk, mod, up, (0.6, 1.18, 0.22), (-0.56, 1.4, 0.14)))  # drawn up to his height, the arms lifted wide, the right the higher
    top = dict(up, hips=(0.02 * U, 0.035 * U, -0.04 * U), hips_rot=(-13, 3, 2), spine=(-9, 2, 1), chest=(-15, 4, 2), head=(-2, -4, 0), jaw=(18, 0, 0), curlL=(-6,), curlR=(-6,))
    c.key(at - 11, ease='smooth', **arms(sk, mod, top, (0.62, 1.5, 0.1), (-0.6, 1.44, 0.04)))  # and swayed over, the left coming up to it: held there a breath
    down = bowed(sk, mod, b, 0.6)
    c.key(at, ease='in', **{k: v for k, v in down.items() if k not in ('handL', 'wristL', 'curlL', 'thumbL', 'elbowL')})  # his bulk let fall onto both hands: the flood leaves him
    c.key(at + 2, ease='in', **{k: v for k, v in down.items() if k in ('handL', 'wristL', 'curlL', 'thumbL', 'elbowL')})  # (the right hand first, the left on it)
    c.key(at + 6, ease='out', **bowed(sk, mod, b, 1.0))
    c.mark(cast=at, cry=at - 24)
    return ending(c, sk, mod, b, f, at + 16, 0.3)


def dagon_bellow(sk, mod):
    m = GAME['moves']['dagon_bellow']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('dagon_bellow', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest, **legs(b))
    drawn = dict(rest, hips=(0.0, 0.03 * U, -0.02 * U), spine=(-4, 0, 0), chest=(-8, 0, 0), neck=(-2, 0, 0), head=(-4, 0, 0), jaw=(2, 0, 0), elbowL=(0.9, -0.2, 0.1),
                 elbowR=(-0.9, -0.2, 0.1), curlL=(12,), curlR=(12,))
    drawn = dict(drawn, hips=(-0.02 * U, 0.025 * U, -0.03 * U), hips_rot=(-3, -3, -1), chest=(-9, -5, -2), head=(-7, 6, 0))
    c.key(s0 - 16, ease='smooth', **arms(sk, mod, drawn, (0.58, 0.7, 0.26), (-0.6, 0.86, 0.2), hands.inward))  # the breath drawn, the arms coming up, the head thrown back and aside
    bow = dict(rest, hips=(0.0, -0.05 * U, -0.02 * U), hips_rot=(8, 0, 0), spine=(6, 0, 0), chest=(8, 0, 0), neck=(6, 0, 0), head=(8, 0, 0), elbowL=(0.9, -0.2, 0.2),
               elbowR=(-0.9, -0.2, 0.2), wristL=(0, 0, -20), wristR=(0, 0, 20), curlL=(10,), curlR=(10,))
    bow = about(sk, mod, bow, 0.36, 0.84, 0.6)  # the head bowed (his neck is thrown forward as he was made: a little more), the arms half round before him as about the stone
    beats = np.linspace(s0, s1, 5)  # the measured sounds: the jaw opened on each, and half shut between
    c.key(s0 - 4, ease='smooth', **dict(bow, jaw=(4, 0, 0)))
    for i, t in enumerate(beats):  # (each sound goes through the whole of him: thrown down and forward into it, the breast and the head swung to one side and then the other, the arm of that side thrust out with it; between two he is drawn back up and through his middle)
        loud = 1.0 if i % 2 == 0 else 0.0
        way = (1.0, 0.0, -1.0, 0.0, 1.0)[i]
        sound = dict(bow, jaw=(30 if loud else 8, 0, 0), head=(11 - 9 * loud, 11 * way, 3 * way), neck=(7 - 5 * loud, 5 * way, 0), chest=(5 + 8 * loud, 9 * way, -4 * way),
                     spine=(5 + 2 * loud, 4 * way, -2 * way), hips_rot=(7 + 3 * loud, 4 * way, 2 * way), hips=(0.035 * U * way, -(0.04 + 0.035 * loud) * U, (-0.02 + 0.03 * loud) * U),
                     curlL=(10 - 14 * loud,), curlR=(10 - 14 * loud,))
        left = (0.56 + 0.07 * loud * max(way, 0.0), 0.8 + 0.09 * loud * max(way, 0.0), 0.6 + 0.07 * loud)
        right = (-0.58 - 0.07 * loud * max(-way, 0.0), 0.86 + 0.09 * loud * max(-way, 0.0), 0.58 + 0.07 * loud)
        c.key(int(round(t)), ease='smooth', **arms(sk, mod, sound, left, right, hands.inward))
    c.key(s1 + 10, ease='smooth', **dict(bow, jaw=(6, 0, 0)))
    c.key(f, ease='smooth', **rest, **legs(b))
    for a in FEET:
        c.plant(a, 0, f)
    c.mark(cry=s0)
    return c.layer(reachable(mod, sk))


def dagon_wade(sk, mod):
    m = GAME['moves']['dagon_wade']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('dagon_wade', f, base=b)
    rest = dict(held(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(0, **rest)
    low = dict(bowed(sk, mod, b, 0.2), neck=(-10, 0, 0), head=(-24, 0, 0), jaw=(5, 0, 0))  # gathered down into the flood as a frog sits, the face kept on you
    c.key(10, ease='in', **forth(sk, mod, b))
    c.key(w0 - 16, ease='out', **low)
    c.key(w0 - 2, ease='smooth', **dict(low, hips=np.asarray(low['hips']) + [0.0, -0.02 * U, -0.03 * U], jaw=(12, 0, 0)))
    dart = dict(rest, hips=(0.0, -0.17 * U, 0.2 * U), hips_rot=(40, 0, 0), spine=(12, 0, 0), chest=(12, 0, 0), neck=(-12, 0, 0), head=(-26, 0, 0), jaw=(16, 0, 0),
                curlL=(0,), curlR=(0,), wristL=(-20, 0, 0), wristR=(-20, 0, 0), elbowL=(0.9, 0.3, -0.2), elbowR=(-0.9, 0.3, -0.2))
    dart = arms(sk, mod, dict(dart, hips_rot=(40, 4, 2), chest=(12, 5, 2)), (0.64, 0.58, 1.12), (-0.58, 0.86, 1.02), hands.reaching)  # (the left arm low and leading, the right over it)
    c.key(h0, ease='in', **dart)  # thrown low and long, the arms out before him
    c.key(h1 - 4, ease='linear', **dict(dart, hips=(0.0, -0.2 * U, 0.22 * U)))
    down = bowed(sk, mod, b, 0.2)
    c.key(h1 + 8, ease='smooth', **down)  # caught on his hands
    c.key(f - 18, ease='smooth', **down)
    c.key(f - 8, ease='in', **forth(sk, mod, b))
    c.key(f, ease='out', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.16 * U, after=16, leave=0.2)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 2)
    return c.layer(reachable(mod, sk))


def dagon_breach(sk, mod):
    m = GAME['moves']['dagon_breach']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('dagon_breach', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest, **legs(b))
    sunk = bowed(sk, mod, b, 1.0)
    c.key(10, ease='in', **forth(sk, mod, b))
    c.key(h0 - 20, ease='out', **sunk)  # sunk to his arms in the flood
    c.key(h0 - 8, ease='smooth', **dict(sunk, hips=np.asarray(sunk['hips']) + [0.0, -0.02 * U, 0.0]))
    up = dict(rest, **TALL, curlL=(0,), curlR=(0,), wristL=(-10, 0, 0), wristR=(-10, 0, 0), elbowL=(0.9, -0.3, -0.3), elbowR=(-0.9, -0.3, -0.3))
    up['head'], up['jaw'] = (-10, 0, 0), (22, 0, 0)
    flung = arms(sk, mod, up, (0.66, 1.3, 0.2), (-0.6, 1.1, 0.22))
    lift = arms(sk, mod, dict(sunk, hips=np.asarray(sunk['hips']) + [0.0, 0.07 * U, 0.0]), (0.6, 0.42, 0.5), (-0.56, 0.3, 0.52), hands.hung)
    c.key(h0 - 4, ease='in', **{k: lift[k] for k in ('handL', 'handR', 'wristL', 'wristR')})  # (the hands torn out of the flood first, the left before the right)
    c.key(h0, ease='linear', **{k: flung[k] for k in ('handL', 'handR', 'wristL', 'wristR')})
    c.key(h0, ease='in', **{k: v for k, v in flung.items() if k not in ('handL', 'handR', 'wristL', 'wristR')})  # heaved up out of it, the arms flung up and out, the left first
    high = dict(up, hips=(0.02 * U, 0.035 * U, -0.04 * U), hips_rot=(-13, 4, 2), spine=(-9, 3, 1), chest=(-15, 5, 2), head=(-13, -6, 0), jaw=(26, 0, 0), curlL=(-6,), curlR=(-6,))
    c.key(h1, ease='out', **arms(sk, mod, high, (0.74, 1.5, 0.04), (-0.76, 1.42, 0.1)))
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return ending(c, sk, mod, b, f, h1 + 20)


def blows():
    return (dagon_tide, dagon_bellow, dagon_wade, dagon_breach)
