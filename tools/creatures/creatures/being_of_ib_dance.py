"""
The being of Ib's dance, its longest string (docs/creature_models/being_of_ib.md; data/foeMovesLesser.ts). The tale: they "danced horribly,
bearing in their paws golden platters set with rubies and diamonds containing uncouth flames". So the platter never leaves the dance:
it is swung out in one paw as the other sweeps across you, open and palm first; passed over, and swung out the other way; then lifted in
both, the body going once round after it in two hops on its toes with the fire drawn out in a ring, and brought down with a leap onto both long
feet. Each sweep ends wound up for the next (`_link_a`, `_link_b`: the seams of the chain), so the string runs on without a stop. Its steps are
invented to fit (the sheet lists them).
"""

from __future__ import annotations

from math import cos, pi, radians, sin

import numpy as np

from keykit import Clip

import being_of_ib_jelly as jelly
from being_of_ib_kit import MOVES, alive, begin, bump, burning, carried, ears, end, lean, mirrored, put, rest, rolled, smooth, travel, turned


SWUNG = (0.26, -0.72, -0.64)  # the platter arm's elbow as the sweep is spent: already back, so that it comes round past its side


def _link_a(r):
    """Wound round to its left at the end of the first sweep, the platter come forward, the right paw reaching to take it."""
    return dict(r, hips=np.array([0.030, -0.055, 0.010]), hips_rot=np.array([3.0, 13.0, 3.0]), spine=np.array([2.0, 11.0, 4.0]), chest=np.array([2.0, 13.0, 3.0]),
                neck=np.array([0.0, -9.0, -3.0]), head=np.array([-3.0, -16.0, -7.0]), plate=np.array([0.150, 1.045, 0.450]), plate_rot=np.array([0.0, 20.0, 0.0]),
                gripR=np.array([0.5]), handR=np.array([-0.16, 0.97, 0.26]), curlR=np.array([-4.0]), morph_pout=np.array([0.5]), morph_flare=np.array([0.45]),
                **ears(12.0, 0.0))


def _link_b(r):
    """Wound round to its right at the end of the second, the platter in its right paw, the left reaching to it."""
    return dict(r, hips=np.array([-0.030, -0.045, 0.0]), hips_rot=np.array([1.0, -13.0, -3.0]), spine=np.array([1.0, -11.0, -4.0]), chest=np.array([1.0, -13.0, -3.0]),
                neck=np.array([0.0, 9.0, 3.0]), head=np.array([-1.0, 16.0, 8.0]), plate=np.array([-0.140, 1.060, 0.450]), plate_rot=np.array([0.0, -20.0, 0.0]),
                gripL=np.array([0.5]), handL=np.array([0.16, 0.98, 0.26]), curlL=np.array([-4.0]), morph_pout=np.array([0.6]), morph_flare=np.array([0.50]),
                **ears(8.0, 4.0))


def _sweep(c, window, body, height, flip=False):
    """An open paw carried across inside the hit, palm first with the fingers trailing, keyed on every frame of it: written for the right
    paw going to its left (`flip`: the left, to its right). `body(p)`: the rest of the pose on the way, p from 0 to 1; `height(p)`: the paw's."""
    h0, h1 = window
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        a = radians(66.0 - 118.0 * p)
        out = 0.90 + 0.04 * sin(pi * p) - 0.10 * p
        aim = np.array([-out * sin(a), height(p), out * cos(a) + 0.04, 1.0])
        face = np.array([cos(a), 0.0, sin(a), 1.0])
        keys = body(p)
        c.key(f, ease='in' if f == h0 else 'linear', **(mirrored(keys) if flip else keys))
        arm = dict(aimR=aim, faceR=face)
        if f == h0:  # (the paw comes up to the sweep's own speed before it)
            for k, w in ((5, 0.0), (3, 0.17), (2, 0.40), (1, 0.70)):
                early = dict(aimR=np.append(aim[:3], w), faceR=np.append(face[:3], min(1.0, 1.4 * w)))
                c.key(h0 - k, ease='linear', **(mirrored(early) if flip else early))
        c.key(f, ease='linear', **(mirrored(arm) if flip else arm))
    return arm


def _spent(c, f0, f1, last, flip=False):
    """The paw let go on past the sweep, slowing, from frame `f0`, and given back to its arm by `f1`."""
    at = last['aimR'][:3]
    on = np.array([at[0] + 0.10, at[1] - 0.02, at[2] - 0.24])
    way = last['faceR'][:3]
    for f, w, p in ((f0 + 3, 0.85, on), (f1, 0.0, on)):
        keys = dict(aimR=np.append(p, w), faceR=np.append(way, w))
        c.key(f, ease='out' if w else 'smooth', **(mirrored(keys) if flip else keys))


def ib_dance(sk, mod):
    """A sway to its left, and it goes round to its right with the platter swung forward in its left paw and the right thrown far back
    behind it (the tell); then the hips, the back, the shoulders and last the long arm come round one after another, and the open paw
    sweeps from its right across before it, falling as it goes, the platter flung out behind the other side."""
    m = MOVES['ib_dance']
    (h0, h1), n = m['hit']['window'], m['frames']
    c = Clip('ib_dance', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, r)
    c.key(4, gripR=(1.0,))
    c.key(9, ease='smooth', gripR=(0.0,))
    put(c, 5, 'smooth', 0.4, hips=(0.040, -0.050, 0.0), hips_rot=(2, 7, 4), spine=(2, 3, 4), chest=(1, 3, 3), neck=(0, -3, -2), head=(2, -5, -8), plate=(0.08, 0.97, 0.47))
    coil = dict(hips=(-0.060, -0.085, -0.040), hips_rot=(4, -19, -5), spine=(3, -12, -6), chest=(3, -14, -5), neck=(-1, 13, 3), head=(-5, 21, 10), scapR=(0, -14, 4),
                scapL=(0, -6, 6), plate=(0.46, 1.00, 0.31), plate_rot=(0, 52, 0), elbowL=(0.10, -1.0, -0.45), handR=(-0.63, 0.98, -0.38), elbowR=(-0.70, 0.45, -0.55), wristR=(-12, -12, 0), curlR=(-8,),
                spreadR=(16,), morph_full=(0.6,), morph_bulge=(0.5,), morph_pout=(0.6,), **ears(26, 0))
    put(c, 14, 'smooth', 0.5, **coil)
    c.key(19, ease='smooth', **dict(coil, hips=(-0.066, -0.105, -0.052), hips_rot=(4, -21, -5), chest=(3, -17, -5), head=(-6, 24, 12), plate=(0.47, 1.06, 0.33), handR=(-0.64, 1.02, -0.44)))

    def body(p):
        q = smooth(p)
        return dict(hips=(-0.020 + 0.055 * q, -0.080 + 0.030 * sin(pi * p), 0.070), hips_rot=(7, -2 + 30 * q, -3 + 8 * q), spine=(5, -4 + 15 * q, -3 + 8 * q),
                    chest=(5, -6 + 21 * q, -2 + 7 * q), neck=(-3, 4 - 16 * q, 0), head=(-10, 6 - 30 * q, 6 - 16 * q), scapR=(0, -2 + 16 * q, 0), scapL=(0, -6 + 14 * q, 5),
                    plate=(0.62 + 0.16 * q, 1.10 + 0.12 * q, 0.18 - 0.14 * q), plate_rot=(0, 80 + 26 * q, 0), elbowL=(0.10, -1.0, -0.20), elbowR=(-0.65, 0.45 - 0.55 * q, -0.60), handR=(-0.55, 1.05, 0.15), curlR=(-13,),
                    spreadR=(12,), jaw=(8, 0, 0), lipU_at=(0.0, 0.003, 0.014), lipD_at=(0.0, -0.005, 0.014), morph_pout=(0.9,), morph_bulge=(0.6,), morph_full=(0.2,),
                    **ears(30 - 14 * q, 0))
    last = _sweep(c, (h0, h1), body, lambda p: 1.20 - 0.27 * p)
    past = body(1.0)
    c.key(h1 + 3, ease='out', **dict(past, hips=(0.050, -0.070, 0.045), hips_rot=(6, 32, 6), spine=(4, 15, 6), chest=(4, 20, 5), neck=(-2, -14, -2), head=(-8, -27, -12),
                                     plate=(0.74, 1.20, 0.08), plate_rot=(0, 98, 0), elbowL=SWUNG, jaw=(5, 0, 0), curlR=(4,)))
    _spent(c, h1, n - 1, last)
    c.key(h1 + 2, gripR=(0.0,))
    end(c, _link_a(r))
    c.layer(alive(n, 0.8, 1.3))
    c.layer(burning(c, m['motion']))
    c.layer(jelly.Jelly([(12, 0.5, -0.5), (24, 0.6, 0.9), (31, 0.5, -0.4)]).layer(n))
    d = m['motion']['distance']
    travel(c, mod, m['motion']['window'], d, {'L': [(3, 12, 0.075, -d), (17, 25, 0.09, 0.10), (31, 38, 0.030, 0.0)], 'R': [(22, 32, 0.085, 0.0)]})
    c.mark(hit0=h0, hit1=h1)
    return c


def ib_dance_2(sk, mod):
    """Without a stop: the platter goes over into its right paw and is lifted out that way, high, the left dropped low behind it; and the
    left comes back across from its left, rising as it goes, the body leaning away from it and up."""
    m = MOVES['ib_dance_2']
    (h0, h1), n = m['hit']['window'], m['frames']
    c = Clip('ib_dance_2', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, _link_a(r))
    a = mirrored(_link_a(r))  # (all its keys are written for the other side, and mirrored)
    say = lambda f, ease='smooth', **keys: c.key(f, ease=ease, **mirrored(keys))  # noqa: E731
    say(5, gripL=(1.0,), gripR=(1.0,))
    say(9, gripR=(0.0,))
    say(5, **{k: v for k, v in dict(a, hips=(-0.045, -0.080, -0.010), hips_rot=(4, -17, -5), chest=(3, -16, -4), head=(-3, 21, 9)).items()
              if k in ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head')}, plate=(0.02, 1.02, 0.46), plate_rot=(0, 12, 0))
    coil = dict(hips=(-0.060, -0.110, -0.030), hips_rot=(7, -20, -7), spine=(6, -13, -7), chest=(6, -16, -6), neck=(-3, 14, 5), head=(-10, 23, 14), scapR=(0, -12, -5),
                scapL=(0, -4, 10), plate=(0.52, 1.06, 0.26), plate_rot=(0, 70, 0), elbowL=(0.10, -1.0, -0.25), handR=(-0.60, 0.92, -0.26), elbowR=(-0.90, 0.0, -0.50), wristR=(-8, 6, 0), curlR=(-6,),
                spreadR=(16,), morph_full=(0.6,), morph_bulge=(0.6,), morph_pout=(0.7,), **ears(24, -4))
    say(13, **coil)

    def body(p):
        q = smooth(p)
        return dict(hips=(-0.030 + 0.030 * q, -0.085 + 0.070 * q, 0.030 - 0.030 * q), hips_rot=(5 - 6 * q, -4 + 32 * q, -4 + 1 * q), spine=(4 - 7 * q, -5 + 16 * q, -4 + 1 * q),
                    chest=(4 - 7 * q, -7 + 22 * q, -3 + 1 * q), neck=(-2, 5 - 17 * q, 2), head=(-8 + 4 * q, 7 - 31 * q, 8 - 18 * q), scapR=(0, -2 + 16 * q, 4 * q),
                    scapL=(0, -4 + 12 * q, 10), plate=(0.64 + 0.14 * q, 1.26 + 0.12 * q, 0.16 - 0.12 * q), plate_rot=(0, 90 + 26 * q, 0), elbowL=(0.10, -1.0, -0.15), elbowR=(-0.75, -0.45 - 0.2 * q, -0.30),
                    handR=(-0.55, 0.95, 0.15), curlR=(-12,), spreadR=(12,), jaw=(9, 0, 0), lipU_at=(0.0, 0.004, 0.014), lipD_at=(0.0, -0.006, 0.014), morph_pout=(1.0,),
                    morph_bulge=(0.6,), morph_full=(0.3,), **ears(-10 + 24 * q, 6))
    last = _sweep(c, (h0, h1), body, lambda p: 0.86 + 0.32 * p, flip=True)
    past = body(1.0)
    say(h1 + 3, 'out', **dict(past, hips=(0.020, -0.020, -0.010), hips_rot=(-1, 31, -1), spine=(-4, 16, 0), chest=(-4, 21, 0), neck=(-1, -15, 3), head=(-3, -28, -8),
                              plate=(0.74, 1.32, 0.10), plate_rot=(0, 100, 0), elbowL=SWUNG, curlR=(5,), jaw=(6, 0, 0)))
    _spent(c, h1, n - 1, last, flip=True)
    say(h1 + 2, gripR=(0.0,))
    end(c, _link_b(r))
    c.layer(alive(n, 0.8, 2.4))
    c.layer(burning(c, m['motion']))
    c.layer(jelly.Jelly([(7, 0.4, 0.5), (18, 0.6, -0.9), (25, 0.5, 0.4)]).layer(n))
    travel(c, mod, m['motion']['window'], m['motion']['distance'], {'R': [(9, 18, 0.070, 0.09), (26, 33, 0.030, 0.0)], 'L': [(17, 27, 0.060, 0.0)]})
    c.mark(hit0=h0, hit1=h1)
    return c


AXIS = np.array([0.0, 0.0, -0.14])  # what it hops round about: the middle of the ground its feet stand on


def _hops(c, mod, hops):
    """The body hopping round to its left on its toes, both feet together: each of `hops` (up, down, from how far round, to, how high): the
    turn is made in the air, the feet drawn up under it; the fire is drawn out in a ring behind the dish."""
    hips = np.array([0.0, 0.0, mod.J['hips'][2]]) - AXIS
    ankle = {s: np.asarray(mod.J[s]['ankle'], float) for s in 'LR'}
    first, last = hops[0][0], hops[-1][1]

    def round_(f):
        for up, down, a, b, _ in hops:
            if f <= down:
                return a + (b - a) * smooth((f - up) / (down - up))
        return hops[-1][3]

    def layer(f, ch):
        if f <= 0 or f > last + 6:
            return
        a = round_(f) if f <= last else 0.0  # (once round: as it stood)
        high = tuck = 0.0
        for up, down, _, _, h in hops:
            t = (f - up) / (down - up)
            if 0.0 < t < 1.0:
                high, tuck = 4.0 * h * t * (1.0 - t), sin(pi * t)
        toes = smooth(f / (first + 1.0)) * smooth((last + 6 - f) / 6.0)
        pitch = 24.0 * toes + 16.0 * tuck
        ch['hips'] = turned(ch.v('hips') + hips, a) - hips + [0.0, high, 0.0]
        ch.add('hips_rot', (0.0, a, 0.0))
        for s, late in (('L', 0.0), ('R', 0.03)):
            foot = ankle[s] + rolled(mod, s, pitch) - AXIS
            ch['foot' + s] = turned(foot, a) + AXIS + [0.0, high + (0.075 + late) * tuck, 0.0]
            ch['foot' + s + '_rot'] = np.array([pitch, a, 0.0])
            ch['toe' + s] = np.array([-0.95 * 24.0 * toes + 14.0 * tuck, 0.0, 0.0])
            ch['knee' + s] = turned(ch.v('knee' + s), a)
        place = lambda g: turned(np.array([0.0, 0.0, 0.50]), round_(g))  # noqa: E731
        lean(ch, (place(f) - place(f - 1.5)) / 1.5)
    c.layer(layer)
    still = 0
    for up, down, *_ in hops:
        for s in 'LR':
            if up - still > 2:
                c.plant('ball' + s, still, up)
        still = down


WIDE = 0.10  # how much farther out each foot comes down from the leap than it stood


def _leap(c, mod, off, on, move, ahead, back):
    """Both feet off the ground at `off`, the knees drawn up to the belly and the soles thrown out before it, and brought down flat together
    at `on`, `ahead` metres past home and wide apart; then each home by its shuffled steps {'L': [(lift, land, how far ahead still)]}."""
    go, total = carried(move['window'], move['distance']), move['distance']

    def layer(f, ch):
        for s, side, late in (('L', 1.0, 0.0), ('R', -1.0, 0.7)):
            t = min(1.0, max(0.0, (f - off - late) / (on - off - late)))
            z, up, wide = (total + ahead) * smooth(t), 0.36 * sin(pi * t) ** 0.85, WIDE * smooth(t)
            pitch = 44.0 * bump(t, 0.0, 0.20, 0.25) - 26.0 * bump(t, 0.35, 0.35, 0.30)
            toe = -0.4 * pitch
            stood, open_ = ahead, WIDE
            for k, (lift, land, to) in enumerate(back[s]):
                if f <= lift:
                    break
                u = min(1.0, (f - lift) / (land - lift))
                left = WIDE * (1.0 - (k + 1) / len(back[s]))
                z, wide = total + stood + (to - stood) * smooth(u), open_ + (left - open_) * smooth(u)
                up, pitch = 0.045 * sin(pi * u), 20.0 * sin(pi * u) ** 1.5
                toe = -0.8 * pitch
                stood, open_ = to, left
            ch.add('foot' + s, rolled(mod, s, pitch) + [side * wide, up, z - go(f)])
            ch.add('foot' + s + '_rot', (pitch, side * 130.0 * wide, 0.0))
            ch.add('toe' + s, (toe, 0.0, 0.0))
            ch.add('knee' + s, (side * 11.0 * wide, 0.0, 0.0))
    c.layer(layer)
    for s in 'LR':
        still = max(on, move['window'][1]) + 1
        for lift, land, _ in [*back[s], (c.frames, c.frames, 0)]:
            if lift - still > 2:
                c.plant('ball' + s, still, lift)
            still = land + 1


def _from_face(f, ch):
    """The fire kept from its face where the dish comes down close before it: two thirds of its lean taken out."""
    left = 1.0 - 0.67 * smooth((f - 41.0) / 3.0) * smooth((57.0 - f) / 4.0)
    for name in ('flame0', 'flame1', 'flame2'):
        ch[name] = left * ch.v(name)


def ib_dance_3(sk, mod):
    """The platter is taken in both paws again and held out high before its brow, and it goes once round after it in two hops on its toes, its
    head thrown back and the fire drawn out in a ring (the tell); it gathers, all its flesh coming down on its hams; leaps with its knees
    drawn up to its belly; and comes down on both long flat feet at once, ahead of itself. It squats there shaking, and shuffles back
    upright."""
    m = MOVES['ib_dance_3']
    (h0, h1), n = m['hit']['window'], m['frames']
    c = Clip('ib_dance_3', n, base=mod.base(sk))
    r = rest(c.base)
    begin(c, _link_b(r))
    c.key(4, ease='smooth', gripL=(1.0,), gripR=(1.0,))
    arms = dict(elbowL=(0.20, -1.0, 0.40), elbowR=(-0.20, -1.0, 0.40))  # (the elbows under the dish: the palms go up only so)
    sunk = dict(arms, morph_pout=(0.6,), jaw=(3, 0, 0))
    put(c, 5, 'smooth', 0.0, **dict(sunk, hips=(-0.010, -0.105, 0.0), hips_rot=(7, -5, -2), spine=(6, -4, -2), chest=(5, -4, -1), neck=(-3, 3, 1), head=(-10, 5, 3), plate=(-0.02, 1.02, 0.560),
                                    plate_rot=(0, 0, 0), morph_full=(0.4,), **ears(22, 0)))
    aloft = dict(arms, hips=(0.010, 0.030, 0.010), hips_rot=(-1, 0, 4), spine=(-4, 5, 5), chest=(-4, 6, 4), neck=(-5, 6, -3), head=(-15, 10, -8), plate=(0.0, 1.50, 0.665), plate_rot=(-4, 0, 6),
                 jaw=(7, 0, 0), lipU_at=(0.0, 0.003, 0.012), lipD_at=(0.0, -0.004, 0.012), morph_pout=(0.8,), morph_bulge=(0.7,), morph_full=(0.8,), morph_flare=(0.5,), **ears(-14, 10))
    put(c, 10, 'smooth', 0.4, **aloft)
    put(c, 15, 'smooth', 0.4, **dict(aloft, hips=(0.018, -0.080, 0.0), hips_rot=(5, 0, 5), spine=(4, 2, 5), chest=(3, 2, 4), head=(-12, 6, -11), plate=(0.0, 1.17, 0.640), plate_rot=(2, 0, 3),
                                     jaw=(3, 0, 0), **ears(20, -8)))
    put(c, 21, 'smooth', 0.4, **dict(aloft, hips=(-0.012, 0.045, 0.012), hips_rot=(-2, 0, -5), spine=(-4, 3, -5), chest=(-5, 3, -5), neck=(-6, 2, 3), head=(-18, 4, 8), plate=(0.0, 1.62, 0.655),
                                     plate_rot=(-6, 0, -6), morph_flare=(0.8,), **ears(-20, 12)))
    put(c, 27, 'smooth', 0.0, **dict(aloft, hips=(-0.010, -0.090, 0.0), hips_rot=(5, 0, -3), spine=(4, 0, -3), chest=(3, 0, -2), neck=(-5, 0, 1), head=(-18, 0, 4), plate=(0.0, 1.16, 0.645),
                                     plate_rot=(0, 0, -2), jaw=(3, 0, 0), **ears(16, -6)))
    low = dict(hips=(0.0, -0.235, -0.050), hips_rot=(15, 0, 0), spine=(11, 0, 0), chest=(9, 0, 0), neck=(-4, 0, 0), head=(-26, 0, 0), plate=(0.0, 0.895, 0.650), plate_rot=(-4, 0, 0),
               elbowL=r['elbowL'], elbowR=r['elbowR'],
               jaw=(3, 0, 0), lipU_at=(0.0, 0.0, 0.006), lipD_at=(0.0, 0.0, 0.006), morph_pout=(0.8,), morph_full=(0.5,), morph_flare=(0.5,), **ears(30, 0))
    put(c, 33, 'smooth', 0.0, **low)
    c.key(40, ease='smooth', **dict(low, **arms, hips=(0.0, 0.080, 0.120), hips_rot=(-7, 0, 0), spine=(-3, 0, 0), chest=(-2, 0, 0), neck=(-2, 0, 0), head=(-8, 0, 0), plate=(0.0, 1.70, 0.650),
                                 morph_full=(0.9,), morph_bulge=(1.0,), jaw=(10, 0, 0), **ears(-24, 12)))
    land = dict(hips_rot=(-9, 0, 0), spine=(1, 0, 0), chest=(4, 0, 0), neck=(1, 0, 0), head=(-2, 0, 0), jaw=(6, 0, 0), morph_pout=(1.0,), morph_bulge=(0.8,), morph_full=(0.3,),
                morph_flare=(0.45,), **ears(20, -4))
    c.key(h0, ease='in', **dict(land, hips=(0.0, -0.130, 0.360), plate=(0.0, 1.58, 0.670), plate_rot=(-2, 0, 0), **arms))
    c.key(h0 + 3, ease='linear', **dict(land, hips=(0.0, -0.265, 0.325), hips_rot=(4, 0, 0), spine=(8, 0, 0), chest=(9, 0, 0), head=(-16, 0, 0), plate=(0.0, 1.06, 0.720), elbowL=r['elbowL'], elbowR=r['elbowR']))
    squat = dict(hips=(0.0, -0.365, 0.270), hips_rot=(19, 0, 1), spine=(15, 0, 2), chest=(14, 0, 2), neck=(-4, 0, 2), head=(-28, 0, 6), plate=(0.0, 0.850, 0.715), plate_rot=(5, 0, -2),
                 jaw=(3, 0, 0), morph_pout=(0.8,), morph_bulge=(0.4,), morph_full=(0.0,), morph_empty=(0.5,), morph_flare=(0.25,), **ears(-14, -10))
    c.key(h1, ease='out', **squat)
    put(c, h1 + 8, 'smooth', 0.4, **dict(squat, hips=(0.0, -0.325, 0.330), hips_rot=(17, 0, -1), spine=(16, 0, -2), chest=(14, 0, -2), head=(-26, 0, -6), plate=(0.0, 0.865, 0.700),
                                         plate_rot=(-2, 0, 2), morph_flare=(0.15,)))
    put(c, h1 + 18, 'smooth', 0.6, **dict(r, hips=(0.030, -0.170, 0.180), hips_rot=(11, 0, 3), spine=(10, 0, 2), chest=(9, 0, 2), neck=(1, 0, 0), head=(-13, 0, 4), plate=(0.0, 0.900, 0.590),
                                          morph_empty=(0.3,), morph_pout=(0.4,), **ears(6, -4)))
    put(c, h1 + 28, 'smooth', 0.5, **dict(r, hips=(-0.022, -0.060, 0.050), hips_rot=(4, 0, -2), spine=(3, 0, -2), chest=(3, 0, -1), head=(-3, 0, -4), plate=(0.0, 0.935, 0.520), **ears(4, 4)))
    end(c, r)
    _hops(c, mod, ((4, 14, 0.0, 180.0, 0.13), (17, 27, 180.0, 360.0, 0.17)))
    _leap(c, mod, 36, h0, m['motion'], 0.67, {'R': [(59, 67, 0.24), (74, 81, 0.0)], 'L': [(66, 74, 0.0)]})
    c.layer(alive(n, 0.8, 0.2))
    c.layer(burning(c, m['motion']))
    c.layer(_from_face)
    c.layer(jelly.Jelly([(4, -0.4, 0.3), (14, 1.0, 0.5), (27, 1.2, -0.5), (h0, 1.6, 0.3), (h1 + 2, 0.7, -0.4), (68, 0.35, -0.3), (76, 0.3, 0.3)]).layer(n))
    c.mark(hit0=h0, hit1=h1)
    return c


def made():
    return (ib_dance, ib_dance_2, ib_dance_3)
