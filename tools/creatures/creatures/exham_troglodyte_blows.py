"""
The Exham troglodyte's blows (docs/CREATURE_MODELS.md §8 to §10; its moveset is data/foeMovesLesser.ts, its sheet
docs/creature_models/movesets_phase3.md): each on its move's frames, what strikes inside the game's hit sphere on every frame the
simulation opens it (check.py), its four limbs stepping as the simulation carries it (exham_troglodyte_gait.carried). The gnaw: from
all fours its head is thrust out low and turned, the jaws wide, and snap shut as it sweeps across. The drag: it sinks back on its
haunches, springs, and both hands seize from its right round before it and drag what they hold down to the ground, the head going down
after it to feed (Delapore "crouching in the blackness over the plump, half-eaten body of Captain Norrys"). The frenzy: it rears off its
hands and flails both arms down across itself ("postures of daemoniac frenzy"); then it drops on its prey with its teeth. Its own; it
borrows nothing of the ghoul's (on hooves) or the corpse's (upright).
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, ease, place, polar, reachable
from keykit import Clip

from exham_troglodyte_clips import GAME
from exham_troglodyte_gait import carried

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))
REACH = 0.85  # how far out of the game's reach the drag's hands seize (the sphere's inner part)
OVER = 0.2  # how far over the sphere's middle they seize: over its own head
_ENDS = {}  # the frenzy's last key, which its second link begins on exactly


def _rest(b):
    return dict(ZERO, **{k: np.asarray(b[k], float) for k in ('handL', 'handR', 'wristL', 'wristR', 'curlL', 'curlR', 'elbowL', 'elbowR')})


def _mix(a, b, t):
    return {k: np.asarray(a[k], float) + (np.asarray(b[k], float) - np.asarray(a[k], float)) * t for k in a}


def trog_gnaw(sk, mod):
    m = GAME['moves']['trog_gnaw']
    f, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk)
    c = Clip('trog_gnaw', f, base=b)
    rest = dict(ZERO)
    c.key(0, **rest)
    c.key(9, ease='smooth', hips=(0.0, -0.07, -0.08), hips_rot=(4, 0, 0), spine=(2, 0, 0), chest=(4, -4, 0), neck=(8, -6, 0), head=(-8, -18, -4), jaw=(6, 0, 0))
    # (its head hangs at the bite's height as it is carried, so the thrust carries it level, not down: 2026-12-09, the Tripo body)
    out = dict(hips=(0.0, -0.09, 0.2), hips_rot=(4, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(-32, 0, 0), head=(4, 0, 0))  # (low: the legs stay bent)
    c.key(h0 - 3, ease='in', **dict(out, neck=(-24, -10, 0), head=(-4, -22, -6), jaw=(34, 0, 0)))  # thrust out, the jaws wide, turned to its right
    c.key(h0 + 2, ease='linear', **dict(out, neck=(-28, -2, 0), head=(0, -4, -2), jaw=(30, 0, 0)))
    c.key(h1, ease='out', **dict(out, neck=(-26, 10, 0), head=(-2, 18, 6), jaw=(2, 0, 0)))  # snapped shut as it sweeps across to its left
    c.key(h1 + 8, ease='smooth', hips=(0.0, -0.02, 0.08), hips_rot=(3, 0, 0), spine=(3, 0, 0), chest=(4, 4, 0), neck=(-12, 8, 0), head=(2, 14, 4), jaw=(16, 0, 0))
    c.key(h1 + 13, ease='smooth', jaw=(4, 0, 0))  # it gnaws at what it took
    c.key(h1 + 17, ease='smooth', jaw=(14, 0, 0))
    c.key(f, ease='smooth', **rest)
    carried(c, mod, sk, m['motion']['window'], m['motion']['distance'], {'handR': (10, 19), 'handL': (13, 22), 'footL': (15, 26), 'footR': (17, 28)})
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c.layer(reachable(mod, sk))


def trog_drag(sk, mod):
    m = GAME['moves']['trog_drag']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('trog_drag', f, base=b)
    rest = _rest(b)
    c.key(0, **rest)
    sunk = dict(rest, hips=(0.0, -0.1, -0.16), hips_rot=(-8, 4, 0), spine=(-2, 0, 0), chest=(2, 6, 0), neck=(4, -4, 0), head=(-6, -10, 0), jaw=(10, 0, 0))
    c.key(14, ease='smooth', **sunk)  # back on its haunches, gathering
    c.key(20, ease='smooth', **dict(sunk, hips=(0.0, -0.1, -0.17)))
    up = dict(sunk, hips=(0.0, -0.06, -0.06), hips_rot=(-26, 2, 0), spine=(-6, 0, 0), chest=(-6, 4, 0), neck=(14, -6, 0), head=(4, -8, 0), jaw=(30, 0, 0),
              handL=np.array([0.5, 1.0, 0.4]), handR=np.array([-0.55, 1.0, 0.35]), curlL=(30,), curlR=(30,), wristL=(0, 0, 0), wristR=(0, 0, 0),
              elbowL=(0.8, -0.2, -0.4), elbowR=(-0.8, -0.2, -0.4))
    up = mod.upright(up)
    c.key(h0 - 4, ease='in', **up)  # it springs, both hands up and open
    lunge = dict(up, hips=(0.0, -0.04, 0.12), hips_rot=(-10, 0, 0), spine=(2, 0, 0), chest=(4, 0, 0), neck=(8, 0, 0), head=(12, 0, 0), jaw=(34, 0, 0))
    for fr in range(h0, h1 + 1):  # both hands seize through the sphere from its right round before it
        p = (fr - h0) / (h1 - h0)
        # (the trunk swung round after them, the neck turned against it so the long head stays between the arms: turned as far as the
        # clay body's, the head swung into the left hand)
        keys = dict(lunge, hips_rot=(-10, 6 - 14 * p, 0), chest=(4, 4 - 10 * p, 0), neck=(8, -6 + 16 * p, 0), head=(12, -10 + 16 * p, 0),
                    curlL=(30 + 40 * p,), curlR=(30 + 40 * p,))
        keys = mod.upright(keys, 0.25)  # (a little reared as it lunges)
        a = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p
        # the right hand seizes through the sphere's first half and the left through its second, each sweeping half the arc it covers
        # (so neither arm turns faster than a frame of the body can follow) and neither crossing the body
        # (over its head, which hangs before its shoulders and ducks under them: 2026-12-09, the Tripo body)
        right = polar(40 + (a - 40) * 0.5 if a >= 20 else 30 + (a - 20) * 0.25, REACH * hit['reach'], hit['height'] + OVER)
        left = polar(min(a, 10) * 0.5 - 8, REACH * hit['reach'], hit['height'] + OVER) + [0.1, 0.0, 0.0]  # (on its own side)
        keys = place(mod, sk, keys, 'R', 'palmR', right, rounds=4)
        keys = place(mod, sk, keys, 'L', 'palmL', left, rounds=4)
        c.key(fr, ease='linear', **keys)
    # it drags what it seized down and back to the ground, and goes down after it to feed
    down = dict(rest, hips=(0.0, -0.1, 0.0), hips_rot=(8, -2, 0), spine=(4, 0, 0), chest=(8, -4, 0), neck=(-14, 0, 0), head=(8, 0, 0), jaw=(26, 0, 0),
                handL=np.asarray(b['handL']) + [-0.02, 0.06, 0.12], handR=np.asarray(b['handR']) + [0.02, 0.06, 0.16], curlL=(88,), curlR=(88,))
    c.key(h1 + 9, ease='smooth', **down)
    c.key(h1 + 14, ease='smooth', **dict(down, handL=b['handL'], handR=b['handR'], curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'],
                                         elbowL=b['elbowL'], elbowR=b['elbowR'], neck=(-16, 0, 0), head=(12, 2, 0), jaw=(8, 0, 0)))  # it bites at it
    c.key(h1 + 20, ease='smooth', neck=(-12, -4, 0), head=(6, -6, 2), jaw=(24, 0, 0))
    c.key(h1 + 25, ease='smooth', neck=(-15, 2, 0), head=(10, 4, 0), jaw=(6, 0, 0))
    c.key(h1 + 30, ease='smooth', jaw=(18, 0, 0))
    c.key(f, ease='smooth', **rest)
    carried(c, mod, sk, m['motion']['window'], m['motion']['distance'], {'handL': (21, h1 + 14), 'handR': (21, h1 + 14)}, lift=0.0)
    carried(c, mod, sk, m['motion']['window'], m['motion']['distance'], {'footL': (28, 41), 'footR': (31, 44)}, hold=False)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c.layer(reachable(mod, sk))


def trog_frenzy(sk, mod):
    m = GAME['moves']['trog_frenzy']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('trog_frenzy', f, base=b)
    rest = _rest(b)
    c.key(0, **rest)
    reared = dict(rest, hips=(0.0, -0.1, -0.1), hips_rot=(-48, 4, 0), spine=(-8, 0, 0), chest=(-8, 6, 0), neck=(26, -4, 0), head=(16, -6, 0), jaw=(30, 0, 0),
                  handL=np.array([0.4, 1.3, 0.3]), handR=np.array([-0.45, 1.34, 0.26]), curlL=(40,), curlR=(40,), wristL=(-30, 0, 0), wristR=(-30, 0, 0),
                  elbowL=(0.9, 0.2, -0.3), elbowR=(-0.9, 0.2, -0.3))
    c.key(4, ease='smooth', handL=np.array([0.56, 0.55, 0.52]), handR=np.array([-0.56, 0.55, 0.52]))  # (out round its belly as they rise)
    c.key(10, ease='out', **mod.upright(dict(reared, hips_rot=(-36, 2, 0), handL=np.array([0.48, 1.0, 0.42]), handR=np.array([-0.5, 1.04, 0.4]))))
    c.key(h0 - 3, ease='smooth', **mod.upright(reared))  # up on its knees, both arms high
    for fr in range(h0, h1 + 1):  # flailed down across itself, from its right round to its left
        p = ease((fr - h0) / (h1 - h0))
        keys = mod.upright(dict(reared, hips_rot=(-48 + 14 * p, 4 - 10 * p, 0), chest=(-8 + 14 * p, 6 - 22 * p, 0), neck=(26 - 10 * p, -4 + 14 * p, 0),
                                jaw=(30 + 8 * p, 0, 0), curlL=(40 + 40 * p,), curlR=(40 + 40 * p,)))
        at = centre(hit, fr) * [0.7, 1.0, 1.0] + [0.0, 0.04, -0.2]  # (drawn in toward its middle: the sphere is wide)
        late = p ** 3  # as the blow comes round to its left the right hand is carried before the left arm, not into it (selfhit.py, 2026-12-05)
        right = at + [-0.08 * p - 0.35 * late, -0.35 * late, 0.46 * p]  # (spent, it falls away down its right side)
        right[0] = min(right[0], 0.0)  # (the right hand kept before its own side: across, it lay in the heavy chest, 2026-12-09)
        keys = place(mod, sk, keys, 'R', 'palmR', right, rounds=4)
        left = at + [0.36 + 0.06 * late, 0.1, -0.06 - 0.08 * late]
        left[0] = max(left[0], 0.15)  # (and the left before its own: its long head is between them)
        keys = place(mod, sk, keys, 'L', 'palmL', left, rounds=4)
        c.key(fr, ease='linear', **keys)
    _ENDS['trog_frenzy'] = dict(keys, hips=np.asarray(keys['hips']) + [0.0, 0.025, 0.0], hips_rot=np.array([-30, -8, 0]) + mod.UPRIGHT['hips_rot'],
                                chest=(8, -18, 0), handL=np.asarray(keys['handL']) + [0.16, -0.12, -0.04],  # (off its folded legs a little: FOOT)
                                handR=np.asarray(keys['handR']) + [0.0, -0.14, 0.04])
    c.key(f, ease='out', **_ENDS['trog_frenzy'])
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, 6)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return c.layer(reachable(mod, sk))


def trog_frenzy_2(sk, mod):
    m = GAME['moves']['trog_frenzy_2']
    f, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk)
    c = Clip('trog_frenzy_2', f, base=b)
    if 'trog_frenzy' not in _ENDS:
        trog_frenzy(sk, mod)
    start = _ENDS['trog_frenzy']
    c.key(0, **start)
    c.key(4, ease='smooth', handR=np.asarray(start['handR']) + [-0.2, 0.0, 0.2], handL=np.asarray(start['handL']) + [-0.3, -0.1, 0.12])  # (the right arm out of its way first, the left elbow bent before it sweeps in)
    rest = _rest(b)
    # (carried level, as the gnaw: its head hangs at the bite's height, 2026-12-09)
    drop = dict(rest, hips=(0.0, -0.03, 0.18), hips_rot=(4, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(-32, 0, 0), head=(4, 0, 0), jaw=(36, 0, 0),
                handL=np.asarray(b['handL']) + [0.0, 0.0, 0.0], handR=np.asarray(b['handR']) + [0.0, 0.0, 0.0])
    half = _mix(start, dict(drop, hips_rot=(-14, -4, 0), chest=(0, -6, 0), neck=(0, 0, 0), head=(0, 0, 0)), 0.5)
    c.key(10, ease='smooth', **dict(half, handL=np.array([0.5, 0.52, 0.44]), handR=np.array([-0.5, 0.5, 0.46])))  # (the arms out round its body)
    c.key(h0, ease='in', **drop)  # it drops onto its prey, the jaws wide
    c.key(h1, ease='out', **dict(drop, hips=(0.0, -0.05, 0.2), neck=(-32, 0, 0), head=(8, 0, 0), jaw=(0, 0, 0)))  # and they crunch shut
    c.key(h1 + 10, ease='smooth', **dict(rest, hips=(0.0, -0.03, 0.1), hips_rot=(3, 0, 0), chest=(4, 0, 0), neck=(-16, 6, 0), head=(4, 10, 4), jaw=(14, 0, 0)))
    c.key(h1 + 16, ease='smooth', jaw=(2, 0, 0))
    c.key(f, ease='smooth', **dict(ZERO, **rest))
    carried(c, mod, sk, m['motion']['window'], m['motion']['distance'], {'handL': (0, h0 + 1), 'handR': (0, h0 + 3)}, lift=0.06)
    carried(c, mod, sk, m['motion']['window'], m['motion']['distance'], {'footL': (12, 26), 'footR': (14, 28)}, hold=False)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c.layer(reachable(mod, sk))


def made():
    return (trog_gnaw, trog_drag, trog_frenzy, trog_frenzy_2)
