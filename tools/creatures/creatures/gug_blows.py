"""
The gug's blows (docs/creature_models/gug.md; data/foeMovesGreater.ts), each on its move's frames, what strikes held inside the game's hit
sphere on every frame the simulation opens it (check.py). The game wounds low (1.3 m) and the gug is three men high: every blow bows it down
to you. The right pair rakes across from its right (`gug_talons`); the left pair goes up over its head and comes down on the ground
(`gug_fists`); the right pair shuts on you with the left standing on its knuckles, and the upright mouth is driven down on what they hold
(`gug_seize`, `gug_jaws`). The standing stone and the face are gug_far.py's. The tale gives the paws, the talons and the mouth, and the
circles of stones; the staging is invented to fit (the sheet lists it).

A pair that strikes is placed in the model (`hand<S>`), so the trunk may run a little ahead of it or behind: `overlap` sets each part of
the body its own few frames late, and the pair that does not strike hangs and trails.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

import gug_life as life
import gug_solve
from biped_blow import centre, point
from gug_life import MOVES, SIDES, rest, smooth
from keykit import Channels, Clip

LAGS = {'spine': 1, 'chest': 2, 'belly': 4, 'neck': 3, 'face': 2, 'head': 3, 'scapL': 2, 'scapR': 2, 'curlL': 1, 'curlR': 1, 'fanL': 2, 'fanR': 2}


def begin(name, mod, sk):
    """A blow's clip with its first key and its last the carried pose: the clip, that pose, its move."""
    m = MOVES[name]
    c = Clip(name, m['frames'], base=mod.base(sk))
    return c, rest(c.base), m


def overlap(c, lags=LAGS):
    """Each part of the body its own few frames behind the hips, the first key and the last where they are."""
    for name, late in lags.items():
        keys = sorted(c.keys.get(name, ()), key=lambda k: k[0])
        out = []
        for f, v, ease in keys:
            if 0 < f < c.frames:
                f = min(f + late, c.frames - 1.0)
            if out and out[-1][0] >= f:
                out.pop()
            out.append((f, v, ease))
        if out:
            c.keys[name] = out
    return c


def finish(c, mod, sk, m, seed, amp=1.0, face=1.0, lags=LAGS, plant=('footL', 'footR'), loose=0.55):
    """What every blow has beside its keys: the overlap, what never rests, the arm that trails, the pairs that stand; its marks."""
    overlap(c, lags)
    c.layer(life.alive(c.frames, amp, 1.2, seed, face))
    c.layer(life.trailing(mod, sk, c, 6, loose))
    c.layer(life.standing(mod, sk))
    c.layer(life.within(mod, sk))
    for foot in plant:
        c.plant(foot, 0, c.frames)
    if 'hit' in m:
        c.mark(hit0=m['hit']['window'][0], hit1=m['hit']['window'][1])
    return c


def gaping(deg, roll=0.0, grind=0.0):
    """The mouth opened sideways by `deg` a half from shut, the crown wider than the chin by `roll`, one half slid up on the other by `grind`."""
    return {'jawL': (grind, deg - 7.5, -roll), 'jawR': (-grind, 7.5 - deg, roll)}


def eyed(swell=1.0, out=0.0, brows=0.0, frown=0.0):
    """Both eyes swollen and thrust out, the brows up, or drawn down over them."""
    each = {}
    for S, s in SIDES:
        each['scale_eye' + S], each['eye_out' + S], each['brow_up' + S] = (swell,), (out,), (brows,)
        each['brow' + S] = (12.0 * frown, 0.0, -10.0 * frown * s)
    return each


def meet(mod, sk, keys, S, target, anchor=None, lean=0.0, rounds=7):
    """`keys` with the pair `S` placed so that `anchor` (the middle of its palms) comes to `target`, as near as the arm is long; given `lean`,
    the hips go after what it falls short, across the ground."""
    out = {k: np.asarray(v, float) for k, v in keys.items()}
    out['hung' + S] = np.zeros(1)
    anchor = anchor or 'palm' + S
    start = out['hips'].copy()
    for _ in range(rounds):
        miss = np.asarray(target, float) - point(mod, sk, out, anchor)
        if np.linalg.norm(miss) < 0.01:
            break
        out['hand' + S] = out['hand' + S] + miss
        shoulder, hand, length = gug_solve.reaching(sk, Channels({**mod.base(sk), **out}), S)
        far = float(np.linalg.norm(hand - shoulder))
        if far > 0.975 * length:
            out['hand' + S] = shoulder + (hand - shoulder) * (0.975 * length / far)
            if lean:
                go = out['hips'] + (hand - out['hand' + S]) * [1.0, 0.0, 1.0] - start
                out['hips'] = start + go * min(1.0, lean / max(float(np.linalg.norm(go)), 1e-6))
    return out


# the rake's arm before it lands: frame, ease, where the pair is, which way the elbow points, which way the palms face, the wrists laid back
RAISED = (
    (6, 'cr', (-2.85, 2.35, 0.35), (-0.55, 0.25, -0.80), (0.86, -0.35, 0.30), 4),
    (12, 'cr', (-3.15, 3.65, -0.20), (-0.50, -0.30, -0.80), (0.70, -0.20, 0.66), -8),
    (18, 'smooth', (-2.78, 4.98, -0.85), (-0.70, -0.70, -0.30), (0.40, 0.05, 0.92), -26),
    (20, 'smooth', (-2.76, 5.02, -0.92), (-0.70, -0.70, -0.30), (0.40, 0.05, 0.92), -30),
    (22, 'in', (-3.18, 4.25, -0.62), (-0.55, -0.40, -0.60), (0.42, 0.00, 0.90), -34),
    (24, 'linear', (-3.22, 2.80, -0.12), (-0.35, 0.10, -0.80), (0.46, -0.10, 0.88), -34),
)


def gug_talons(sk, mod):
    """The rake: it turns its whole trunk to its right and draws the right pair up and back behind the shoulder, the talons spread, the head
    left looking at you (the tell); held there; then the hips swing round, the trunk after them and stooping, and the two paws come over
    and down and across before it one above the other, palms first, the wrists laid back and then thrown forward; they run on past its
    left knee and it turns after them, and sways back."""
    c, r, m = begin('gug_talons', mod, sk)
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    c.key(0, **r)
    wind = dict(r, hips=(-0.10, -0.15, -0.10), hips_rot=(10, -14, 3), spine=(8, -10, 2), chest=(7, -16, 4), face=(3, 3, -7), claspR=(-1.0,), curlR=(34,),
                scapR=(0, 6, -8), hangL=r['hangL'] + [0.05, 0.12, 0.34], curlL=(30,), **gaping(9.0), **eyed(1.06, 0.01, 0.02))
    for name in ('hungR', 'handR', 'elbowR', 'palmR', 'wristR'):
        wind.pop(name, None)  # (the arm that strikes is keyed on its own: out to the side, up, over)
    c.key(5, ease='smooth', hungR=(0.0,))
    for f, ease, hand, elbow, palm, back in RAISED:
        c.key(f, ease=ease, handR=hand, elbowR=elbow, palmR=palm, wristR=(back, 0))
    c.key(12, ease='smooth', **wind)
    held = dict(wind, hips=(-0.15, -0.21, -0.13), hips_rot=(9, -20, 4), spine=(7, -13, 3), chest=(6, -22, 6), face=(5, 2, -11), curlR=(6,), fanR=(13,),
                scapR=(0, 4, -16), splayR=(6,), hangL=r['hangL'] + [0.05, 0.20, 0.50], **gaping(15.0, 2.0), **eyed(1.10, 0.02, 0.05))
    c.key(19, ease='smooth', **held)
    c.key(22, ease='in', **dict(held, hips=(-0.08, -0.26, -0.05), hips_rot=(14, -15, 2), spine=(9, -12, 1), chest=(8, -22, 4)))
    c.key(24, ease='linear', **dict(held, hips=(0.0, -0.34, 0.04), hips_rot=(20, -9, 0), spine=(11, -11, 0), chest=(10, -19, 1), face=(8, -2, -6), scapR=(0, 6, -6)))
    last = None
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        ahead = min(1.0, p + 0.30)
        a = radians(90.0 - 120.0 * p)
        led = a - radians(30.0 * (1.0 - p))  # (the palms a little ahead of the way they go: cupped)
        out = centre(hit, f) * [1.0, 0.0, 1.0]
        keys = dict(r, hips=(0.02 + 0.13 * ahead, -0.42, 0.15), hips_rot=(25, -12 + 28 * ahead, -3 + 6 * p), spine=(13, -9 + 20 * ahead, 0), chest=(12, -13 + 33 * p, -5 + 9 * p),
                    face=(10, -4 + 6 * p, -4 + 8 * p), handR=out * 0.7 + [0.0, 1.5, 0.0], palmR=(cos(led), -0.18, sin(led)), claspR=(-1.0,), curlR=(12 + 24 * p,), fanR=(11 - 6 * p,),
                    splayR=(6,), wristR=(-30 + 46 * p, 0), elbowR=(-0.55 * cos(a), 0.65, -0.55 * sin(a) - 0.2), scapR=(0, 6 - 16 * p, 0),
                    hangL=r['hangL'] + [0.24 * p, 0.10, 0.42 - 0.85 * p], curlL=(30,), **gaping(17.0, 3.0), **eyed(1.10, 0.02, 0.05))
        keys = meet(mod, sk, keys, 'R', out * (1.0 - 1.22 / np.linalg.norm(out)) + [0.0, 1.08, 0.0])
        c.key(f, ease='in' if f == h0 else 'linear', **keys)
        last = keys
    past = dict(last, hips=(0.19, -0.37, 0.12), hips_rot=(20, 22, 4), spine=(12, 15, 2), chest=(11, 29, 6), face=(10, 2, 9), handR=(1.55, 1.62, 1.95), palmR=(0.05, -0.75, -0.6),
                elbowR=(-0.5, 0.5, 0.5), wristR=(24, 0), curlR=(46,), scapR=(0, -12, 0), hangL=r['hangL'] + [0.30, 0.16, -0.52], **gaping(10.0))
    c.key(h1 + 5, ease='out', **past)
    c.key(h1 + 11, ease='smooth', **dict(past, hips=(0.13, -0.26, 0.05), hips_rot=(17, 14, 1), spine=(11, 10, 1), chest=(10, 18, 3), face=(7, 0, 4), handR=(0.62, 1.66, 1.95),
                                         wristR=(16, 0), curlR=(34,), palmR=(0.15, -0.45, -0.85), elbowR=(-0.8, 0.3, -0.1), hangL=r['hangL'] + [0.30, 0.12, -0.08], **gaping(4.0), **eyed()))
    back = dict(r, hips=(-0.03, -0.14, -0.05), hips_rot=(13, 2, -1), spine=(9, 1, 0), chest=(9, 1, -1), face=(5, 0, -3), handR=(-0.95, 1.60, 1.35), hungR=(0.35,), claspR=(-0.3,), curlR=(26,), hangL=r['hangL'] + [0.18, 0.06, 0.04])
    c.key(h1 + 18, ease='smooth', **back)
    c.key(n, ease='smooth', **r)
    c.key(h1 + 23, ease='smooth', hungR=(1.0,))
    return finish(c, mod, sk, m, 0.2)


def gug_fists(sk, mod):
    """The pounding: it draws itself up to its whole height, the left pair climbing over its head and shutting into two fists, the head
    tipped back to look down at you, the other pair out for the balance (the tell); it strains there; then it lets itself down behind
    them, hips and all, and the two fists come down on the ground before it, one a hair after the other; it sinks on over them and
    leans there, looks up, and heaves itself off them again."""
    c, r, m = begin('gug_fists', mod, sk)
    n = m['frames']
    h0, h1 = m['hit']['window']
    c.key(0, **r)
    dip = dict(r, hips=(0.05, -0.20, -0.02), hips_rot=(17, 5, -1), chest=(11, 3, 0), hangL=r['hangL'] + [0.10, 0.06, 0.18], curlL=(34,))
    c.key(6, ease='smooth', **dip)  # it sinks a little first, to rise
    rise = dict(r, hips=(0.05, -0.05, -0.10), hips_rot=(1, 4, 0), spine=(1, 3, 0), chest=(0, 6, 2), face=(5, -3, 2), hungL=(0.0,), handL=(1.95, 4.15, 0.80), elbowL=(0.9, -0.1, -0.35),
                palmL=(-0.1, -0.35, 0.9), claspL=(-1.0,), curlL=(48,), scapL=(0, 0, 8), hangR=r['hangR'] + [-0.14, 0.16, -0.20], fanR=(6,), **gaping(7.0), **eyed(1.03, 0.0, 0.02))
    c.key(11, ease='smooth', hungL=(0.0,))
    c.key(15, ease='smooth', **rise)
    top = dict(rise, hips=(0.07, -0.015, -0.14), hips_rot=(-6, 5, -2), spine=(-4, 4, -1), chest=(-7, 8, 3), face=(12, -2, 5), handL=(1.38, 5.95, 0.25), elbowL=(1.0, 0.1, 0.05),
               palmL=(0.0, -0.6, 0.8), curlL=(88,), thumbL=(24,), wristL=(-14, 0), scapL=(0, 0, 18), hangR=r['hangR'] + [-0.30, 0.34, -0.30], curlR=(8,), **gaping(16.0, 3.0), **eyed(1.10, 0.02, 0.05))
    c.key(24, ease='smooth', **top)
    c.key(30, ease='smooth', **dict(top, hips=(0.08, -0.005, -0.17), hips_rot=(-8, 6, -2), chest=(-9, 10, 4), handL=(1.36, 6.02, -0.02), wristL=(-24, 0), hangR=r['hangR'] + [-0.36, 0.42, -0.36],
                                    **gaping(20.0, 4.0), **eyed(1.12, 0.02, 0.06)))
    over = dict(top, palmL=(0.0, -0.8, 0.6), elbowL=(0.85, 0.4, -0.05), wristL=(-22, 0), face=(14, -1, 3), standL=(0.62, 2.90, 0.0))
    fall = {  # the frame: the hips' drop and drive, the bow of hips, spine and chest, how far over the arm is and how near straight: slowly, and then all its weight behind it
        33: ((0.05, -0.05, -0.10), (-3, 0, -5), 14, 0.93), 34: ((0.03, -0.09, -0.04), (3, 3, -1), 32, 0.95), 35: ((0.02, -0.16, 0.03), (11, 6, 2), 56, 0.96),
        36: ((0.0, -0.26, 0.10), (20, 9, 5), 84, 0.97), 37: ((-0.02, -0.38, 0.17), (30, 12, 9), 113, 0.97),
    }
    for f, (hips, bow, round_, straight) in fall.items():
        k = (f - 32) / 6.0
        keys = dict(over, hips=hips, hips_rot=(bow[0], 5 - 8 * k, -2), spine=(bow[1], 4 - 6 * k, 0), chest=(bow[2], 8 - 12 * k, 3 - 3 * k), palmL=(0.0, -cos(radians(round_ - 80)), sin(radians(80 - round_))),
                    elbowL=(0.85 - 0.45 * k, 0.4 + 0.4 * k, -0.05 - 0.4 * k), wristL=(-22 + 14 * k, 0), scapL=(0, 0, 18 - 14 * k))
        shoulder, _, length = gug_solve.reaching(sk, Channels({**mod.base(sk), **{n: np.asarray(v, float) for n, v in keys.items()}}), 'L')
        way = np.array([-0.05 - 0.20 * k, cos(radians(round_)), sin(radians(round_))])
        c.key(f, ease='in' if f == 33 else 'linear', **dict(keys, handL=shoulder + straight * length * way / np.linalg.norm(way), standL=(0.62, 2.90, 0.2 if f == 37 else 0.0)))
    fists = (np.array([0.0, -0.62, 0.78]), np.array([0.0, -0.78, -0.62]))  # shut and laid forward, the palms down and back
    down = dict(r, hips=(-0.03, -0.50, 0.22), hips_rot=(38, -4, -2), spine=(15, -3, 0), chest=(12, -5, 0), face=(20, 2, -2), hungL=(0.0,), handL=(0.62, 0.95, 2.80), palmL=(0, 0, -1),
                elbowL=(0.5, 0.5, -0.6), standL=(0.62, 2.90, 1.0), fingL=fists[0], downL=fists[1], curlL=(92,), thumbL=(30,), scapL=(0, 0, 4), hangR=r['hangR'] + [-0.34, 0.60, -0.55],
                curlR=(20,), toesL=(-4, 0, 0), toesR=(-4, 0, 0), belly=(10, 0, 0), **gaping(12.0), **eyed(1.0, 0.0, -0.01, 0.6))
    c.key(h0, ease='linear', **down)
    sunk = dict(down, hips=(-0.03, -0.60, 0.26), hips_rot=(42, -4, -2), spine=(17, -3, 0), chest=(14, -5, 0), face=(30, 2, -4), belly=(-6, 0, 0), hangR=r['hangR'] + [-0.24, 0.42, -0.20], **gaping(4.0))
    c.key(h0 + 4, ease='out', **sunk)
    lean = dict(down, hips=(-0.02, -0.55, 0.24), hips_rot=(39, -3, -1), face=(8, -3, 6), belly=(2, 0, 0), hangR=r['hangR'] + [-0.06, 0.10, 0.12], **gaping(7.0, 2.0), **eyed(1.05, 0.01, 0.04))
    c.key(h1 + 8, ease='smooth', **lean)
    c.key(h1 + 13, ease='smooth', **dict(lean, hips=(0.0, -0.46, 0.16), hips_rot=(33, 0, 0), face=(4, -2, 5)))
    c.key(h1 + 23, ease='smooth', **dict(r, hips=(0.02, -0.20, 0.0), hips_rot=(18, 3, 1), chest=(10, 3, 1), face=(1, -2, 3), hungL=(0.35,), handL=(1.35, 1.75, 1.55), standL=(0.62, 2.90, 0.0),
                                         curlL=(40,), wristL=(18, 0)))
    c.key(h1 + 29, ease='smooth', hungL=(1.0,))
    c.key(n, ease='smooth', **r)
    return finish(c, mod, sk, m, 0.8, lags=dict(LAGS, chest=1))


def _hold(r):
    """What the seizing ends in and the bite begins from: bowed over what the right pair holds, the left standing on its knuckles."""
    return dict(r, hips=(0.0, -0.40, 0.02), hips_rot=(31, 1, 0), spine=(13, 1, 0), chest=(10, 3, 0), face=(-5, 2, 7), hungR=(0.0,), handR=(-0.42, 1.62, 1.95), palmR=(0.15, -0.8, -0.5),
                elbowR=(-0.9, 0.25, -0.35), claspR=(1.0,), splayR=(-2.0,), curlR=(45,), curlRA=(-14,), curlRB=(14,), thumbR=(16,), wristR=(5, 0), hungL=(0.0,), standL=(1.66, 1.92, 1.0),
                **gaping(30.0, 3.0), **eyed(1.08, 0.02, 0.05))


def gug_seize(sk, mod):
    """The seizing: the right pair lifted and drawn back with its two paws spread wide apart, while the left is let down onto its knuckles and
    takes the weight, the head cocked (the tell); then it bows in over you and the pair goes out low and shuts, palm to palm, the talons
    closing round behind; it draws what it has in under its face, and the face begins to part."""
    c, r, m = begin('gug_seize', mod, sk)
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    c.key(0, **r)
    lift = dict(r, hips=(-0.05, -0.20, -0.09), hips_rot=(16, -7, 1), spine=(10, -5, 0), chest=(9, -9, 2), face=(6, 3, 8), hungR=(0.0,), handR=(-2.20, 2.25, 0.05), elbowR=(-0.8, 0.1, -0.55),
                palmR=(0.2, -0.7, 0.2), claspR=(0.55,), splayR=(12,), curlR=(10,), fanR=(8,), wristR=(-12, 0), hangL=r['hangL'] + [-0.08, 0.02, 0.42], **gaping(8.0), **eyed(1.04, 0.0, 0.03))
    c.key(6, ease='smooth', hungR=(0.0,))
    c.key(12, ease='smooth', **lift)
    c.key(15, ease='smooth', standL=(1.66, 1.92, 0.0))
    gather = dict(lift, hips=(-0.05, -0.36, -0.02), hips_rot=(29, -11, 0), spine=(12, -8, 0), chest=(10, -13, 2), face=(12, 4, 13), handR=(-2.26, 2.05, 0.25), splayR=(17,), curlR=(4,), fanR=(12,),
                  wristR=(-24, 0), standL=(1.66, 1.92, 1.0), **gaping(13.0, 3.0), **eyed(1.08, 0.01, 0.05))
    c.key(23, ease='smooth', **gather)
    c.key(27, ease='smooth', **dict(gather, hips=(-0.06, -0.38, -0.05), chest=(9, -16, 3), handR=(-2.32, 2.02, 0.12)))
    c.key(30, ease='in', handR=(-2.20, 1.72, 1.35))  # (out round its own flank)
    keys = None
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        shut = smooth((p - 0.10) / 0.75)
        keys = dict(_hold(r), hips=(0.0, -0.48 + 0.02 * p, 0.20), hips_rot=(38, -5 + 8 * p, 0), spine=(14, -5 + 7 * p, 0), chest=(11, -6 + 13 * p, 0), face=(16 - 8 * p, 3, 6),
                    handR=(-0.9 + 0.7 * p, 1.5, 2.5), claspR=(0.55 + 0.45 * shut,), splayR=(17.0 - 19.0 * shut,), curlR=(4.0 + 41.0 * shut,), curlRA=(-14.0 * shut,), curlRB=(14.0 * shut,), fanR=(12.0 - 10.0 * shut,), wristR=(-20.0 + 25.0 * shut, 0),
                    palmR=(0.1, -0.85, -0.45), **gaping(15.0 + 5.0 * p), **eyed(1.08, 0.02, 0.05))
        keys = meet(mod, sk, keys, 'R', (-1.02 + 1.10 * smooth(p * 1.15), 1.12, 2.86 - 0.10 * p))
        c.key(f, ease='in' if f == h0 else 'linear', **keys)
    drawn = meet(mod, sk, _hold(r), 'R', (-0.02, 1.16, 2.36))
    c.key(h1 + 5, ease='smooth', **dict(drawn, hips=(0.0, -0.44, 0.08), hips_rot=(34, 2, 0), face=(2, 2, 6), **gaping(24.0)))
    c.key(n, ease='smooth', **drawn)
    return finish(c, mod, sk, m, 1.3, lags={k: min(v, 2) for k, v in LAGS.items()})


def _strides(c, m, steps):
    """Each foot kept where it stood while the simulation carries the body on over the move's `motion`, until it steps (from, to, how high)."""
    (w0, w1), far = m['motion']['window'], m['motion']['distance']

    def gone(f):
        return far * min(1.0, max(0.0, (f - w0) / (w1 - w0)))

    def layer(f, ch):
        for foot, (a, z, high) in steps.items():
            t = min(1.0, max(0.0, (f - a) / (z - a)))
            off = -gone(min(f, a)) if f <= a else (-gone(a) * (1.0 - smooth(t)) + (gone(w1) - gone(f)) * smooth(t) if f < z else gone(w1) - gone(f))
            if f > a and f < z:
                off -= (gone(f) - gone(a)) * (1.0 - smooth(t))
            up = sin(np.pi * t)
            ch.add(foot, (0.0, high * up, off))
            ch.add(foot + '_rot', (13.0 * up, 0.0, 0.0))
    c.layer(layer)
    return gone


def _bowed(mod, sk, keys, target, most=0.5, rounds=6):
    """`keys` with the hips moved (up or down, ahead or back) so that the mouth comes to `target`."""
    out = {k: np.asarray(v, float) for k, v in keys.items()}
    start = out['hips'].copy()
    for _ in range(rounds):
        miss = (np.asarray(target, float) - point(mod, sk, out, 'mouth')) * [0.4, 1.0, 1.0]
        go = out['hips'] + miss - start
        out['hips'] = start + go * min(1.0, most / max(float(np.linalg.norm(go)), 1e-6))
    return out


def gug_jaws(sk, mod):
    """The bite: from the seizing, the head rears off what the pair holds and the mouth comes open from crown to chin, both eyes standing out
    at its sides (the tell); then the whole trunk is let down behind it and the two halves shut on it from either side; it wrenches the
    head one way and the other with the teeth in, tears off upward, lets go, and chews, the halves grinding, as it rises off its knuckles."""
    c, r, m = begin('gug_jaws', mod, sk)
    n = m['frames']
    h0, h1 = m['hit']['window']
    hold = meet(mod, sk, _hold(r), 'R', (-0.02, 1.16, 2.36))
    c.key(0, **hold)
    rear = dict(hold, hips=(0.02, -0.36, -0.06), hips_rot=(25, 3, -1), spine=(10, 2, 0), chest=(6, 4, -2), face=(-15, 5, -9), belly=(-5, 0, 0), **gaping(42.0, 5.0), **eyed(1.25, 0.04, 0.09))
    c.key(9, ease='smooth', **meet(mod, sk, rear, 'R', (0.0, 1.20, 2.28)))
    wide = dict(rear, hips=(0.02, -0.35, -0.10), hips_rot=(23, 4, -1), face=(-19, 6, -12), **gaping(48.0, 6.0), **eyed(1.32, 0.05, 0.10))
    c.key(15, ease='smooth', **meet(mod, sk, wide, 'R', (0.02, 1.22, 2.26)))
    bow = dict(hold, hips=(0.0, -0.50, 0.12), hips_rot=(44, 0, 0), spine=(17, 0, 0), chest=(14, 0, 0), face=(30, 0, 0), belly=(6, 0, 0), standL=(1.76, 1.78, 1.0), kneeL=(0.08, 0.1, 1.0), **eyed(1.15, 0.03, 0.05))
    grip = (-0.02, 0.92, 2.26)
    bites = {  # the frame: where the mouth is, the way it is wrenched, how wide the halves stand
        h0: ((0.0, 1.88, 2.30), (30, 0, 0), gaping(40.0, 2.0)), h0 + 2: ((0.0, 1.82, 2.34), (33, 0, 2), gaping(5.0)), h0 + 4: ((0.10, 1.80, 2.32), (32, 11, 13), gaping(3.0, 0.0, 4.0)),
        h1 + 1: ((-0.08, 1.84, 2.28), (30, -10, -13), gaping(4.0, 0.0, -4.0)), h1 + 5: ((0.08, 1.92, 2.22), (26, 10, 12), gaping(3.0, 0.0, 5.0)),
    }
    for f, (at, way, mouth) in bites.items():
        keys = _bowed(mod, sk, dict(bow, face=way, hips_rot=(44, 0.35 * way[1], 0.2 * way[2]), chest=(14, 0.5 * way[1], 0.35 * way[2]), **mouth), at)
        c.key(f, ease='in' if f in (h0, h0 + 2) else 'smooth', **meet(mod, sk, keys, 'R', grip))
    tear = dict(hold, hips=(0.03, -0.38, 0.04), hips_rot=(29, 5, -2), spine=(12, 4, 0), chest=(8, 7, -3), face=(-8, 14, -12), belly=(-6, 0, 0), standL=(1.66, 1.58, 1.0), **gaping(13.0, 4.0), **eyed(1.12, 0.02, 0.07))
    c.key(h1 + 12, ease='out', **meet(mod, sk, tear, 'R', (-0.35, 1.05, 2.10)))
    chew = dict(tear, hips=(0.02, -0.30, 0.0), hips_rot=(24, 3, -1), chest=(9, 3, 0), face=(2, 5, -4), claspR=(0.5,), splayR=(4,), curlR=(22,), curlRA=(-4,), curlRB=(4,), handR=(-0.95, 1.60, 1.60), **gaping(4.0, 0.0, -6.0), **eyed(1.0, 0.0, 0.02))
    c.key(h1 + 18, ease='smooth', **chew)
    c.key(h1 + 20, ease='smooth', standL=(1.66, 1.58, 1.0))
    c.key(h1 + 25, ease='smooth', **dict(r, hips=(0.0, -0.17, -0.03), hips_rot=(16, 1, 0), face=(6, 1, 2), hungR=(0.5,), handR=(-1.30, 1.65, 1.05), claspR=(0.1,), curlR=(24,), curlRA=(0,), curlRB=(0,),
                                         standL=(1.66, 1.58, 0.25), **gaping(6.0, 0.0, 6.0)))
    c.key(h1 + 30, ease='smooth', standL=(1.66, 1.58, 0.0), hungL=(1.0,), hungR=(1.0,), **gaping(2.0, 0.0, -4.0))
    c.key(n, ease='smooth', **r)
    gone = _strides(c, m, {'footR': (17, 28, 0.16), 'footL': (h1 + 3, h1 + 14, 0.13)})
    del gone
    finish(c, mod, sk, m, 2.1, face=0.8, lags={'belly': 3}, plant=())
    c.plant('footL', 0, 15)
    c.plant('footR', 0, 15)
    c.plant('footR', 29, n)
    c.plant('footL', h1 + 15, n)
    return c


def made():
    import gug_far as far
    return (gug_talons, gug_fists, gug_seize, gug_jaws, *far.made())
