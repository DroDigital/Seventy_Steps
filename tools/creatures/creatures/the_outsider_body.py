"""
The Outsider's blows of its whole body (their numbers data/bossMovesFirst.ts; its table docs/CREATURE_REVIEWS.md §4). The shriek is a
showing, not its voice ("I did not shriek, but all the fiendish ghouls that ride the night-wind shrieked for me", "The Outsider"; the
revellers screamed and swooned at the sight): it straightens out of its stoop, lifts its face into the light and spreads its arms, and
holds so while the screams run about it; then sinks back. The topple: it sways back on a hollow breath, then falls forward onto its
paws and knees, and gets up again ("a backward stumble", its staggers). The stumble: a headlong stagger across the hall, each step a fall
caught, pitched forward with its paws out before it; caught at the end of it, then up.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import biped_gait as gaitkit
from biped_blow import held, place, reachable, rested, uncarried
from keykit import Clip

from the_outsider_clips import GAME


def carried(b):
    return dict(held(b))


def legs(b):
    return dict(footL=np.asarray(b['footL']), footR=np.asarray(b['footR']), footL_rot=b['footL_rot'], footR_rot=b['footR_rot'], kneeL=b['kneeL'], kneeR=b['kneeR'],
                toeL=(0,), toeR=(0,))


def outsider_shriek(sk, mod):
    m = GAME['moves']['outsider_shriek']
    f = m['frames']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('outsider_shriek', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    shown = uncarried(mod, dict(rest, curlL=(16,), curlR=(16,), thumbL=(10,), thumbR=(10,), wristL=(0, 0, -20), wristR=(0, 0, 20),
                                elbowL=(0.6, 0.2, -0.8), elbowR=(-0.6, 0.2, -0.8)), share=0.9)
    shown['head'] = np.asarray(shown['head'], float) + [-14, 0, 0]  # the face lifted into the light
    shown['jaw'] = (14, 0, 0)
    for s, x in (('L', 0.62), ('R', -0.62)):  # the arms spread wide at its sides, the paws open
        shown['hand' + s] = np.array([x, 1.36, 0.16])
    shown = place(mod, sk, shown, 'L', 'palmL', [0.62, 1.36, 0.16])
    shown = place(mod, sk, shown, 'R', 'palmR', [-0.62, 1.36, 0.16])
    c.key(s0 - 8, ease='smooth', **dict(shown, head=np.asarray(shown['head']) + [6, 0, 0], jaw=(6, 0, 0)))
    c.key(s0, ease='out', **shown)  # shown
    c.key(s1, ease='smooth', **dict(shown, head=np.asarray(shown['head']) + [-3, 3, 0], chest=np.asarray(shown['chest'], float) + [-2, 0, 0]))

    def breath(fr, ch):  # held, the hollow breath drawing in it
        if s0 <= fr <= s1:
            ch.add('chest', (-2.5 * max(0.0, sin(tau * (fr - s0) / 24.0)), 0.0, 0.0))
    c.layer(breath)
    c.key(s1 + 22, ease='smooth', **dict(rest, hips=(0.0, -0.01, 0.0), chest=(3, 0, 0)))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=s0)
    return c.layer(reachable(mod, sk))


def outsider_topple(sk, mod):
    m = GAME['moves']['outsider_topple']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    fl, fr = np.asarray(b['footL']), np.asarray(b['footR'])
    c = Clip('outsider_topple', f, base=b)
    rest = carried(b)
    c.key(0, **rest, **legs(b))
    back = dict(rest, hips=(0.0, 0.0, -0.06), hips_rot=(-6, 0, 0), spine=(-6, 0, 0), chest=(-12, 0, 0), neck=(-4, 0, 0), head=(-8, 0, 0), jaw=(16, 0, 0),
                handL=b['handL'] + [0.08, 0.14, -0.06], handR=b['handR'] + [-0.08, 0.14, -0.06], curlL=(20,), curlR=(20,))
    c.key(h0 - 20, ease='smooth', **back)  # it sways back, drawing its hollow breath
    c.key(h0 - 12, ease='smooth', **dict(back, hips=(0.0, 0.0, -0.07), chest=(-14, 0, 0), jaw=(20, 0, 0)))
    c.key(h0 - 9, ease='linear', **legs(b))
    down = dict(rest, hips=(0.0, -0.46, 0.26), hips_rot=(34, 0, 0), spine=(10, 0, 0), chest=(14, 0, 0), neck=(-6, 0, 0), head=(-30, 0, 0), jaw=(8, 0, 0),
                curlL=(30,), curlR=(30,), thumbL=(14,), thumbR=(14,), wristL=(-50, 0, 0), wristR=(-50, 0, 0), elbowL=(0.8, 0.4, -0.4), elbowR=(-0.8, 0.4, -0.4),
                footL=fl + [0.0, 0.04, -0.3], footR=fr + [0.0, 0.04, -0.3], footL_rot=(66, b['footL_rot'][1], 0), footR_rot=(66, b['footR_rot'][1], 0),
                kneeL=(0.2, -0.2, 1.0), kneeR=(-0.2, -0.2, 1.0), toeL=(40,), toeR=(40,))
    down = place(mod, sk, down, 'L', 'palmL', [0.22, 0.05, 0.98], lean=0.4, within=0.05)
    down = place(mod, sk, down, 'R', 'palmR', [-0.22, 0.05, 0.98])
    down = rested(mod, sk, b, down)
    c.key(h0, ease='in', **down)  # falls forward onto its paws and its knees
    c.key(h0 + 3, ease='out', **dict(down, hips=np.asarray(down['hips']) + [0.0, -0.02, 0.0], head=(-26, 0, 0)))
    c.key(h1 + 16, ease='smooth', **dict(down, head=(-22, 6, 0)))  # and stays down a breath
    up = dict(down, hips=np.asarray(down['hips']) + [0.0, 0.22, -0.2], hips_rot=(18, 0, 0), chest=(10, 0, 0), head=(-10, 0, 0),
              handL=b['handL'] + [0.04, 0.1, 0.2], handR=b['handR'] + [-0.04, 0.1, 0.2], wristL=(0, 0, 0), wristR=(0, 0, 0), elbowL=b['elbowL'], elbowR=b['elbowR'],
              footL=fl + [0.0, 0.02, -0.12], footR=fr + [0.0, 0.02, -0.12], footL_rot=(30, b['footL_rot'][1], 0), footR_rot=(30, b['footR_rot'][1], 0), toeL=(20,), toeR=(20,))
    c.key(f - 22, ease='smooth', **up)
    c.key(f - 8, ease='smooth', **dict(rest, hips=(0.0, -0.04, 0.0), chest=(4, 0, 0)), **legs(b))
    c.key(f, ease='smooth', **rest, **legs(b))
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, h0 - 9)
        c.plant(a, f - 8, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 20)
    return c.layer(reachable(mod, sk))


STUMBLE = {'L': gaitkit.Foot(0.75, 0.32, lift=0.12, strike=6, push=30, flat=0.1, rise=0.5, yaw=-5),
           'R': gaitkit.Foot(0.25, 0.32, lift=0.12, strike=6, push=30, flat=0.1, rise=0.5, yaw=-8)}  # (each at the middle of its stance or swing as the carry begins)


def outsider_stumble(sk, mod):
    m = GAME['moves']['outsider_stumble']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('outsider_stumble', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    lean = dict(rest, hips=(0.0, -0.08, 0.04), hips_rot=(16, 0, 0), spine=(6, 0, 0), chest=(10, 0, 0), head=(-24, 0, 0), jaw=(10, 0, 0), curlL=(24,), curlR=(24,),
                wristL=(0, 0, -10), wristR=(0, 0, 10), elbowL=(0.8, -0.3, -0.3), elbowR=(-0.8, -0.3, -0.3))
    lean = place(mod, sk, lean, 'R', 'palmR', [-0.18, 1.06, 0.5])
    lean = place(mod, sk, lean, 'L', 'palmL', [0.18, 1.06, 0.5])
    c.key(w0 - 10, ease='smooth', **dict(rest, hips=(0.0, -0.06, -0.04), chest=(-2, 0, 0), head=(-8, 0, 0)))  # it gathers itself
    c.key(w0, ease='in', **lean)  # and goes, pitched forward, the paws out before it
    c.key(w1, ease='linear', **dict(lean, hips_rot=(20, 0, 0), head=(-26, 0, 0)))
    cycles, span = 2, w1 - w0
    stride = m['motion']['distance'] / cycles
    work = {s: gaitkit.Footwork(mod.J, s, b['foot' + s]) for s in 'LR'}

    def run(fr, ch):  # its feet through the carry: two strides of three metres, as the simulation carries it (no print fixed: the ground runs under it)
        if not w0 < fr < w1:
            return
        u = (fr - w0) / span * cycles
        k = min(1.0, (fr - w0) / 4, (w1 - fr) / 4)
        for s, foot in STUMBLE.items():
            ankle, rot, bend, _ = work[s].at(u % 1.0, foot, stride)
            home = np.asarray(b['foot' + s], float)
            ch['foot' + s] = home + (ankle - home) * k
            ch['foot' + s + '_rot'] = tuple(np.asarray(b['foot' + s + '_rot'], float) + (np.asarray(rot) - np.asarray(b['foot' + s + '_rot'], float)) * k)
            ch['toe' + s] = (bend * k,)
        ch.add('hips', (0.0, 0.03 * sin(tau * u * 2), 0.0))
        ch.add('hips_rot', (0.0, 0.0, 4.0 * sin(tau * u)))
    c.layer(run)
    caught = dict(lean, hips=(0.0, -0.14, 0.06), hips_rot=(24, 0, 0), chest=(14, 0, 0), head=(-20, 0, 0), curlL=(40,), curlR=(40,),
                  handL=np.asarray(lean['handL']) + [0.04, -0.04, 0.08], handR=np.asarray(lean['handR']) + [-0.04, -0.04, 0.08])  # (the paws out before
    # the chest as it is caught, not under it)
    c.key(w1 + 6, ease='out', **caught)  # caught at the end of it, all but down
    c.key(w1 + 26, ease='smooth', **dict(caught, hips=(0.0, -0.1, 0.04), hips_rot=(14, 0, 0), chest=(8, 0, 0)))
    c.key(f - 14, ease='smooth', **dict(rest, hips=(0.0, -0.04, 0.02), handL=b['handL'] + [0.04, 0.08, 0.1], handR=b['handR'] + [-0.04, 0.08, 0.1]))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, w0)
        c.plant(a, w1, f)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 6)
    return c.layer(reachable(mod, sk))


def blows():
    return (outsider_shriek, outsider_topple, outsider_stumble)
