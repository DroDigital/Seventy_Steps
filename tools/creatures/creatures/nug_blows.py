"""
Nug's blows (docs/creature_models/nug.md; the Phase 15 review §48; data/bossMovesDeep.ts), each on its move's frames, what strikes held
inside the game's hit sphere on every frame the simulation opens it (check.py). The two forelimbs take different weights: the maw is
pitched forward on folding forelegs and closes slowly from the sides; the first pound is the left fist's, raised above its own shoulder
with the claws up and brought down before the left foot while the right forelimb bears it all, set wide and open; the second is the right
fist's, the shoulder rolled through behind it, the elbow bent; the drone is a narrow opening with the throat pulsing in it; the rumble is
the rump dropped between the hind feet; the roll is led by the right shoulder with the maw shut and covered by the ridge, the limbs
tucked; the burst compresses the flanks and throws the side folds open; the boils swell the back's knots one after another. Where the game
carries it forward (`motion`), the planted feet are kept where they stand on the ground and step after. Invented to fit (the sheet).
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from biped_blow import centre, point
from keykit import Clip
from nug_clips import CONTACTS, GAME, KNOTS, ONE, SHUT, bump, gape, hermite, rest, smooth

MOVES = GAME['moves']


def _bring(mod, sk, keys, anchor, target, most=0.6, rounds=6):
    """`keys` with the hips carried (up to `most` metres from where the keys had them) so that `anchor` comes to `target`."""
    out = dict(keys)
    start = np.asarray(out.get('hips', (0.0, 0.0, 0.0)), float)
    for _ in range(rounds):
        miss = np.asarray(target, float) - point(mod, sk, out, anchor)
        if np.linalg.norm(miss) < 0.01:
            break
        go = np.asarray(out['hips'], float) + miss - start
        n = float(np.linalg.norm(go))
        out['hips'] = start + go * min(1.0, most / max(n, 1e-6))
    return out


def _fist(mod, sk, keys, s, anchor, target, rounds=4):
    """`keys` with the `s` wrist moved so that `anchor` (a point its hand carries) comes to `target`."""
    out = dict(keys)
    for _ in range(rounds):
        miss = np.asarray(target, float) - point(mod, sk, out, anchor)
        if np.linalg.norm(miss) < 0.005:
            break
        out['hand' + s] = np.asarray(out['hand' + s], float) + miss
    return out


def _planted(c, limbs=CONTACTS):
    for limb in limbs:
        c.plant(limb, 0, c.frames)


def _swing(c, limb, a, z, at, to, lift):
    """Limb `limb` lifted at frame a from `at` and set down at frame z on `to`, its sole tipped through the swing."""
    c.key(a, ease='linear', **{limb: at, limb + '_rot': (0.0, 0.0, 0.0)})
    for k in range(1, 6):
        t = k / 6
        up = lift * sin(pi * t) ** 1.2
        c.key(a + (z - a) * t, ease='linear', **{limb: at + (to - at) * hermite(t, 0.0, 1.0, 0.0, 0.0) + [0.0, up, 0.0],
                                                 limb + '_rot': ((-20.0 if limb.startswith('hand') else 16.0) * sin(pi * t), 0.0, 0.0)})
    c.key(z, ease='linear', **{limb: to, limb + '_rot': (0.0, 0.0, 0.0)})


def _carried(c, r, w0, w1, dist, steps):
    """The ground the game carries it over (`dist` metres between frames w0 and w1, evenly): the forefeet kept where they stand on it
    as the bulk goes on over them (back by what it has travelled), then stepped forward again under it between the frames `steps`
    gives them [limb: (from, to)]; the hind feet pushing off as it goes and brought on with it (stepped in the window, between the frames
    `steps` gives them); each planted where it stands."""
    for limb in CONTACTS:
        a, z = steps[limb]
        home = np.asarray(r[limb], float)
        c.key(0, **{limb: home, limb + '_rot': (0.0, 0.0, 0.0)})
        if limb.startswith('hand'):
            for f in range(w0, w1 + 1):
                c.key(f, ease='linear', **{limb: home - [0.0, 0.0, dist * (f - w0) / (w1 - w0)]})
            back = home - [0.0, 0.0, dist]
            _swing(c, limb, a, z, back, home, 0.45)
            c.plant(limb, 0, w0)
            c.plant(limb, w1 + 1, a)
        else:  # (lifted as the ground under it has gone back by so much, and set down at home under the bulk carried on)
            c.key(w0, ease='linear', **{limb: home})
            _swing(c, limb, a, z, home - [0.0, 0.0, dist * (a - w0) / (w1 - w0)], home, 0.26)
            c.plant(limb, 0, w0)
        c.plant(limb, z, c.frames)


def nug_maw(sk, mod):
    """The maw: gathered back and the ridge lifted aside, the maw opening wide and slow on its red inside; then the forelegs fold and the
    whole mass is pitched forward and down onto the prey as the game carries it on, and the lips close on it from the sides, slowly,
    the crown swung across with the arc; it shuts, and rises back."""
    m, hit = MOVES['nug_maw'], MOVES['nug_maw']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    (w0, w1), dist = m['motion']['window'], m['motion']['distance']
    b = mod.base(sk)
    c = Clip('nug_maw', f, base=b)
    r = rest(b)
    trunk = {k: v for k, v in r.items() if k not in CONTACTS and k[:-4] not in CONTACTS}
    c.key(0, **trunk)
    gather = dict(trunk, hips=(0.0, -0.06, -0.18), hips_rot=(-3, 0, 0), chest=(-3, 0, 0), head=(-3, 0, 0), **gape(9.0),
                  scale_throat=ONE * 1.1, beak0=(-10, 0, 0), beak1=(-4, 0, 0))
    c.key(12, ease='smooth', **gather)
    wide = dict(trunk, hips=(0.0, -0.12, 0.1), hips_rot=(7, 0, 0), spine=(4, 0, 0), chest=(8, 0, 0), head=(6, -3, 0), **gape(24.0),
                scale_throat=ONE * 1.22, beak0=(-16, 0, 0), beak1=(-6, 0, 0), beak2=(-4, 0, 0))
    c.key(26, ease='smooth', **wide)
    c.key(h0 - 3, ease='in', **dict(wide, **gape(27.0), hips_rot=(9, -4, 0), chest=(10, -3, 0)))
    for fr in range(h0, h1 + 1):  # the lips close over the window (and on after it: slowly)
        u = (fr - h0) / (h1 - h0)
        keys = dict(wide, **gape(27.0 - 16.0 * u), hips_rot=(10, -4 + 8 * u, 0), chest=(11, -3 + 6 * u, 0), head=(7, -3 + 6 * u, 0),
                    scale_throat=ONE * (1.22 - 0.08 * u))
        c.key(fr, ease='linear', **_bring(mod, sk, keys, 'maw', centre(hit, fr) + [0.0, 0.55, -0.55], most=0.5))
    shut = dict(wide, hips=(0.0, -0.16, 0.3), hips_rot=(9, 2, 0), chest=(10, 2, 0), head=(6, 2, 0), **gape(SHUT),
                scale_throat=ONE * 0.95, beak0=(-4, 0, 0), beak1=(2, 0, 0), beak2=(4, 0, 0))
    c.key(h1 + 6, ease='out', **shut)
    c.key(h1 + 18, ease='smooth', **dict(shut, hips=(0.0, -0.12, 0.16), hips_rot=(4, 0, 0), chest=(4, 0, 0), head=(2, 0, 0), **gape(1.0)))
    c.key(f, ease='smooth', **trunk)
    _carried(c, r, w0, w1, dist, {'handL': (h1 + 6, h1 + 16), 'handR': (h1 + 10, h1 + 20), 'footL': (w0 + 2, w1 + 1), 'footR': (w0 + 5, w1 + 4)})
    c.mark(hit0=h0, hit1=h1)
    return c


def pound_held(sk, mod):
    """Where the first pound leaves it and the second takes up: the left fist back on its forefoot, the bulk leant onto it, the right
    shoulder drawn back for the second."""
    r = rest(mod.base(sk))
    return dict(r, hips=(0.08, -0.08, 0.06), hips_rot=(3, 6, -2), spine=(2, 4, 0), chest=(3, 6, 0), head=(2, -4, 0), **gape(5.0),
                clavR=(0, -8, 0), scale_foldR=np.array([1.06, 1.0, 1.04]))


def nug_pound(sk, mod):
    """The first pound: the bulk leans off onto the right forelimb, set wide and bearing it all, open to a blade (the hold); the left
    fist is lifted off its forefoot and raised above its own shoulder, the claws forward and up; it comes down before the left foot on
    the game's frames, palm down, and strikes the ground; it is set back on its forefoot as the bulk swings onto it for the second."""
    m, hit = MOVES['nug_pound'], MOVES['nug_pound']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('nug_pound', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    lean = dict(r, hips=(-0.14, -0.04, -0.04), hips_rot=(-2, -4, 3), spine=(-1, -2, 2), chest=(-2, -6, 3), head=(-2, 6, -2), **gape(6.0),
                clavR=(0, 0, 4))
    c.key(8, ease='smooth', **dict(lean, handL=hl + [0.0, 0.3, -0.05], handL_rot=(-30, 0, 0)))
    raised = dict(lean, hips=(-0.16, 0.06, -0.12), hips_rot=(-5, -6, 4), chest=(-6, -10, 4), head=(-4, 8, -2), **gape(9.0), clavL=(-10, 0, 8),
                  handL=np.array([1.85, 5.15, 0.85]), handL_rot=(-95, -10, 0), scale_throat=ONE * 1.1)
    c.key(20, ease='smooth', **raised)
    c.key(h0 - 9, ease='smooth', **dict(raised, handL=np.array([1.75, 5.35, 0.75]), handL_rot=(-100, -10, 0), chest=(-7, -11, 4)))  # the hold (left 7 frames before the fist's place over the ground: the arm falls, it does not snap)
    down = dict(lean, hips=(0.02, -0.12, 0.2), hips_rot=(6, -10, 2), spine=(3, -4, 1), chest=(9, -14, 2), head=(5, 8, 0), **gape(12.0),
                clavL=(8, -6, -4), handL_rot=(10, -18, 0))
    for fr in range(h0 - 2, h1 + 2):
        u = min(1.0, max(0.0, (fr - (h0 - 2)) / (h1 + 1 - (h0 - 2))))
        y = 2.35 - 2.05 * u * u
        keys = dict(down, handL_rot=(-60 + 70 * u, -18, 0))
        c.key(fr, ease='linear' if fr > h0 - 2 else 'in', **_fist(mod, sk, keys, 'L', 'fistL', (0.55, y, 2.72)))
    struck = c.at(h1 + 1)
    c.key(h1 + 5, ease='out', **dict(down, handL=np.asarray(struck['handL'], float) + [0.0, 0.05, 0.0], handL_rot=(10, -18, 0),
                                     hips=(0.02, -0.16, 0.22)))
    held = pound_held(sk, mod)
    c.key(h1 + 11, ease='smooth', **dict(held, handL=hl + [-0.4, 0.45, 0.4], handL_rot=(-24, -8, 0), hips=(0.0, -0.06, 0.1)))
    c.key(f - 2, ease='in', **dict(held, handL=hl))
    c.key(f, ease='linear', **held)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handR', 0, f)
    c.plant('handL', f - 2, f)
    c.mark(hit0=h0, hit1=h1, handL=f - 2)
    return c


def nug_pound_2(sk, mod):
    """The second pound: from where the first left it the right shoulder is drawn back and the fist lifted off its forefoot, then rolled
    through behind the fist as it comes down far ahead, the elbow bent and the chest wrung round to the left; the fist strikes the ground
    and is set back on its forefoot as the bulk rises."""
    m, hit = MOVES['nug_pound_2'], MOVES['nug_pound_2']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('nug_pound_2', f, base=b)
    r = rest(b)
    hr = r['handR']
    held = pound_held(sk, mod)
    c.key(0, **held)
    up = dict(held, hips=(0.1, 0.02, -0.06), hips_rot=(-3, 8, -3), chest=(-5, 12, -3), head=(-3, -6, 0), **gape(8.0), clavR=(-8, -14, -6),
              handR=hr + [0.4, 2.0, 0.6], handR_rot=(-80, 14, 0), scale_throat=ONE * 1.12)
    c.key(12, ease='smooth', **up)
    c.key(h0 - 10, ease='smooth', **dict(up, handR=hr + [0.55, 2.35, 0.85], handR_rot=(-95, 14, 0), chest=(-6, 14, -3)))
    c.key(h0 - 7, ease='smooth', **dict(up, handR=hr + [0.6, 2.4, 0.95], handR_rot=(-90, 14, 0), chest=(-6, 14, -3)))
    through = dict(held, hips=(0.0, -0.16, 0.32), hips_rot=(8, 14, 2), spine=(4, 6, 1), chest=(12, 20, 2), head=(6, -10, 0), **gape(14.0),
                   clavR=(10, 16, 4), scale_foldR=np.array([1.12, 1.02, 1.06]))
    path = ((h0 - 6, (-1.7, 3.2, 1.8)), (h0 - 3, (-1.1, 2.7, 2.7)), (h0, (-0.75, 2.0, 3.2)), (h0 + 2, (-0.65, 1.4, 3.4)),
            (h1, (-0.6, 0.6, 3.45)), (h1 + 1, (-0.6, 0.32, 3.45)))  # (rolled through from behind and above, then down far ahead)
    times = [p[0] for p in path]
    hold = dict(up, handR=hr + [0.55, 2.35, 0.85], handR_rot=(-95, 14, 0), chest=(-6, 14, -3))
    for fr in range(h0 - 6, h1 + 2):
        at = np.array([np.interp(fr, times, [p[1][k] for p in path]) for k in range(3)])
        u = (fr - (h0 - 6)) / (h1 + 1 - (h0 - 6))
        w = smooth(0.0, 0.55, u)  # (the trunk wrung round into it over the first half of the swing)
        keys = {k: np.asarray(hold[k], float) + (np.asarray(through[k], float) - np.asarray(hold[k], float)) * w for k in through}
        keys['handR_rot'] = (-80 + 90 * u, 14, 0)
        c.key(fr, ease='linear', **_fist(mod, sk, keys, 'R', 'fistR', at))
    struck = c.at(h1 + 1)
    c.key(h1 + 6, ease='out', **dict(through, handR=np.asarray(struck['handR'], float) + [0.0, 0.01, 0.0], handR_rot=(10, 14, 0),
                                     hips=(0.0, -0.2, 0.36)))
    c.key(h1 + 18, ease='smooth', **dict(through, hips=(0.0, -0.2, 0.35), **gape(4.0),
                                         handR=np.asarray(struck['handR'], float) + [0.0, 0.01, 0.0], handR_rot=(10, 14, 0)))
    c.key(h1 + 30, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.06), handR=hr + [-0.6, 0.5, 0.9], handR_rot=(-20, 6, 0)))
    c.key(f - 8, ease='in', **dict(r, handR=hr))
    c.key(f, ease='smooth', **r)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.plant('handL', 0, f)
    c.plant('handR', h1 + 6, h1 + 18)
    c.plant('handR', f - 8, f)
    c.mark(hit0=h0, hit1=h1, handR=f - 8)
    return c


def nug_drone(sk, mod):
    """The drone: the bulk drawn up a little and the crown tipped back, the maw parted only narrowly; then the note, all through the
    window the game weighs the mind, the throat pulsing red in the narrow opening and the folds trembling, the opening widening a little
    as the note swells (the feelers rise: nug_writhe.py); it falls silent and the maw shuts."""
    m = MOVES['nug_drone']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk)
    c = Clip('nug_drone', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = dict(r, hips=(0.0, 0.08, -0.06), hips_rot=(-4, 0, 0), spine=(-2, 0, 0), chest=(-4, 0, 0), head=(-6, 0, 0), **gape(5.0),
                 scale_throat=ONE * 1.15, beak0=(-6, 0, 0))
    c.key(s0 - 12, ease='smooth', **drawn)
    c.key(s0, ease='out', **dict(drawn, **gape(6.0), scale_throat=ONE * 1.2))
    c.key(s1, ease='linear', **dict(drawn, **gape(9.0), hips=(0.0, 0.1, -0.07), head=(-7, 0, 0), scale_throat=ONE * 1.25))
    c.key(s1 + 14, ease='smooth', **dict(r, hips=(0.0, 0.02, -0.02), **gape(1.0)))
    c.key(m['frames'], ease='smooth', **r)

    def note(fr, ch):
        if not s0 - 4 <= fr <= s1 + 6:
            return
        w = bump(fr, s0 - 4, s1 + 6)
        ch['scale_throat'] = ch['scale_throat'] * (1.0 + 0.08 * w * sin(tau * fr / 9.0))
        for s, lag in (('L', 0.0), ('R', 1.4)):
            ch[f'scale_fold{s}'] = ch[f'scale_fold{s}'] * (1.0 + 0.03 * w * sin(tau * fr / 5.0 + lag))
        ch.add('chest', (0.4 * w * sin(tau * fr / 4.0), 0.0, 0.0))
    c.layer(note)
    _planted(c)
    c.mark(cry=s0)
    return c


def nug_rumble(sk, mod):
    """The rumble: the rump lifted high off the hind legs, the forefeet bearing it and the crown down (the tell); then dropped between the
    hind feet on the game's frame, the ring through the ground; it heaves and settles."""
    m = MOVES['nug_rumble']
    at = m['wave']['frame']
    b = mod.base(sk)
    c = Clip('nug_rumble', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    lifted = dict(r, hips=(0.0, 0.32, 0.12), hips_rot=(8, 0, 0), spine=(3, 0, 0), chest=(-2, 0, 0), head=(-3, 0, 0), **gape(5.0),
                  scale_throat=ONE * 1.08)
    c.key(at - 18, ease='smooth', **dict(lifted, hips=(0.0, 0.2, 0.08), hips_rot=(5, 0, 0)))
    c.key(at - 6, ease='smooth', **lifted)
    drop = dict(r, hips=(0.0, -0.32, -0.12), hips_rot=(-7, 0, 0), spine=(-2, 0, 0), chest=(3, 0, 0), head=(4, 0, 0), **gape(11.0),
                scale_throat=ONE * 0.9, scale_foldL=np.array([1.12, 0.92, 1.08]), scale_foldR=np.array([1.12, 0.92, 1.08]),
                beak1=(8, 0, 0), beak2=(10, 0, 0))
    c.key(at, ease='in', **drop)
    c.key(at + 8, ease='out', **dict(drop, hips=(0.0, -0.24, -0.1), **gape(6.0), beak1=(-4, 0, 0), beak2=(-6, 0, 0)))
    c.key(at + 22, ease='smooth', **dict(r, hips=(0.0, -0.08, -0.04), hips_rot=(-2, 0, 0), **gape(3.0)))
    c.key(m['frames'], ease='smooth', **r)
    _planted(c)
    c.mark(cast=at)
    return c


def nug_roll(sk, mod):
    """The roll: crouched low and gathered, the maw clenched and the ridge drawn in over it, the bulk wrung round to bring the right
    shoulder ahead (the feelers tucked: nug_writhe.py); then flung forward off the hind legs, the limbs drawn up under it, the right
    shoulder leading low all the way the game carries it; it comes down on its forefeet, the hind feet after, and gathers itself, its
    feet stepped back under it."""
    m, hit = MOVES['nug_roll'], MOVES['nug_roll']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    (w0, w1) = m['motion']['window']
    b = mod.base(sk)
    c = Clip('nug_roll', f, base=b)
    r = rest(b)
    hl, hr, fl, fr_ = (np.asarray(r[k], float) for k in CONTACTS)
    c.key(0, **r)
    covered = dict(**gape(SHUT * 1.6), beak0=(-18, 0, 0), beak1=(10, 0, 0), beak2=(14, 0, 0), scale_throat=ONE * 0.85)  # (the ridge brought up and folded back over the shut maw)
    crouch = dict(r, hips=(0.0, -0.3, -0.32), hips_rot=(-3, 10, 0), spine=(-1, 6, 0), chest=(2, 12, 0), head=(3, 4, 0), clavR=(4, 10, 0),
                  **covered)
    c.key(18, ease='smooth', **dict(crouch, hips=(0.0, -0.18, -0.2), hips_rot=(-2, 5, 0), chest=(1, 6, 0)))
    c.key(w0 - 4, ease='smooth', **crouch)
    c.key(w0, ease='smooth', **dict(crouch, hips=(0.0, -0.26, -0.26)))  # (the push begins: every foot still down)
    lead = dict(r, hips=(0.0, -0.05, 0.4), hips_rot=(10, 16, -4), spine=(4, 8, -2), chest=(10, 14, -3), head=(6, 6, -2), clavR=(8, 14, 2),
                **covered)
    flung = _bring(mod, sk, lead, 'shoulderR', (-0.8, 2.5, 2.1), most=0.9)
    tucked = dict(handL=hl + [-0.3, 0.75, 0.2], handR=hr + [0.3, 0.75, 0.3], footL=fl + [-0.2, 0.55, 0.45], footR=fr_ + [0.1, 0.55, 0.5],
                  handL_rot=(-30, 0, 0), handR_rot=(-30, 0, 0), footL_rot=(30, 0, 0), footR_rot=(30, 0, 0))
    c.key(w0 + 5, ease='out', **dict(flung, **tucked))
    for fr in range(h0, h1 + 1, 4):  # (the bulk bobbing a little as it goes)
        bob = 0.05 * sin(tau * (fr - h0) / 12.0)
        c.key(fr, ease='smooth', **dict(flung, **tucked, hips=np.asarray(flung['hips'], float) + [0.0, bob, 0.0]))
    c.key(h1, ease='smooth', **dict(flung, **tucked))
    land = dict(r, hips=(0.0, -0.28, 0.3), hips_rot=(8, 6, 0), chest=(6, 6, 0), head=(4, 2, 0), **gape(2.0), beak0=(2, 0, 0),
                handL=hl + [0.0, 0.0, 0.5], handR=hr + [0.0, 0.0, 0.5], footL=fl + [0.0, 0.3, 0.35], footR=fr_ + [0.0, 0.3, 0.35],
                footL_rot=(14, 0, 0), footR_rot=(14, 0, 0))
    c.key(h1 + 3, ease='in', **land)  # the forefeet come down
    settle = dict(land, hips=(0.0, -0.2, 0.18), footL=fl, footR=fr_, footL_rot=(0, 0, 0), footR_rot=(0, 0, 0), hips_rot=(4, 2, 0))
    c.key(h1 + 9, ease='in', **settle)  # the hind feet after
    c.key(h1 + 18, ease='smooth', **dict(settle, hips=(0.0, -0.08, 0.08), hips_rot=(2, 0, 0), chest=(2, 0, 0)))
    step = dict(handL=hl + [0.0, 0.0, 0.5], handR=hr + [0.0, 0.0, 0.5])
    c.key(h1 + 21, ease='smooth', **dict(r, **step, hips=(0.0, -0.06, 0.06)))
    c.key(h1 + 25, ease='smooth', **dict(r, handL=hl + [0.0, 0.32, 0.25], handL_rot=(-20, 0, 0), handR=step['handR']))
    c.key(h1 + 29, ease='in', **dict(r, handR=step['handR']))
    c.key(h1 + 33, ease='smooth', **dict(r, handR=hr + [0.0, 0.32, 0.25], handR_rot=(-20, 0, 0)))
    c.key(h1 + 37, ease='in', **r)
    c.key(f, ease='linear', **r)
    c.plant('handL', 0, w0)
    c.plant('handR', 0, w0)
    c.plant('footL', 0, w0)
    c.plant('footR', 0, w0)
    c.plant('handL', h1 + 3, h1 + 21)
    c.plant('handR', h1 + 3, h1 + 25)
    c.plant('footL', h1 + 9, f)
    c.plant('footR', h1 + 9, f)
    c.plant('handL', h1 + 29, f)
    c.plant('handR', h1 + 37, f)
    c.mark(hit0=h0, hit1=h1, handL=h1 + 3, footL=h1 + 9)
    return c


def nug_burst(sk, mod):
    """The burst: both flanks drawn in and the bulk squeezed down small, the folds clenched shut, the maw and the throat crushed (the
    tell); then the side folds thrown open on the game's frames, the bulk jolted up and out in one pressure all round; it lets go."""
    m, hit = MOVES['nug_burst'], MOVES['nug_burst']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('nug_burst', f, base=b)
    r = rest(b)
    c.key(0, **r)
    small = dict(r, hips=(0.0, -0.2, -0.04), hips_rot=(2, 0, 0), chest=(3, 0, 0), head=(3, 0, 0), **gape(SHUT * 1.5), scale_throat=ONE * 0.8,
                 scale_foldL=np.array([0.72, 0.96, 0.84]), scale_foldR=np.array([0.72, 0.96, 0.84]), clavL=(0, 0, -6), clavR=(0, 0, 6),
                 **{f'scale_{k}': ONE * 0.9 for k in KNOTS})
    c.key(h0 - 22, ease='smooth', **dict(small, hips=(0.0, -0.12, -0.02)))
    c.key(h0 - 4, ease='smooth', **small)
    open_ = dict(r, hips=(0.0, 0.12, 0.0), hips_rot=(-4, 0, 0), chest=(-5, 0, 0), head=(-5, 0, 0), **gape(16.0), scale_throat=ONE * 1.25,
                 scale_foldL=np.array([1.5, 1.18, 1.3]), scale_foldR=np.array([1.5, 1.18, 1.3]), foldL=(0, 0, -10), foldR=(0, 0, 10),
                 clavL=(0, 0, 4), clavR=(0, 0, -4), **{f'scale_{k}': ONE * 1.15 for k in KNOTS})
    c.key(h0, ease='snap', **open_)
    c.key(h1, ease='out', **dict(open_, hips=(0.0, 0.08, 0.0), scale_foldL=np.array([1.42, 1.14, 1.26]), scale_foldR=np.array([1.42, 1.14, 1.26])))
    c.key(h1 + 18, ease='smooth', **dict(r, hips=(0.0, -0.04, 0.0), **gape(4.0), scale_foldL=np.array([1.08, 1.02, 1.04]),
                                         scale_foldR=np.array([1.08, 1.02, 1.04])))
    c.key(f, ease='smooth', **r)
    _planted(c)
    c.mark(hit0=h0, hit1=h1)
    return c


def nug_boils(sk, mod):
    """The boils: the back's knots swell one after another, the crown bowed and the maw breathing hard (the tell); on the game's frame
    they burst together in a fountain of pale flecks, the back heaving up under them; they empty and settle."""
    m = MOVES['nug_boils']
    at = m['marks']['frame']
    b = mod.base(sk)
    c = Clip('nug_boils', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    bowed = dict(r, hips=(0.0, -0.06, 0.0), hips_rot=(3, 0, 0), chest=(4, 0, 0), head=(5, 0, 0), **gape(7.0), scale_throat=ONE * 1.1)
    c.key(at - 8, ease='smooth', **bowed)
    heave = dict(r, hips=(0.0, 0.08, -0.03), hips_rot=(-5, 0, 0), spine=(-4, 0, 0), chest=(-3, 0, 0), head=(-2, 0, 0), **gape(12.0),
                 scale_throat=ONE * 1.2)
    c.key(at, ease='snap', **heave)
    c.key(at + 16, ease='out', **dict(heave, hips=(0.0, 0.04, -0.02), hips_rot=(-2, 0, 0), **gape(5.0)))
    c.key(m['frames'], ease='smooth', **r)

    def swell(fr, ch):  # (each grows from its own frame, the last latest, and all let go together after the game's frame)
        for k, knot in enumerate(KNOTS):
            grow = 0.38 * min(1.0, max(0.0, (min(fr, at) - (4 + 6 * k)) / 12.0)) ** 1.5 * (1.0 - smooth(at, at + 7, fr))
            pop = 0.12 * bump(fr, at - 2, at + 6)
            empty = -0.12 * bump(fr, at + 4, m['frames'] - 6)
            ch[f'scale_{knot}'] = ch[f'scale_{knot}'] * (1.0 + grow + pop + empty + 0.03 * grow * sin(tau * fr / 6.0 + k))
    c.layer(swell)
    _planted(c)
    c.mark(cast=at)
    return c


def made():
    return (nug_maw, nug_pound, nug_pound_2, nug_drone, nug_rumble, nug_roll, nug_burst, nug_boils)
