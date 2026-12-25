"""
Ephraim Waite's blows of the will (their numbers data/bossMovesFirst.ts; his table docs/CREATURE_REVIEWS.md §13, decided 2026-12-07):
each on its move's frames, and where one wounds, the hand that strikes inside the game's hit sphere on every frame the simulation opens
it (check.py). The stare: "Ephraim's soul glaring out of that she-devil's eyes": she stands still, the chin down, the eyes left up under
the brow. The storm: "She professed to be able to raise thunderstorms"; "certain motions of her right hand": the right hand raised over
her head and worked, and brought down as the lightning comes in at the windows (its marks are the simulation's). The hold: the right
hand reached out and closed on the shoulder, and held. The drawing: the right hand raised before her and its fingers drawing in, the
eyes fixed; its end the shudder through her that throws off what came near (the burst). The knocking and clawing is ephraim_waite_knock.py.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, reachable
from keykit import Clip

from ephraim_waite_clips import FEET, GAME


def carried(b):
    return dict(held(b))


def towards(hit, f, back):
    """The hit sphere's centre on frame f, brought `back` metres nearer her across the ground (a small body reaches its near side)."""
    c = centre(hit, f)
    flat = np.array([c[0], 0.0, c[2]])
    d = np.linalg.norm(flat)
    return c - flat / max(d, 1e-6) * back


LEG = 0.72  # her thigh and shin in a line (ephraim_waite.J)


def settled(keys):
    """`keys` with the hips let down as far as their lean ahead asks, so the feet left behind keep the ground (her legs are short)."""
    h = np.asarray(keys.get('hips', (0.0, 0.0, 0.0)), float)
    lean = float(np.hypot(h[0], h[2]))
    drop = LEG - np.sqrt(max(LEG * LEG - lean * lean, 0.0)) + 0.012 * (lean > 0.02)
    return dict(keys, hips=(h[0], min(h[1], -drop), h[2]))


def planted(c, f):
    for a in FEET:
        c.plant(a, 0, f)


def ephraim_stare(sk, mod):
    m = GAME['moves']['ephraim_stare']
    f, (s0, s1) = m['frames'], m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('ephraim_stare', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    glare = dict(rest, hips=(0.0, -0.005, 0.01), hips_rot=(2, 0, 0), spine=(1, 0, 0), chest=(2, 0, 0), neck=(4, 0, 0), head=(9, 0, 0), jaw=(0, 0, 0),
                 curlL=(60,), curlR=(60,), thumbL=(30,), thumbR=(30,))
    c.key(s0 - 6, ease='smooth', **glare)  # still, the chin down: the eyes left looking up out from under the brow
    for at in range(s0, s1 + 1, 10):  # held, rigid, the hands closing slowly
        c.key(at, ease='smooth', **dict(glare, head=(9 + 0.04 * (at - s0), 0, 0), curlL=(60 + (at - s0) * 0.6,), curlR=(60 + (at - s0) * 0.6,)))
    c.key(s1 + 14, ease='smooth', **dict(rest, head=(2, 0, 0)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=s0)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def ephraim_storm(sk, mod):
    m = GAME['moves']['ephraim_storm']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('ephraim_storm', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    up = dict(rest, hips=(0.0, 0.0, -0.01), hips_rot=(-2, 0, 0), spine=(-2, 0, 0), chest=(-4, -6, 0), neck=(-2, 3, 0), head=(-4, 3, 0),
              curlR=(10,), thumbR=(4,), wristR=(-30, 0, 0), elbowR=(-0.4, -0.2, 0.9), curlL=(70,))
    y, z = (1.78, 0.12) if mod.STAGE[0] == 0 else (1.68, 0.24)  # (in his stoop the shoulder is lower and forward: the hand raised from it)
    raised = place(mod, sk, up, 'R', 'palmR', [-0.16, y, z])
    c.key(12, ease='smooth', **raised)  # the right hand raised over her head
    for k, fr in enumerate(range(16, at - 3, 4)):  # and worked: "certain motions of her right hand"
        w = sin(tau * k / 3.0)
        c.key(fr, ease='smooth', **dict(place(mod, sk, up, 'R', 'palmR', [-0.16 + 0.05 * w, y - 0.01 + 0.02 * abs(w), z + 0.03 * w]),
                                        curlR=(10 + 30 * abs(w),), wristR=(-30 + 14 * w, 0, 8 * w)))
    thrown = dict(rest, hips=(0.0, -0.02, 0.03), hips_rot=(4, 0, 0), spine=(3, 0, 0), chest=(6, 4, 0), neck=(2, -2, 0), head=(4, -2, 0),
                  curlR=(4,), thumbR=(0,), wristR=(-10, 0, 0), elbowR=(-0.6, -0.3, 0.6), curlL=(80,))
    thrown = place(mod, sk, thrown, 'R', 'palmR', [-0.24, 1.32, 0.48])
    c.key(at, ease='snap', **thrown)  # brought down at what she looks at: the storm comes in
    c.key(at + 22, ease='smooth', **dict(thrown, head=(5, -2, 0)))
    c.key(f - 16, ease='smooth', **dict(rest, chest=(-1, 0, 0), curlR=(40,)))
    c.key(f, ease='smooth', **rest)
    c.mark(cast=at, cry=at - 8)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def ephraim_hold(sk, mod):
    m = GAME['moves']['ephraim_hold']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('ephraim_hold', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    open_ = dict(rest, hips_rot=(0, -6, 0), spine=(0, -4, 0), chest=(-2, -10, 0), neck=(0, 5, 0), head=(2, 7, 0), curlR=(8,), thumbR=(4,),
                 wristR=(-10, 0, 10), elbowR=(-0.5, -0.7, 0.2))
    start = place(mod, sk, open_, 'R', 'palmR', [-0.3, 1.22, 0.34])
    c.key(h0 - 12, ease='smooth', **start)  # the right hand lifted open before her right shoulder
    prev = start
    for fr in range(h0 - 6, h1 + 1):
        go = ease((fr - h0 + 6) / (h1 - h0 + 6))
        turn = -10 + 34 * go
        keys = dict(rest, hips=(0.0, -0.02 * go, 0.04 * go), hips_rot=(6 * go, turn * 0.4, 0), spine=(4 * go, turn * 0.3, 0), chest=(-2 + 8 * go, turn * 0.6, 0),
                    neck=(0, -turn * 0.4, 0), head=(2 + 2 * go, -turn * 0.5, 0), curlR=(8 + 50 * max(0.0, (fr - h1 + 3) / 3),), thumbR=(4,),
                    wristR=(-10, 0, 10 - 10 * go), elbowR=(-0.5, -0.7, 0.2))
        target = towards(hit, h0, 0.48) if fr < h0 else towards(hit, fr, 0.48)
        if fr < h0:
            target = np.array([-0.3, 1.22, 0.34]) + (target - [-0.3, 1.22, 0.34]) * ease((fr - h0 + 6) / 6)
        prev = settled(place(mod, sk, keys, 'R', 'palmR', target, lean=0.28, within=0.05))
        prev['handL'] = np.asarray(keys['handL'], float) + np.asarray(prev['hips'], float) - np.asarray(keys['hips'], float)  # (carried with the lean)
        c.key(fr, ease='linear', **prev)
    grip = dict(prev, curlR=(70,), thumbR=(50,))
    c.key(h1 + 3, ease='snap', **grip)  # closed on the shoulder
    c.key(h1 + 22, ease='smooth', **grip)  # and held
    c.key(h1 + 36, ease='smooth', **dict(rest, curlR=(20,), handR=np.asarray(b['handR']) + [0.0, 0.08, 0.12]))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=12, roll=16, leave=0.3)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return c.layer(reachable(mod, sk))


def drawn_end(mod, sk, b):
    """Where the drawing ends and its burst begins: the right hand drawn back to her breast, closed, the eyes still fixed."""
    keys = dict(carried(b), chest=(2, 0, 0), neck=(2, 0, 0), head=(6, 0, 0), curlR=(80,), thumbR=(50,), wristR=(-30, 0, 0), elbowR=(-0.5, -0.6, 0.4))
    return place(mod, sk, keys, 'R', 'palmR', [-0.1, 1.16, 0.3])


def ephraim_drawn(sk, mod):
    m = GAME['moves']['ephraim_drawn']
    f, (p0, p1) = m['frames'], m['pull']['window']
    b = mod.base(sk, hang=False)
    c = Clip('ephraim_drawn', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    reach = dict(rest, chest=(-2, -4, 0), neck=(2, 2, 0), head=(7, 2, 0), curlR=(6,), thumbR=(4,), wristR=(-40, 0, 0), elbowR=(-0.4, -0.6, 0.4), curlL=(70,))
    c.key(p0 - 4, ease='smooth', **place(mod, sk, reach, 'R', 'palmR', [-0.16, 1.4, 0.44]))  # the right hand raised before her, open at what she draws
    for k, fr in enumerate(range(p0 + 4, p1 - 7, 8)):  # its fingers drawing in, over and over, the hand turning slow circles
        a = tau * k / 4.0
        at = [-0.16 + 0.05 * np.cos(a), 1.4 + 0.04 * np.sin(a), 0.44 - 0.015 * k]
        c.key(fr, ease='smooth', **dict(place(mod, sk, reach, 'R', 'palmR', at), curlR=(10 + 45 * (k % 2),), thumbR=(4 + 20 * (k % 2),)))
    c.key(f, ease='smooth', **drawn_end(mod, sk, b))
    c.mark(cast=p0)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def ephraim_drawn_out(sk, mod):
    m = GAME['moves']['ephraim_drawn_out']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('ephraim_drawn_out', f, base=b)
    rest = carried(b)
    c.key(0, **drawn_end(mod, sk, b))
    gather = dict(rest, hips=(0.0, -0.03, 0.0), hips_rot=(6, 0, 0), spine=(6, 0, 0), chest=(10, 0, 0), neck=(6, 0, 0), head=(10, 0, 0), jaw=(4, 0, 0),
                  curlL=(90,), curlR=(90,), thumbL=(60,), thumbR=(60,), elbowL=(0.7, -0.5, 0.3), elbowR=(-0.7, -0.5, 0.3))
    gather = place(mod, sk, gather, 'L', 'palmL', [0.16, 1.04, 0.31])
    c.key(h0 - 6, ease='smooth', **place(mod, sk, gather, 'R', 'palmR', [-0.16, 1.04, 0.31]))  # drawn in on herself
    flung = dict(rest, hips=(0.0, 0.01, -0.02), hips_rot=(-4, 0, 0), spine=(-5, 0, 0), chest=(-12, 0, 0), neck=(-6, 0, 0), head=(-16, 0, 0), jaw=(18, 0, 0),
                 curlL=(0,), curlR=(0,), thumbL=(0,), thumbR=(0,), wristL=(0, 0, 20), wristR=(0, 0, -20), elbowL=(0.6, -0.7, 0.15), elbowR=(-0.6, -0.7, 0.15))
    flung = place(mod, sk, flung, 'L', 'palmL', [0.55, 1.14, 0.14])
    flung = place(mod, sk, flung, 'R', 'palmR', [-0.55, 1.14, 0.14])
    c.key(h0, ease='out', **flung)  # the shudder thrown out of her
    for k, fr in enumerate(range(h0 + 2, h1 + 1, 2)):
        c.key(fr, ease='smooth', **dict(flung, chest=(-12 + 3 * (k % 2), 2 - 4 * (k % 2), 0), head=(-16 + 4 * (k % 2), 3 - 6 * (k % 2), 0)))
    c.key(h1 + 16, ease='smooth', **dict(rest, chest=(4, 0, 0), head=(6, 0, 0), curlL=(50,), curlR=(50,)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0)
    planted(c, f)
    return c.layer(reachable(mod, sk))


def blows():
    import ephraim_waite_knock as knock
    return (ephraim_stare, ephraim_storm, ephraim_hold, ephraim_drawn, ephraim_drawn_out, *knock.blows())
