"""
Nug's clips (docs/creature_models/nug.md; its Reference synthesis). A heaving mass on two clawed forelimbs and two hoofed hind legs, its
vertical maw parted by two lips that swing out at its sides, a red throat inside it, a bony ridge hung before it: at rest the maw breathes
in uneven pulses, never twice alike in a loop, the throat swelling behind each, the flanks' folds and the back's knots rising and settling
after; the two forelimbs take its weight by turns, the one bearing the more bending under it. Walking, each forefoot is set down and buries
the bulk's weight on its claws before the hind leg of its side follows; the turn is a three-point pivot, one limb lifted at a time while
three bear it. At half its health the maw folds almost shut and the feelers draw in (`phase`; nug_writhe.py), heard and bled; `arrive` is
its cutscene's (cutscenesDeep.ts `nug`): the mound breathing, a heave at 1.2 s, the throat at 1.8 s and the groan at 3.5 s. Its blows are
nug_blows.py, its stagger and death nug_fall.py; its feelers, eye stalks and hung tentacles move through every clip (nug_writhe.py). All
of the staging is invented to fit, and listed in the sheet.

Channels are jointed.py's: `handL` and `handR` are the wrists, `footL` and `footR` the ankles; the carried pose is the module's base. A lip
opens by its yaw (out at its side: the left's +, the right's -); the throat, the folds and the knots swell (`scale_<bone>`).
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

import nug_body

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['nug']
CONTACTS = ('handL', 'handR', 'footL', 'footR')
KNOTS = tuple(f'knot{k}' for k in range(len(nug_body.KNOTS)))
TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'head', 'lipL', 'lipR', 'throat', 'beak0', 'beak1', 'beak2', 'foldL', 'foldR',
         'clavL', 'clavR', *KNOTS)
SWELL = ('scale_throat', 'scale_foldL', 'scale_foldR', *[f'scale_{k}' for k in KNOTS])
ONE = np.array([1.0, 1.0, 1.0])
SHUT = -4.0  # degrees of yaw each lip is drawn in past its rest: the maw clenched


def hermite(s, p0, p1, m0, m1):
    s2, s3 = s * s, s * s * s
    return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1


def step(u, duty, half, lift):
    """A foot through one cycle at phase u: planted for `duty` of it, carried back `2 * half` by the ground, then swung forward: (along,
    up, how far through its swing)."""
    u %= 1.0
    if u < duty:
        return half - 2 * half * u / duty, 0.0, 0.0
    s = (u - duty) / (1 - duty)
    speed = max(-2 * half / duty * (1 - duty), -2 * half)
    return hermite(s, -half, half, speed, speed), lift * sin(pi * s) ** 1.2, s


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo))) if hi != lo else float(v >= hi)
    return t * t * (3 - 2 * t)


def bump(v, lo, hi):
    """Nought outside [lo, hi], up to one and down again inside it, eased."""
    return sin(pi * smooth(lo, hi, v)) if lo < v < hi else 0.0


def gape(open_):
    """The lips' yaws for a maw `open_` degrees open at each side."""
    return {'lipL': (0.0, open_, 0.0), 'lipR': (0.0, -open_, 0.0)}


def rest(b):
    """Every channel its clips key, as it is carried: a clip's first key and its last."""
    out = {k: (0.0, 0.0, 0.0) for k in TRUNK}
    for limb in CONTACTS:
        out[limb] = b[limb]
        out[limb + '_rot'] = (0.0, 0.0, 0.0)
    out = {k: np.asarray(v, float) for k, v in out.items()}
    for k in SWELL:
        out[k] = ONE.copy()
    return out


def _uneven(u):
    """The maw's breath at u through a loop: three pulses of their own sizes and lengths, each eased in and out (it loops)."""
    return 0.9 * bump(u, 0.04, 0.26) + 0.55 * bump(u, 0.34, 0.47) + 1.0 * bump(u, 0.58, 0.9)


def idle(sk, mod):
    """Crouched on all four and breathing: the maw parts in three uneven pulses a loop, the throat swelling a beat behind each and the
    ridge swinging after; the folds and the back's knots rise and settle late on each breath; the weight goes from the left forelimb to
    the right and back, the bearing elbow bending under it and the mass leaning onto it, the crown turned a little the other way."""
    n = 300
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)

    def life(f, ch):
        u = f / n
        a = tau * u
        breath = _uneven(u)
        late = _uneven((u - 0.035) % 1.0)
        weigh = sin(a)  # + on the left forelimb, - on the right
        ch.update(gape(1.5 + 7.0 * breath))
        ch['scale_throat'] = ONE * (1.0 + 0.1 * late)
        ch.add('throat', (3.0 * late, 0.0, 0.0))
        ch.add('hips', (0.06 * weigh, 0.05 * late - 0.02, 0.02 * sin(2 * a)))
        ch.add('hips_rot', (1.2 * late, 1.5 * weigh, -2.0 * weigh))
        ch.add('spine', (-1.0 * late, -0.8 * weigh, 1.0 * weigh))
        ch.add('chest', (-1.6 * breath + 0.6 * sin(3 * a), 1.2 * sin(a + 0.6), 1.4 * weigh))
        ch.add('head', (1.5 * sin(2 * a + 1.1), -2.5 * sin(a + 0.9), -1.0 * weigh))
        ch.add('beak0', (-2.0 * late, 1.5 * sin(a + 1.6), 0.0))
        ch.add('beak1', (2.5 * sin(2 * a + 2.0), 0.0, 1.5 * sin(a + 2.2)))
        ch.add('beak2', (3.0 * sin(2 * a + 2.6), 0.0, 2.0 * sin(a + 2.8)))
        for s, sx, lag in (('L', 1.0, 0.0), ('R', -1.0, 0.05)):
            fold = _uneven((u - 0.06 - lag) % 1.0)
            ch[f'scale_fold{s}'] = np.array([1.0 + 0.1 * fold, 1.0 + 0.04 * fold, 1.0 + 0.06 * fold])
            ch.add('clav' + s, (0.0, 0.0, 2.5 * sx * weigh))
        for k, knot in enumerate(KNOTS):
            ch[f'scale_{knot}'] = ONE * (1.0 + 0.08 * _uneven((u - 0.1 - 0.04 * k) % 1.0))
    c.layer(life)
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c


def gait(name, frames, stride, duty, phases, lifts, bury):
    """Each forefoot set down and its weight buried in its claws, the bulk dropping and leaning onto it (`bury` metres), before the
    hind leg of its side follows; the hips surge after the hind push, the maw breathing with the effort."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, frames, loop=True, stride=stride, base=b)

        def limbs(f, ch):
            u = f / frames
            for limb, ph in phases.items():
                fore = limb.startswith('hand')
                d = duty['hand' if fore else 'foot']
                dz, dy, sw = step(u - ph, d, stride * d / 2, lifts['hand' if fore else 'foot'])
                ch[limb] = np.asarray(b[limb], float) + [0.0, dy, dz]
                lift = sin(pi * sw)
                reach = sin(pi * min(1.0, sw * 1.4)) if sw < 0.71 else 0.0
                ch[limb + '_rot'] = ((-22.0 * reach + 10.0 * max(0.0, sw - 0.7) / 0.3) if fore else 18.0 * lift, 0.0, 0.0)
            land = {s: ((u - phases['hand' + s] - (1 - duty['hand'])) % 1.0) for s in 'LR'}  # (since that forefoot came down)
            press = {s: bump(land[s], 0.0, 0.32) for s in 'LR'}
            sink = press['L'] + press['R']
            side = press['L'] - press['R']
            push = {s: bump((u - phases['foot' + s] - (1 - duty['foot'])) % 1.0, 0.0, 0.3) for s in 'LR'}
            surge = push['L'] + push['R']
            a = tau * u
            ch.add('hips', (0.08 * side, -bury * sink + 0.04 * surge, 0.12 * (surge - 0.6)))
            ch.add('hips_rot', (2.5 * sink - 1.5 * surge, 2.5 * sin(a + 0.4), -3.0 * side))
            ch.add('spine', (-1.0 * surge, -1.5 * sin(a + 0.8), 2.0 * side))
            ch.add('chest', (2.0 * sink, 2.0 * sin(a + 1.2), 2.5 * side))
            ch.add('head', (-2.0 * sink + 1.0 * sin(2 * a + 1.6), -2.0 * sin(a + 1.6), -1.5 * side))
            ch.update(gape(2.0 + 4.0 * surge))
            ch['scale_throat'] = ONE * (1.0 + 0.06 * surge)
            for k in range(3):
                ch.add(f'beak{k}', (4.0 * (k + 1) * 0.5 * sin(2 * a + 1.4 + 0.5 * k), 0.0, 2.0 * (k + 1) * 0.5 * sin(a + 1.8 + 0.5 * k)))
            for s, sx in (('L', 1.0), ('R', -1.0)):
                ch.add('clav' + s, (-4.0 * press[s], 0.0, 3.0 * sx * press[s]))
                ch[f'scale_fold{s}'] = np.array([1.0 + 0.06 * press[s], 1.0 - 0.03 * press[s], 1.0])
        c.layer(limbs)
        marks = {}
        for limb, ph in phases.items():
            d = duty['hand' if limb.startswith('hand') else 'foot']
            start = ph * frames
            a, z = int(np.ceil(start)) + 1, int(np.floor(start + d * frames)) - 1
            if z > a:
                c.plant(limb, a, z)
            marks[limb] = int(round(start)) % frames
        c.mark(**marks)
        return c
    return make


walk = gait('walk', 104, 1.8, {'hand': 0.72, 'foot': 0.7}, {'handL': 0.0, 'footL': 0.28, 'handR': 0.5, 'footR': 0.78},
            {'hand': 0.5, 'foot': 0.26}, 0.12)
run = gait('run', 64, 2.9, {'hand': 0.6, 'foot': 0.56}, {'handL': 0.0, 'footL': 0.2, 'handR': 0.42, 'footR': 0.64},
           {'hand': 0.7, 'foot': 0.36}, 0.18)


def turn(sk, mod):
    """Round on the spot to its left as a three-point pivot: one limb lifted at a time and set down round while the other three bear
    it (the left forefoot, then the right, then the right hind and the left), the bulk swung over the three each time; a cycle turns
    it 0.34 rad; the game runs it backward for a turn to the right."""
    frames, angle = 112, 0.34
    b = mod.base(sk)
    c = Clip('turn', frames, loop=True, stride=angle, base=b)
    phases = {'handL': 0.0, 'handR': 0.25, 'footR': 0.5, 'footL': 0.75}
    duty = 0.76

    def limbs(f, ch):
        u = f / frames
        for limb, ph in phases.items():
            ang, dy, sw = step(u - ph, duty, angle * duty / 2, 1.0)
            p = np.asarray(b[limb], float)
            q = np.array([p[0] * cos(ang) + p[2] * sin(ang), p[1], -p[0] * sin(ang) + p[2] * cos(ang)])  # the ground turns under it
            fore = limb.startswith('hand')
            ch[limb] = q + [0.0, (0.45 if fore else 0.22) * dy, 0.0]
            ch[limb + '_rot'] = ((-18.0 if fore else 16.0) * sin(pi * sw), np.degrees(ang), 0.0)
        a = tau * u
        lifted = {limb: bump((u - ph - duty) % 1.0, 0.0, 1 - duty) for limb, ph in phases.items()}
        lean = (lifted['handR'] - lifted['handL']) * 0.08 + (lifted['footR'] - lifted['footL']) * 0.05  # (off the lifted limb)
        ch.add('hips', (lean, 0.03 * sin(2 * a), 0.0))
        ch.add('hips_rot', (1.5 * (lifted['handL'] + lifted['handR']), 2.5 * sin(a), -4.0 * lean / 0.08))
        ch.add('chest', (0.0, 3.0 * sin(a + 0.6), 2.0 * lean / 0.08))
        ch.add('head', (1.0 * sin(2 * a), 7.0, 0.0))  # it looks where it turns
        ch.update(gape(2.0 + 3.0 * (lifted['handL'] + lifted['handR'])))
        for k in range(3):
            ch.add(f'beak{k}', (2.0 * sin(2 * a + 1.0 + 0.5 * k), -3.0 * (k + 1) * 0.4 * sin(a + 1.2), 0.0))
    c.layer(limbs)
    c.mark(**{limb: int(round(ph * frames)) % frames for limb, ph in phases.items()})
    return c


def _flinch(name, frames, peak, **at_peak):
    """A wound's flinch from one side: out of the carried pose to `at_peak` by frame `peak` and back past it a little, the feet kept
    where they stand, the maw clenched and the throat drawn in."""
    at_peak = dict(at_peak, scale_throat=ONE * 0.88, **gape(SHUT))

    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        r = rest(mod.base(sk))
        at = lambda k, share: r.get(k, np.zeros(3)) + share * (np.asarray(at_peak[k], float) - (ONE if k.startswith('scale') else 0.0))  # noqa: E731
        c.key(0, **{k: at(k, 0.0) for k in at_peak})
        c.key(peak, ease='out', **{k: at(k, 1.0) for k in at_peak})
        c.key(int(peak + (frames - peak) * 0.45), ease='smooth', **{k: at(k, -0.2) for k in at_peak})
        c.key(frames, ease='smooth', **{k: at(k, 0.0) for k in at_peak})
        for limb in CONTACTS:
            c.plant(limb, 0, frames)
        return c
    return make


hurt_front = _flinch('hurt_front', 34, 8, hips=(0.0, 0.02, -0.14), hips_rot=(-4, 0, 0), spine=(-2, 0, 0), chest=(-4, 0, 0), head=(-6, 0, 2),
                     beak0=(-10, 0, 0), beak1=(-6, 0, 0))
hurt_back = _flinch('hurt_back', 34, 8, hips=(0.0, -0.04, 0.12), hips_rot=(4, 0, 0), spine=(3, 0, 0), chest=(3, 0, 0), head=(4, 0, 0),
                    beak1=(6, 0, 0), beak2=(8, 0, 0))
hurt_left = _flinch('hurt_left', 34, 8, hips=(-0.12, -0.02, 0.0), hips_rot=(0, -3, -4), spine=(0, -2, -2), chest=(0, -4, -3), head=(-2, -6, -4),
                    beak1=(0, 0, -8), beak2=(0, 0, -10))
hurt_right = _flinch('hurt_right', 34, 8, hips=(0.12, -0.02, 0.0), hips_rot=(0, 3, 4), spine=(0, 2, 2), chest=(0, 4, 3), head=(-2, 6, 4),
                     beak1=(0, 0, 8), beak2=(0, 0, 10))


def act(name, frames, poses, sk, mod):
    """An act of its own, out of the carried pose and back: `poses` [(frame, ease, {channel: value})], each over the carried pose."""
    b = mod.base(sk)
    r = rest(b)
    c = Clip(name, frames, base=b)
    c.key(0, **r)
    for f, ease, keys in poses:
        c.key(f, ease=ease, **dict(r, **keys))
    c.key(frames, ease='smooth', **r)
    return c


def phase(sk, mod):
    """Half its health gone: a convulsion runs up the mass from the hips to the crown, the folds and the knots clenching after it; the
    maw folds almost shut over the ridge, the throat crushed small, while the feelers and the stalks draw in (nug_writhe.py); it holds
    drawn in, shuddering, and lets itself out again only part of the way before the carried pose takes it back. Heard as it clenches
    and as it lets out (`snd_` markers: data/creatureFoley.ts); its wounds bleed black where the folds split (`gore_` on them)."""
    shut = dict(gape(SHUT * 2.2), scale_throat=ONE * 0.7, beak0=(-12, 0, 0), beak1=(-10, 0, 0), beak2=(-8, 0, 0))
    clench = dict(shut, hips=(0.0, -0.16, -0.08), hips_rot=(-3, 0, 0), spine=(-3, 0, 0), chest=(-4, 0, 0), head=(-5, 0, 0),
                  scale_foldL=np.array([0.86, 1.04, 0.9]), scale_foldR=np.array([0.86, 1.04, 0.9]),
                  **{f'scale_{k}': ONE * 0.85 for k in KNOTS}, clavL=(0, 0, -4), clavR=(0, 0, 4))
    c = act('phase', 130, [
        (10, 'smooth', dict(hips=(0.0, 0.05, 0.0), hips_rot=(-1.5, 0, 0), **gape(9.0), scale_throat=ONE * 1.12)),  # the breath before
        (22, 'in', dict(clench, chest=(-1, 0, 0), head=(-1, 0, 0))),  # it runs up from the hips...
        (30, 'out', dict(clench, hips_rot=(-2, 1.5, 0), spine=(-4, -2, 1))),  # ...through the back to the crown
        (56, 'smooth', dict(clench, hips=(0.0, -0.18, -0.08), chest=(-5, 2, -1), head=(-6, -2, 1))),
        (84, 'smooth', dict(clench, hips=(0.0, -0.14, -0.06), chest=(-4, -2, 1), head=(-5, 2, -1))),
        (104, 'smooth', dict(gape(1.0), hips=(0.0, -0.04, -0.02), scale_throat=ONE * 0.94, beak0=(-4, 0, 0))),
    ], sk, mod)

    def shudder(f, ch):
        w = bump(f, 22, 100)
        ch.add('chest', (1.2 * w * sin(tau * f / 7.0), 0.0, 0.8 * w * sin(tau * f / 9.0)))
        ch.add('head', (0.0, 1.0 * w * sin(tau * f / 6.0), 0.0))
    c.layer(shudder)
    for limb in CONTACTS:
        c.plant(limb, 0, 130)
    c.mark(snd_clench=20, snd_out=100, gore_foldL=28, gore_foldR=31)
    return c


def arrive(sk, mod):
    """Its arrival (cutscenesDeep.ts `nug`, begun 0.1 s in): the mound breathing, low and drawn in, the maw shut; at 1.2 s a heave, the
    maw gaping and the folds thrown out as the ground erupts; at 1.8 s the throat swelling on the croak; at 3.5 s it rises onto its
    forelimbs and the maw opens on the groan, the feelers lifting (nug_writhe.py), and it settles."""
    low = dict(hips=(0.0, -0.2, -0.06), hips_rot=(4, 0, 0), chest=(3, 0, 0), head=(4, 0, 0), **gape(SHUT), scale_throat=ONE * 0.9)
    heave = dict(hips=(0.0, 0.02, 0.06), hips_rot=(-3, 0, 0), chest=(-3, 0, 0), head=(-4, 0, 0), **gape(14.0), scale_throat=ONE * 1.1,
                 scale_foldL=np.array([1.2, 1.06, 1.12]), scale_foldR=np.array([1.2, 1.06, 1.12]))
    c = act('arrive', 300, [
        (6, 'smooth', low),
        (30, 'smooth', dict(low, hips=(0.0, -0.15, -0.05), **gape(3.0))),
        (54, 'smooth', dict(low, hips=(0.0, -0.21, -0.06))),
        (66, 'out', heave),  # 1.2 s: the heave as the ground erupts
        (86, 'smooth', dict(low, hips=(0.0, -0.1, 0.0), **gape(4.0), scale_throat=ONE * 1.0)),
        (102, 'out', dict(low, hips=(0.0, -0.08, 0.0), head=(-2, 0, 0), **gape(6.0), scale_throat=ONE * 1.3)),  # 1.8 s: the croak
        (124, 'smooth', dict(low, hips=(0.0, -0.1, 0.0), **gape(2.0), scale_throat=ONE * 0.95)),
        (176, 'smooth', dict(hips=(0.0, -0.06, 0.0), hips_rot=(2, 0, 0), **gape(2.0))),
        (204, 'out', dict(hips=(0.0, 0.08, -0.04), hips_rot=(-5, 0, 0), spine=(-3, 0, 0), chest=(-5, 0, 0), head=(-8, 0, 0), **gape(16.0),
                          scale_throat=ONE * 1.2, beak1=(-6, 0, 0), beak2=(-8, 0, 0))),  # 3.5 s: the groan
        (236, 'smooth', dict(hips=(0.0, 0.06, -0.03), hips_rot=(-4, 0, 0), chest=(-4, 0, 0), head=(-6, 0, 0), **gape(13.0), scale_throat=ONE * 1.12)),
        (270, 'smooth', dict(**gape(3.0), hips=(0.0, 0.01, 0.0))),
    ], sk, mod)
    c.mark(cry=204, snd_heave=64)
    for limb in CONTACTS:
        c.plant(limb, 0, 300)
    return c


def clips(sk, mod):
    import nug_blows as blows
    import nug_fall as fall
    import nug_writhe as writhe
    carried = [idle(sk, mod), walk(sk, mod), run(sk, mod), turn(sk, mod)]
    carried += [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    acts = [phase(sk, mod), arrive(sk, mod)]
    return writhe.writhed(sk, carried + acts + [make(sk, mod) for make in (*fall.made(), *blows.made())])
