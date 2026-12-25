"""
The being of Ib's blows (docs/creature_models/being_of_ib.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held inside
the game's hit sphere on every frame the simulation opens it (check.py). The tale gives the "pouting, flabby lips", the flesh "soft as
jelly", the "golden platters" with their "uncouth flames" and the green mist its kind came down with "one night"; the sheet gives the
rest: the head thrust out and the lips closing on you; the platter raised over the brow, as to Bokrug, and brought down flat; the soft
body let fall on you across three metres; the flame tipped out of the dish; the mist breathed from a breast that empties. It makes no
sound in any of them. Its dance is being_of_ib_dance.py. All of the staging is invented to fit (the sheet lists it).
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip

import being_of_ib_jelly as jelly
from being_of_ib_kit import (IN_BELLY, MOVES, alive, begin, between, bring, bring_out, bump, burning, carried, ears, end, pressed, put, rest, rolled, smooth, stand,
                             stow,                             travel)

LEFT_SIDE = dict(plate=np.array([0.37, 0.935, 0.345]), plate_rot=(0, 26, 0), pressL=(10,))  # the platter borne in the left paw alone, at its side


def ib_lips(sk, mod):
    """The platter is swung aside in the left paw; the head sinks back between the shoulders with the lips drawn in tight (the tell), and
    is thrust out on a neck that stretches; the lips swell out and open on you, close, and hang on a moment; they come away, and the head
    sways home with its face still working."""
    m = MOVES['ib_lips']
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    c = Clip('ib_lips', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, r)
    right = dict(gripR=(0.0,), handR=(-0.60, 0.90, -0.10), wristR=(-24.0, -52.0, 0.0), curlR=(-8,), spreadR=(14,), elbowR=(-0.80, -0.25, -0.60))
    tight = dict(lipU_at=(0.0, -0.007, -0.016), lipD_at=(0.0, 0.007, -0.014), jaw=(-3, 0, 0), morph_pout=(0.0,))
    back = dict(r, **LEFT_SIDE, **right, **tight, hips=(0.0, -0.075, -0.095), hips_rot=(-5, -5, 0), spine=(-8, -3, 0), chest=(-9, -3, 0), neck=(-9, 0, 0),
                head=(13, 9, -5), neck_at=(0.0, 0.008, -0.045), head_at=(0.0, 0.006, -0.045), morph_bulge=(0.5,), morph_full=(0.7,), scapL=(0, 0, 9),
                scapR=(0, 0, -9), **ears(38, -6))
    c.key(5, ease='smooth', handR=(-0.56, 0.96, 0.20), wristR=(0.0, 0.0, 0.0), gripR=(0.35,), elbowR=(-0.80, -0.45, -0.40))
    put(c, 11, 'smooth', 0.5, **back)
    put(c, 19, 'smooth', 0.0, **dict(back, hips=(0.0, -0.090, -0.115), head=(16, 9, -7), neck_at=(0.0, 0.010, -0.058), morph_bulge=(0.8,), morph_full=(0.9,)))
    out = dict(r, **LEFT_SIDE, **right, hips_rot=(8, -3, 0), spine=(4, -2, 0), chest=(1, -2, 0), neck=(3, 0, 0), neck_at=(0.0, 0.020, 0.090),
               head_at=(0.0, 0.015, 0.055), morph_bulge=(0.6,), scapL=(0, -8, 4), scapR=(0, 8, -4), **ears(30, 0))
    out['handR'] = np.array([-0.64, 0.98, -0.06])
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / (h1 - h0)
        open_ = sin(pi * min(1.0, p / 0.55))  # opened on the way in, shut again half way through
        keys = dict(out, hips=(0.0, -0.040, 0.14), head=(-15 + 4 * p, 4, 2 - 4 * p), jaw=(3 + 15 * open_, 0, 0), lipU=(-16 * open_ + 6 * p, 0, 0),
                    lipD=(14 * open_ - 5 * p, 0, 0), lipU_at=(0.0, 0.006 * open_, 0.030 + 0.018 * p), lipD_at=(0.0, -0.008 * open_, 0.030 + 0.020 * p),
                    morph_pout=(min(1.0, 0.7 + 0.5 * p),))
        z = 0.70 + 0.10 * smooth(p / 0.5) - 0.02 * p
        c.key(fr, ease='in' if fr == h0 else 'linear', **bring(mod, sk, keys, 'lips', (0.0, 1.315, z), most=0.22, rise=0.6))
        last = keys
    hang = dict(last, hips_rot=(9, -3, 1), neck=(5, 0, -3), head=(-12, 2, -7), jaw=(-2, 0, 0), lipU=(4, 0, 3), lipD=(-6, 0, -3),
                lipU_at=(0.0, -0.004, 0.050), lipD_at=(0.0, 0.004, 0.052), morph_pout=(1.0,), morph_empty=(0.3,))
    put(c, h1 + 4, 'smooth', 0.3, **hang)
    away = dict(r, plate=(0.24, 0.94, 0.42), plate_rot=(0, 26, 3), gripR=(0.15,), handR=(-0.44, 0.96, 0.16), wristR=(4, 20, 0), curlR=(6,), elbowR=(-0.7, -0.5, -0.5),
                hips=(0.0, -0.035, -0.030), hips_rot=(-2, -2, -1), spine=(-4, 0, 2), chest=(-4, 0, 2), neck=(-3, 0, 3), head=(6, -5, 6), neck_at=(0.0, 0.0, -0.012),
                lipU_at=(0.0, 0.004, 0.018), lipD_at=(0.0, -0.006, 0.020), jaw=(6, 0, 0), lipU=(-6, 0, 0), lipD=(9, 0, 0), morph_pout=(0.8,), **ears(-8, 4))
    put(c, h1 + 12, 'smooth', 0.5, **away)
    end(c, r)
    c.layer(alive(n, 1.0, 0.3, lips=0.6))
    c.layer(burning(c, m['motion']))
    c.layer(jelly.Jelly([(18, -0.3, 0.0), (25, 0.7, 0.2), (h1 + 6, -0.6, -0.4)]).layer(n))
    travel(c, mod, m['motion']['window'], m['motion']['distance'], {'L': [(15, 24, 0.075, 0.13), (36, 45, 0.045, 0.0)], 'R': [(22, 33, 0.060, 0.0)]})
    c.mark(hit0=h0, hit1=h1)
    return c


def ib_platter(sk, mod):
    """It bows low over the platter, then lifts it in both paws up over its brow and looks up at the flames, as it would hold them up to
    Bokrug (the tell); held; and it brings the dish down flat before it, all its slack weight coming after, the fire leaping out of the
    bowl; it stays bent over it a moment, shaking, and draws it home."""
    m = MOVES['ib_platter']
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    c = Clip('ib_platter', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, r)
    put(c, 9, 'smooth', 0.6, **dict(r, hips=(0.0, -0.085, -0.030), hips_rot=(5, 0, 0), spine=(6, 0, 0), chest=(6, 0, 0), neck=(4, 0, 0), head=(2, 0, 3),
                                    plate=(0.0, 0.870, 0.500), plate_rot=(-4, 0, 0), jaw=(1, 0, 0), morph_full=(0.4,), **ears(18, -4)))
    wide = dict(elbowL=(0.20, -1.0, 0.90), elbowR=(-0.20, -1.0, 0.90))  # (the elbows under the dish: the palms go up only so)
    high = dict(r, **wide, hips=(0.0, 0.030, -0.040), hips_rot=(-8, 0, 0), spine=(-9, 0, 0), chest=(-9, 0, 0), neck=(-6, 0, 0), head=(-14, 0, -4), rideP=(0.0,),
                plate=(0.0, 1.745, 0.605), plate_rot=(-6, 0, 0), jaw=(3, 0, 0), lipU_at=(0.0, 0.002, 0.014), lipD_at=(0.0, -0.002, 0.014), morph_full=(1.0,),
                morph_pout=(0.6,), morph_bulge=(0.7,), morph_flare=(0.55,), scapL=(0, -6, 14), scapR=(0, 6, -14), pressL=(-8,), pressR=(-8,), **ears(-16, 8))
    put(c, 23, 'smooth', 0.5, **high)
    put(c, 29, 'smooth', 0.0, **dict(high, hips=(0.0, 0.034, -0.052), plate=(0.0, 1.785, 0.590), plate_rot=(-9, 0, 0), head=(-17, 0, -5), morph_flare=(0.75,)))
    down = dict(r, rideP=(0.0,), morph_pout=(0.9,), morph_bulge=(0.6,), morph_full=(0.2,), scapL=(0, -12, 0), scapR=(0, 12, 0), pressL=(16,), pressR=(16,), **ears(34, 4))
    way = ((1.38, 0.81, -4), (1.15, 0.875, 3), (0.94, 0.885, 5), (0.78, 0.870, 4), (0.685, 0.850, 2), (0.640, 0.835, 0))
    for fr, (y, z, tip) in zip(range(h0, h1 + 1), way):
        p = (fr - h0) / (h1 - h0)
        c.key(fr, ease='in' if fr == h0 else 'linear', **dict(
            down, hips=(0.0, -0.035 - 0.125 * p, 0.045 + 0.055 * p), hips_rot=(3 + 14 * p, 0, 0), spine=(3 + 13 * p, 0, 0), chest=(4 + 11 * p, 0, 0),
            neck=(-7 + 3 * p, 0, 0), head=(-16 - 4 * p, 0, 2 * p), plate=(0.0, y, z), plate_rot=(tip, 0, 0), jaw=(8 - 6 * p, 0, 0), morph_flare=(0.6 + 0.4 * p,),
            elbowL=np.array([0.24 + 0.12 * p, -0.95 + 0.20 * p, 0.50 - 0.95 * p]), elbowR=np.array([-0.24 - 0.12 * p, -0.95 + 0.20 * p, 0.50 - 0.95 * p])))
    bent = dict(down, hips=(0.0, -0.185, 0.085), hips_rot=(18, 0, 1), spine=(17, 0, 2), chest=(16, 0, 2), neck=(-7, 0, 2), head=(-24, 0, 7), plate=(0.0, 0.640, 0.840),
                plate_rot=(1, 0, -2), jaw=(5, 0, 0), morph_flare=(0.7,), morph_empty=(0.5,), morph_full=(0.0,), elbowL=(0.36, -0.75, -0.45), elbowR=(-0.36, -0.75, -0.45))
    put(c, h1 + 5, 'out', 0.6, **bent)
    put(c, h1 + 12, 'smooth', 0.5, **dict(bent, hips=(0.0, -0.165, 0.065), neck=(-6, 0, 2), head=(-23, 0, -4), plate=(0.0, 0.670, 0.805), plate_rot=(-2, 0, 2), morph_flare=(0.4,)))
    put(c, h1 + 22, 'smooth', 0.6, **dict(r, hips=(0.0, -0.055, 0.010), hips_rot=(3, 0, 0), spine=(3, 0, 0), chest=(3, 0, 0), head=(-1, 0, 3), rideP=(1.0,),
                                          plate=(0.0, 0.925, 0.520), plate_rot=(3, 0, 0), morph_empty=(0.2,), morph_pout=(0.4,), **ears(8, 0)))
    end(c, r)
    c.layer(alive(n, 1.0, 1.1))
    c.layer(burning(c, m['motion']))
    c.layer(jelly.Jelly([(12, 0.3, 0.0), (h1, 1.35, 0.25)]).layer(n))
    travel(c, mod, m['motion']['window'], m['motion']['distance'], {'R': [(26, 35, 0.075, 0.12), (54, 63, 0.045, 0.0)], 'L': [(34, 43, 0.040, 0.0)]})
    c.mark(hit0=h0, hit1=h1)
    return c


def ib_lurch(sk, mod):
    """The platter is pressed away into the belly; then everything in it sags back and down, the arms hung behind, the head fallen back (the
    tell); it lurches: the whole soft body flung three metres, arms wide, and let fall on you breast first; it hangs folded over its knees,
    all of it shaking; gathers itself up a joint at a time, and brings the platter out again."""
    m = MOVES['ib_lurch']
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    c = Clip('ib_lurch', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, r)
    stow(c, r, 1, 10)
    free = lambda s, at, face, elbow, curl=6.0, w=1.0, ride=1.0: {  # noqa: E731
        'hand' + s: np.asarray(at, float), 'face' + s: np.array([*face, w], float), 'elbow' + s: np.asarray(elbow, float), 'curl' + s: (curl,),
        'wrist' + s: (0.0, -20.0, 0.0), 'ride' + s: (ride,)}
    hold = {k: r[k] for k in ('hips_rot', 'spine', 'chest', 'neck', 'head')}
    put(c, 7, 'smooth', 0.6, **dict(hold, hips=(0.0, -0.050, -0.020), spine=(5, 0, 0), chest=(5, 0, 0), head=(3, 0, 0), **ears(14, 0)))
    sag = dict(hips=(0.0, -0.215, -0.105), hips_rot=(-9, 0, 2), spine=(-15, 0, 3), chest=(-13, 0, 3), neck=(-3, 0, -8), head=(7, 6, -19), neck_at=(0.0, 0.0, -0.03),
               jaw=(-4, 0, 2), lipU_at=(0.0, -0.005, 0.004), lipD_at=(0.0, 0.006, 0.008), morph_pout=(0.7,), morph_bulge=(0.5,), morph_full=(0.8,), scapL=(0, 14, -4), scapR=(0, -14, 4), **ears(-20, -10))
    put(c, 21, 'smooth', 0.6, **sag)
    c.key(13, ease='smooth', gripL=(0.0,), gripR=(0.0,))
    c.key(15, ease='smooth', **free('L', (0.47, 0.98, 0.07), (-0.8, 0.0, -0.4), (0.9, 0.0, -0.5), 10), **free('R', (-0.47, 1.00, 0.08), (0.8, 0.0, -0.4), (-0.9, 0.0, -0.5), 10))  # (out past the thighs as they come up)
    c.key(22, ease='smooth', **free('L', (0.50, 0.80, -0.36), (-0.9, 0.1, 0.35), (0.8, 0.1, -0.7), 12), **free('R', (-0.50, 0.82, -0.34), (0.9, 0.1, 0.35), (-0.8, 0.1, -0.7), 12))
    put(c, 25, 'smooth', 0.0, **dict(sag, hips=(0.0, -0.225, -0.110), hips_rot=(-6, 0, 2), head=(6, 7, -22)))
    fall = (  # (frame, hips, hips_rot, spine, chest, neck, head, the paws: out, up, ahead)
        (h0, (0.0, -0.070, 0.170), 21, 8, 6, -8, -22, (0.62, 1.18, 0.42)),
        (h0 + 5, (0.0, -0.090, 0.220), 32, 11, 9, -14, -24, (0.60, 1.05, 0.66)),
        (h1, (0.0, -0.280, 0.200), 41, 15, 12, -18, -20, (0.47, 0.74, 0.78)),
    )
    for fr, hips, a, b_, d, e, g, (x, y, z) in fall:
        c.key(fr, ease='in' if fr == h0 else 'linear', hips=hips, hips_rot=(a, 0, 0), spine=(b_, 0, 0), chest=(d, 0, 0), neck=(e, 0, 0), head=(g, 0, 0),
              neck_at=(0.0, 0.0, 0.03), jaw=(6, 0, 0), lipU_at=(0.0, 0.004, 0.022), lipD_at=(0.0, -0.006, 0.022), morph_pout=(1.0,), morph_bulge=(1.0,), morph_full=(0.5,),
              scapL=(0, -10, 4), scapR=(0, 10, -4), **ears(36, 6),
              **free('L', (x, y, z), (-0.75, -0.45, 0.30), (0.25, -0.65, -0.70), -8, ride=0.0), **free('R', (-x, y, z), (0.75, -0.45, 0.30), (-0.25, -0.65, -0.70), -8, ride=0.0))
    heap = dict(hips=(0.0, -0.385, 0.120), hips_rot=(43, 0, 2), spine=(20, 0, 3), chest=(17, 0, 3), neck=(4, 0, 4), head=(4, 4, 12), neck_at=(0.0, -0.01, 0.0), jaw=(5, 0, 3),
                lipU_at=(0.0, 0.0, 0.008), lipD_at=(0.0, -0.004, 0.010), morph_pout=(0.8,), morph_bulge=(0.3,), morph_full=(0.0,), morph_empty=(0.9,), scapL=(0, -16, 6),
                scapR=(0, 16, -6), **ears(-12, -10))
    put(c, h1 + 6, 'out', 0.5, **heap)
    c.key(h1 + 6, ease='smooth', **free('L', (0.33, 0.42, 0.55), (-0.8, 0.1, -0.5), (0.95, 0.1, -0.3), 14, ride=0.0),
          **free('R', (-0.31, 0.40, 0.58), (0.8, 0.1, -0.5), (-0.95, 0.1, -0.3), 14, ride=0.0))
    put(c, h1 + 13, 'smooth', 0.5, **dict(heap, hips=(0.0, -0.350, 0.090), hips_rot=(38, 0, -1), spine=(18, 0, -2), head=(6, -3, -8), morph_empty=(0.6,)))
    c.key(h1 + 14, ease='smooth', **free('L', (0.46, 0.50, 0.34), (-0.9, 0.1, -0.3), (0.9, -0.1, -0.5), 18, ride=0.0),
          **free('R', (-0.46, 0.48, 0.36), (0.9, 0.1, -0.3), (-0.9, -0.1, -0.5), 18, ride=0.0))
    put(c, h1 + 24, 'smooth', 0.7, **dict(r, hips=(0.0, -0.110, 0.0), hips_rot=(9, 0, 0), spine=(8, 0, 0), chest=(7, 0, 0), neck=(3, 0, 0), head=(2, 3, 4), jaw=(3, 0, 0),
                                          morph_pout=(0.4,), morph_stowed=(1.0,), plate=IN_BELLY, gripL=(0.0,), gripR=(0.0,), plate_rot=(-60, 0, 0), morph_flare=(0.0,),
                                          **{k: v for s in 'LR' for k, v in free(s, (0.25 if s == 'L' else -0.25, 1.02, 0.14), (-0.35 if s == 'L' else 0.35, 0.0, -1.0),
                                                                                 (0.85 if s == 'L' else -0.85, -0.45, -0.35), 16).items()}))
    bring_out(c, r, h1 + 25, h1 + 34)
    end(c, r)
    go = carried(m['motion']['window'], m['motion']['distance'])

    def feet(f, ch):
        """Off the ground from the lurch to the fall, trailing behind; down flat a little ahead of home; home by two shuffled steps."""
        for s, off, on, home in (('L', 23.0, 42.0, (56.0, 65.0)), ('R', 24.0, 42.0, (61.0, 70.0))):
            if f <= off:
                ahead, up, pitch = -go(f), 0.0, 0.0
            elif f < on:
                t = (f - off) / (on - off)
                ahead = 0.13 * smooth((t - 0.4) / 0.6) - 0.42 * sin(pi * min(1.0, t / 0.92)) ** 1.0
                up, pitch = 0.17 * sin(pi * t) ** 0.8, 62.0 * bump(t, 0.0, 0.40, 0.55)
            else:
                t = min(1.0, max(0.0, (f - home[0]) / (home[1] - home[0])))
                ahead, up, pitch = 0.13 * (1.0 - smooth(t)), 0.04 * sin(pi * t), 16.0 * sin(pi * t) ** 2
            ch.add('foot' + s, rolled(mod, s, pitch) * [1.0, 0.8, 1.0] + [0.0, up, ahead])
            ch['foot' + s + '_rot'] = (pitch, 0.0, 0.0)
            ch['toe' + s] = (0.35 * pitch if f < on else -0.5 * pitch, 0.0, 0.0)
            apart = smooth((f - 32.0) / 10.0) * smooth((home[1] - f) / 10.0)
            m_ = 1.0 if s == 'L' else -1.0
            ch.add('knee' + s, (1.25 * m_ * apart, 0.0, 0.0))
            ch.add('foot' + s, (0.05 * m_ * apart, 0.0, 0.0))
    c.layer(feet)
    c.layer(alive(n, 1.0, 0.9))
    c.layer(burning(c))
    pressed(c, mod, sk, between(5, 9, 10, 14), low=lambda f: 1.0)
    pressed(c, mod, sk, between(h1 + 19, h1 + 25, h1 + 26, h1 + 29), low=lambda f: 1.0)
    c.layer(jelly.Jelly([(10, 0.35, 0.0), (26, -0.8, 0.0), (h1, 1.6, 0.4), (h1 + 8, 0.7, -0.5)]).layer(n))
    for s, a, b_ in (('L', 43, 56), ('R', 43, 61)):
        c.plant('ball' + s, 0, 23)
        c.plant('ball' + s, a, b_)
        c.plant('ball' + s, 71, n)
    c.mark(hit0=h0, hit1=h1)
    return c


TIPPED = (0.0, 0.985, 0.935)  # where the platter is as its flame leaves it


def ib_flame(sk, mod):
    """The platter is drawn back to its right side and nursed there, the flames growing out of all measure (the tell) while its eyes never
    leave you; then the whole body goes after it, both paws thrust the dish out before the breast and tip it, and the fire slides off the
    lip and is gone; it looks into the empty bowl; a small flame comes up in it, and it bears it home."""
    m = MOVES['ib_flame']
    n, loose = m['frames'], 46
    c = Clip('ib_flame', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, r)
    back = dict(r, hips=(-0.045, -0.070, -0.070), hips_rot=(-4, -9, -2), spine=(-3, -7, -2), chest=(-3, -10, -2), neck=(2, 8, 2), head=(3, 19, 6), plate=(-0.055, 0.925, 0.415),
                plate_rot=(-7, -6, 0), jaw=(3, 0, 0), morph_full=(0.6,), morph_flare=(0.6,), morph_bulge=(0.4,), scapL=(0, 0, 5), scapR=(0, -6, -6), **ears(14, 0))
    put(c, 17, 'smooth', 0.7, **back)
    put(c, 31, 'smooth', 0.7, **dict(back, hips=(-0.060, -0.095, -0.085), hips_rot=(-5, -12, -3), chest=(-4, -12, -3), head=(1, 22, -4), plate=(-0.070, 0.905, 0.400),
                                     plate_rot=(-10, -8, 3), morph_full=(0.9,), morph_flare=(0.95,), morph_bulge=(0.8,), **ears(26, 4)))
    put(c, 39, 'smooth', 0.0, **dict(back, hips=(-0.062, -0.105, -0.095), hips_rot=(-6, -13, -3), chest=(-5, -13, -3), head=(2, 23, -6), plate=(-0.072, 0.890, 0.385),
                                     plate_rot=(-14, -8, 3), morph_full=(1.0,), morph_flare=(1.0,), morph_bulge=(1.0,), **ears(32, 6)))
    out = dict(r, hips=(0.0, -0.060, 0.095), hips_rot=(9, 3, 0), spine=(8, 3, 0), chest=(8, 4, 0), neck=(2, -2, 0), head=(-23, -5, 0), rideP=(0.0,), plate=TIPPED, plate_rot=(34, 0, 0),
               jaw=(6, 0, 0), lipU_at=(0.0, 0.002, 0.022), lipD_at=(0.0, -0.004, 0.022), morph_pout=(1.0,), morph_bulge=(0.7,), morph_full=(0.2,), morph_flare=(1.0,),
               scapL=(0, -14, 2), scapR=(0, 14, -2), elbowL=(0.20, -1.0, -0.10), elbowR=(-0.20, -1.0, -0.10), pressL=(-10,), pressR=(-10,), **ears(30, 0))
    c.key(loose, ease='in', **out)
    after = dict(out, plate=(0.0, 0.950, 0.950), plate_rot=(38, 0, 0), hips=(0.0, -0.075, 0.110), hips_rot=(11, 4, 0), spine=(10, 3, 0), chest=(10, 4, 0), head=(-26, -5, 2),
                 morph_flare=(0.0,), morph_flameout=(1.0,), morph_empty=(0.5,), morph_full=(0.0,))
    put(c, loose + 5, 'out', 0.4, **after)
    look = dict(r, hips=(0.0, -0.055, 0.020), hips_rot=(3, 0, 1), spine=(5, 0, 1), chest=(5, 0, 1), neck=(5, 0, 2), head=(9, 0, 7), plate=(0.0, 0.965, 0.545), plate_rot=(-9, 0, 0),
                jaw=(2, 0, 0), morph_flare=(0.0,), morph_flameout=(1.0,), morph_pout=(0.4,), morph_empty=(0.2,), pressL=(6,), pressR=(6,), **ears(-10, 2))
    put(c, loose + 17, 'smooth', 0.6, **look)
    c.key(loose + 25, ease='smooth', morph_flameout=(0.45,), morph_flare=(0.0,))
    c.key(loose + 33, ease='smooth', morph_flameout=(0.0,), morph_flare=(0.55,))
    put(c, loose + 27, 'smooth', 0.6, **{k: v for k, v in dict(look, hips=(0.0, -0.030, 0.008), head=(5, 0, -4), plate=(0.0, 0.945, 0.505), plate_rot=(3, 0, 0),
                                                              **ears(4, 4)).items() if k not in ('morph_flameout', 'morph_flare')})
    end(c, r)

    def pour(f, ch):
        """The fire going over the lip: every tongue drawn out ahead as the dish is tipped."""
        k = smooth((f - 41) / 5.0) * (1.0 - smooth((f - 47) / 4.0))
        for name, a in (('flame0', 74.0), ('flame1', 66.0), ('flame2', 70.0)):
            v = ch.v(name)
            ch[name] = v + (np.array([a, 0.0, 0.0]) - v) * k
    c.layer(alive(n, 1.0, 1.9))
    c.layer(burning(c))
    c.layer(pour)
    c.layer(jelly.Jelly([(14, 0.25, -0.3), (47, 0.8, 0.5)]).layer(n))
    stand(c)
    c.mark(loose=loose)
    return c


def ib_mist(sk, mod):
    """The platter is pressed away into the belly and both paws are laid on its breast; the breath comes in and in, the breast blown out
    round under the paws, the shoulders carried up, the lips pinched and the eyes swelling (the tell); it leans, the lips push out into a
    ring, and it breathes: the mist goes out of it, the head passing slowly over the ground before it, the paws pressing the last of it
    out of a breast that has fallen in. It hangs there emptied, takes breath, and brings the platter out again."""
    m = MOVES['ib_mist']
    n, start = m['frames'], 50
    c = Clip('ib_mist', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, r)
    stow(c, r, 1, 11)

    def paws(in_, up, press=0.0):
        """Both paws laid on the breast, `up` how high, `in_` how deep they press."""
        out = {}
        for s, k in (('L', 1.0), ('R', -1.0)):
            out.update({'hand' + s: np.array([0.245 * k, up, 0.150 - in_]), 'face' + s: np.array([-0.40 * k, -0.05, -1.0, 1.0]), 'elbow' + s: np.array([0.95 * k, -0.35, -0.30]),
                        'curl' + s: (12.0 + press,), 'wrist' + s: (30.0, 10.0, 0.0), 'grip' + s: (0.0,)})
        return out
    put(c, 9, 'smooth', 0.6, hips=(0.0, -0.045, 0.0), spine=(4, 0, 0), chest=(4, 0, 0), head=(4, 0, 0), **ears(12, 0))
    c.key(20, ease='smooth', **paws(-0.010, 1.115))
    shut = dict(jaw=(-3, 0, 0), lipU_at=(0.0, -0.005, -0.006), lipD_at=(0.0, 0.006, -0.006))
    put(c, 24, 'smooth', 0.7, hips=(0.0, -0.020, -0.030), hips_rot=(-3, 0, 1), spine=(-6, 0, 1), chest=(-6, 0, 1), neck=(-3, 0, 0), head=(-2, 0, -3), neck_at=(0.0, 0.006, -0.010),
        morph_full=(0.55,), morph_bulge=(0.3,), morph_pout=(0.5,), scapL=(0, 0, 9), scapR=(0, 0, -9), **shut, **ears(-8, 4))
    full = dict(hips=(0.0, 0.004, -0.055), hips_rot=(-6, 0, -1), spine=(-11, 0, -1), chest=(-11, 0, -1), neck=(-5, 0, 0), head=(-2, 0, 3), neck_at=(0.0, 0.012, -0.022),
                morph_full=(1.0,), morph_bulge=(1.0,), morph_pout=(0.9,), scapL=(0, 0, 17), scapR=(0, 0, -17), **shut, **ears(-22, 8))
    put(c, 39, 'smooth', 0.5, **full)
    c.key(40, ease='smooth', **paws(-0.050, 1.150, -10.0))
    put(c, 45, 'smooth', 0.0, **dict(full, hips=(0.0, 0.006, -0.062), head=(-4, 0, 4)))
    ring = dict(jaw=(8, 0, 0), lipU=(-10, 0, 0), lipD=(9, 0, 0), lipU_at=(0.0, 0.006, 0.034), lipD_at=(0.0, -0.007, 0.036), morph_pout=(1.0,))
    lean_ = dict(hips=(0.0, -0.045, 0.060), hips_rot=(7, 0, 0), spine=(8, 0, 0), chest=(7, 0, 0), neck=(4, 0, 0), head=(-20, 0, 0), neck_at=(0.0, 0.0, 0.040), scapL=(0, 0, 4),
                 scapR=(0, 0, -4), **ring)
    put(c, 51, 'smooth', 0.0, **dict(lean_, morph_full=(0.8,), morph_bulge=(0.9,), **ears(20, 0)))
    c.key(52, ease='smooth', **paws(-0.020, 1.120, 4.0))
    put(c, 60, 'smooth', 0.0, **dict(lean_, head=(-17, 12, -3), chest=(8, 4, 0), morph_full=(0.25,), morph_bulge=(0.6,)))
    put(c, 70, 'smooth', 0.0, **dict(lean_, hips=(0.0, -0.085, 0.055), head=(-15, -12, 3), spine=(10, 0, 0), chest=(11, -4, 0), morph_full=(0.0,), morph_empty=(0.7,), morph_bulge=(0.3,),
                                     **ears(6, -4)))
    c.key(70, ease='smooth', **paws(0.030, 1.055, 10.0))
    empty = dict(hips=(0.0, -0.115, 0.030), hips_rot=(8, 0, 1), spine=(13, 0, 2), chest=(13, 0, 2), neck=(6, 0, 2), head=(-6, -3, 7), neck_at=(0.0, -0.006, 0.012), morph_empty=(1.0,),
                 morph_full=(0.0,), morph_bulge=(0.0,), morph_pout=(0.6,), jaw=(9, 0, 0), lipU=(0, 0, 0), lipD=(8, 0, 0), lipU_at=(0.0, 0.0, 0.010), lipD_at=(0.0, -0.006, 0.010),
                 scapL=(0, 0, -3), scapR=(0, 0, 3))
    put(c, 78, 'smooth', 0.4, **dict(empty, **ears(-12, -12)))
    bring_out(c, r, 82, 92)
    put(c, 89, 'smooth', 0.4, **dict({k: r[k] for k in empty}, hips=(0.0, -0.035, 0.0), spine=(3, 0, 0), chest=(2, 0, 0), head=(-3, 0, -3), morph_full=(0.4,), jaw=(3, 0, 0), **ears(6, 4)))
    end(c, r)

    def breath(f, ch):
        """The mist coming out of it in one long shudder."""
        k = smooth((f - 49) / 4.0) * (1.0 - smooth((f - 70) / 8.0))
        ch.add('morph_quiver', (k * (0.30 + 0.30 * sin(tau * f / 7.0)),))
        ch.add('chest', (k * 0.8 * sin(tau * f / 7.0), 0.0, 0.0))
        ch.add('lipU', (k * 4.0 * sin(tau * f / 5.0), 0.0, 0.0))
        ch.add('lipD', (k * 5.0 * sin(tau * f / 5.0 + 1.2), 0.0, 0.0))
    c.layer(alive(n, 0.9, 2.6, lips=0.5))
    c.layer(burning(c))
    c.layer(breath)
    pressed(c, mod, sk, between(6, 13, 82, 87), low=lambda f: 1.0 - 0.75 * smooth((f - 15) / 14.0) + 0.55 * smooth((f - 46) / 14.0))
    c.layer(jelly.Jelly([(11, 0.35, 0.0), (51, -0.5, 0.0), (80, 0.4, 0.2)]).layer(n))
    stand(c)
    c.mark(loose=start)
    return c


def made():
    return (ib_lips, ib_platter, ib_lurch, ib_flame, ib_mist)
