"""
What a triton does with his shell (docs/creature_models/tritons.md, §10; Phase 21a), on the game's own frames: the conch swung up in both hands and
its point brought down; one blast of it, a knot of air and spray off its lip; and a long wild phrase that leans on everything before him. "The
conches of the tritons gave weird blasts": he fills his chest, his cheeks stand out round the point (the morph `cheeks`; Bernini's Triton blows so,
with both hands to the shell), and the note pushes him back through the water as it leaves. Metres, degrees; his left is +x, he faces +z.
"""

from __future__ import annotations

from math import sin

import numpy as np

from keykit import Clip
from swim_poses import alive, body, bump, reach, rest, smooth
from swim_strike import Struck, struck_at
from swim_trail import Trail
from tritons_clips import MOVES
from tritons_poses import MOUTH_WAY, POINT_WAY, blowing, lobes, tail, under


def both(mod, sk, keys, place, point, mouth, side=(1.0, -0.3, 0.0)):
    """`keys` with the shell held at `place` in both hands, its point the way `point` says and its mouth the way `mouth` says: the right hand about
    its spire, the left spread on the great whorl, on its `side`."""
    keys = reach(mod, sk, keys, 'R', 'conch', place, held=(('conch', POINT_WAY, point), ('conch', MOUTH_WAY, mouth)), ease=0.03, swivel=80.0, rounds=4)
    return under(mod, sk, keys, side, off=0.135)


def slam(sk, mod):
    m = MOVES['triton_conch']
    n, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('triton_conch', n, base=b)
    gather = both(mod, sk, body(r, (0.0, -0.06, 0.02), 10.0, -8.0, 0.0, 4.0, 8.0, swim=(0.0, 6.0, 0.0), tail=tail(-18.0, 66.0, -20.0)),
                  (-0.05, 1.28, 0.36), (-0.35, 0.65, 0.65), (0.3, 0.3, 0.9))
    high = both(mod, sk, body(r, (0.0, 0.08, -0.06), -26.0, 4.0, 0.0, 0.0, 10.0, swim=(0.0, -10.0, 0.0), tail=tail(-2.0, 82.0, 26.0), clavL=(0.0, 0.0, 20.0),
                              clavR=(0.0, 0.0, -20.0), **lobes(12.0)), (-0.02, 2.13, -0.05), (0.0, 0.10, -1.0), (0.1, 1.0, 0.1))
    s = struck_at(mod, m['hit'], h0)
    down = body(r, (0.0, -0.18, 0.20), 34.0, 0.0, 0.0, 0.0, -14.0, swim=(0.0, 30.0, 0.0), tail=tail(-34.0, 10.0, -34.0), clavL=(0.0, -10.0, 0.0), clavR=(0.0, 10.0, 0.0),
                **lobes(-14.0))
    down = both(mod, sk, down, s + [0.0, 0.10, -0.14], (0.0, -0.62, 0.78), (0.0, 0.75, 0.6))
    press = body(r, (0.0, -0.22, 0.22), 38.0, 0.0, 0.0, 0.0, -14.0, swim=(0.0, 33.0, 0.0), tail=tail(-40.0, 4.0, -40.0), clavL=(0.0, -10.0, 0.0), clavR=(0.0, 10.0, 0.0),
                 **lobes(-4.0))
    press = both(mod, sk, press, s + [0.0, 0.02, -0.12], (0.0, -0.78, 0.62), (0.0, 0.62, 0.78))
    lift = both(mod, sk, body(r, (0.0, -0.06, 0.04), 14.0, 4.0, 0.0, -4.0, 0.0, swim=(0.0, 10.0, 0.0), tail=tail(-20.0, 46.0, -30.0)), (-0.08, 1.14, 0.48),
                (-0.1, 0.15, 0.95), (0.3, 0.4, 0.5))
    c.key(0, **r)
    c.key(12, ease='smooth', **gather)
    c.key(25, ease='smooth', **high)
    c.key(29, ease='smooth', **dict(high, hips=high['hips'] + [0.0, 0.015, -0.01], chest=high['chest'] - [3.0, 0.0, 0.0]))
    c.key(h0, ease='in', **down)
    c.key(h1, ease='out', **press)
    c.key(h1 + 5, ease='smooth', **dict(press, hips=press['hips'] + [0.0, 0.02, -0.02]))
    c.key(h1 + 17, ease='smooth', **lift)
    c.key(n, ease='smooth', **r)
    c.layer(alive(n, depth=0.6, seed=0.9, free=''))
    c.layer(Trail(mod, sk, c, carry=(m['motion']['window'], m['motion']['distance'])))
    c.layer(Struck(mod, sk, c, m['hit'], 'conchPoint', lead=6, slack=0.35))
    c.mark(hit0=h0, hit1=h1)
    return c


def blast(sk, mod):
    m = MOVES['triton_blast']
    n, f0 = m['frames'], m['volley']['frame']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('triton_blast', n, base=b)
    lift = blowing(mod, sk, body(r, (0.0, 0.02, -0.04), -8.0, 4.0, 0.0, -4.0, 0.0, swim=(0.0, -4.0, 0.0), tail=tail(-10.0, 60.0, -10.0)), up=0.0, gap=0.05)
    fill = blowing(mod, sk, body(r, (0.0, 0.05, -0.12), -26.0, 3.0, 0.0, -3.0, -10.0, swim=(0.0, -12.0, 0.0), tail=tail(-20.0, 78.0, 14.0), clavL=(0.0, 0.0, 10.0),
                                 clavR=(0.0, 0.0, -10.0)), up=8.0, after=lift)
    out = blowing(mod, sk, body(r, (0.0, -0.02, 0.10), 24.0, 0.0, 0.0, 0.0, -8.0, swim=(0.0, 10.0, 0.0), tail=tail(-30.0, 34.0, -34.0), **lobes(-8.0)), up=2.0, after=fill)
    held = blowing(mod, sk, body(r, (0.0, 0.0, 0.02), 18.0, 0.0, 0.0, 0.0, -9.0, swim=(0.0, 5.0, 0.0), tail=tail(-38.0, 40.0, -20.0), **lobes(-4.0)), up=4.0, after=out)
    away = reach(mod, sk, body(r, (0.0, 0.01, -0.03), -2.0, -8.0, 0.0, 6.0, -4.0, swim=(0.0, -3.0, 0.0)), 'R', 'conch', (-0.20, 1.30, 0.42),
                 held=(('conch', POINT_WAY, (0.5, 0.6, -0.3)),))
    c.key(0, **r)
    c.key(17, ease='smooth', **lift)
    c.key(36, ease='smooth', **fill)
    c.key(41, ease='smooth', **dict(fill, hips=fill['hips'] + [0.0, 0.008, -0.01]))
    c.key(f0, ease='in', **out)
    c.key(f0 + 5, ease='out', **held)
    c.key(f0 + 15, ease='smooth', **dict(held, hips=held['hips'] + [0.0, 0.01, -0.03], chest=held['chest'] - [3.0, 0.0, 0.0]))
    c.key(f0 + 25, ease='smooth', **away)
    c.key(n, ease='smooth', **r)

    def air(f, ch):
        full = smooth((f - 16) / 20.0) * (1.0 - smooth((f - f0) / 14.0))
        ch['morph_breath'] = np.array([full])
        ch['morph_cheeks'] = np.array([smooth((f - f0 + 7) / 6.0) * (1.0 - smooth((f - f0 - 13) / 5.0))])
        shake = smooth((f - f0) / 2.0) * (1.0 - smooth((f - f0 - 14) / 4.0))
        ch.add('chest', (0.5 * shake * sin(1.9 * f), 0.0, 0.0))
        ch.add('head', (0.5 * shake * sin(2.3 * f + 1.0), 0.0, 0.0))
    c.layer(alive(n, depth=0.4, seed=1.4, free='', fingers=0.6))
    c.layer(air)
    c.layer(Trail(mod, sk, c))
    c.mark(loose=f0)
    return c


def tune(sk, mod):
    """The phrase: he swings the shell from his right to his left as he blows, and the whole of him rides behind it."""
    m = MOVES['triton_tune']
    n, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('triton_tune', n, base=b)

    def lean(heading, pitch, at, trunk, nod, curl, up=0.0, roll=0.0, gap=0.0, after=None, **more):
        return blowing(mod, sk, body(r, at, trunk, 0.0, roll, 0.0, nod, swim=(heading, pitch, 0.0), tail=tail(*curl), **more), up=up, gap=gap, after=after)
    lift = lean(-6.0, -4.0, (0.0, 0.02, -0.04), -8.0, 0.0, (-10.0, 60.0, -10.0), gap=0.05)
    fill = lean(-24.0, -14.0, (0.06, 0.06, -0.12), -28.0, -12.0, (-20.0, 80.0, 16.0), up=10.0, after=lift, clavL=(0.0, 0.0, 10.0), clavR=(0.0, 0.0, -10.0))
    first = lean(-36.0, 32.0, (-0.14, -0.20, 0.20), 34.0, -30.0, (-24.0, 20.0, -30.0), up=-6.0, roll=5.0, after=fill, **lobes(-8.0))
    mid = lean(0.0, 35.0, (0.0, -0.24, 0.26), 36.0, -32.0, (-10.0, 34.0, -6.0), up=-8.0, after=first, **lobes(8.0))
    last = lean(36.0, 32.0, (0.14, -0.20, 0.20), 34.0, -30.0, (-26.0, 18.0, -30.0), up=-6.0, roll=-5.0, after=mid, **lobes(-6.0))
    spent = lean(28.0, 10.0, (0.06, -0.04, 0.04), 8.0, -6.0, (-22.0, 44.0, -24.0), up=2.0, after=last)
    away = reach(mod, sk, body(r, (0.0, 0.01, -0.03), -4.0, 8.0, 0.0, -10.0, -6.0, swim=(8.0, -4.0, 0.0)), 'R', 'conch', (-0.18, 1.30, 0.43),
                 held=(('conch', POINT_WAY, (0.5, 0.6, -0.3)),))
    c.key(0, **r)
    c.key(16, ease='smooth', **lift)
    c.key(36, ease='smooth', **fill)
    c.key(41, ease='smooth', **dict(fill, hips=fill['hips'] + [0.0, 0.01, -0.01]))
    c.key(h0, ease='smooth', **first)
    c.key((h0 + h1) // 2, ease='linear', **mid)
    c.key(h1, ease='linear', **last)
    c.key(h1 + 8, ease='out', **spent)
    c.key(h1 + 19, ease='smooth', **away)
    c.key(n, ease='smooth', **r)

    def air(f, ch):
        ch['morph_breath'] = np.array([smooth((f - 16) / 20.0) * (1.0 - smooth((f - h0) / 18.0))])
        blow = smooth((f - h0 + 6) / 6.0) * (1.0 - smooth((f - h1 - 2) / 6.0))
        ch['morph_cheeks'] = np.array([blow * (0.82 + 0.18 * sin(0.9 * f))])  # (the phrase tongued)
        ch.add('head', (1.2 * blow * sin(0.9 * f), 0.0, 1.0 * blow * sin(0.7 * f)))
        ch.add('hips', (0.0, 0.02 * bump((f - h0) / (h1 - h0)), 0.0))
        for s in 'LR':
            ch.add('grip' + s, [7.0 * blow * max(0.0, sin(0.9 * f + 1.6 * k)) for k in range(4)])  # and fingered
    c.layer(alive(n, depth=0.4, seed=0.5, free='', fingers=0.6))
    c.layer(air)
    c.layer(Trail(mod, sk, c))
    c.layer(Struck(mod, sk, c, m['hit'], 'conchMouth', lead=14, follow=14, slack=0.97))
    c.mark(hit0=h0, hit1=h1)
    return c


def clips(sk, mod):
    return [slam(sk, mod), blast(sk, mod), tune(sk, mod)]
