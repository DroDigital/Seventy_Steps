"""
The gug's clips that are neither its going (gug_gait.py), its blows (gug_blows.py) nor its fall (gug_fall.py): how it stands, and a wound
taken from each side. It stands bowed, the head thrust forward; it is never at rest, for its face is its speech. All invented to fit.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import gug_life as life
from gug_life import SIDES, bump, hops, rest, smooth
from keykit import Clip


def idle(sk, mod):
    """It stands bowed over you, the weight going from foot to foot; heaves itself up to its whole height, the head going up last and wobbling
    there, lifts the left pair of paws and works them upon each other while it looks out over the place, and sinks again; looks the other
    way, the right pair's talons opened and drawn in; and talks to itself all the while with its brows, its eyes and the halves of its
    mouth."""
    n = 440
    b = mod.base(sk)
    c = Clip('idle', n, loop=True, base=b)

    def stand(f, ch):
        u = (f / n) % 1.0
        up = smooth((u - 0.15) / 0.15) * smooth((0.52 - u) / 0.18)  # (a heave now and then: three quarters of the time it is where it stands)
        late = smooth((u - 0.19) / 0.15) * smooth((0.56 - u) / 0.18)  # the head and the arms after it
        lean = sin(tau * u + 0.6)
        after = sin(tau * (u - 0.03) + 0.6)
        ch.add('hips', (0.064 * lean, 0.085 * up - 0.012 * abs(lean), 0.045 * up))
        ch.add('hips_rot', (-7.0 * up, 2.0 * after, -2.5 * lean))
        ch.add('spine', (-5.0 * up, 1.5 * after, 1.2 * after))
        ch.add('chest', (-6.0 * up, 4.0 * sin(tau * (u - 0.08)), 2.2 * after))
        look = hops(u, ((2, 0), (3, -7), (1, 4), (-3, 24), (-4, 21), (-2, -22), (-1, -26), (3, -4)), 0.30)
        ch.add('face', (look[0] + 1.5 * late, look[1], 2.5 * sin(tau * (u - 0.1))))
        ch.add('neck', (-3.0 * late, 0.0, 0.0))
        kneads = bump(u, 0.37, 0.17)
        flexes = bump(u, 0.79, 0.13)  # the other pair, later, bowed again: the talons opened and drawn in, twice
        for S, s in SIDES:
            ch.add('hang' + S, (s * 0.13 * up + 0.025 * after, 0.05 * up, 0.16 * up - 0.05 * late - 0.04 * s * after))
            ch.add('toes' + S, (-3.0 * max(0.0, s * lean), 0.0, 0.0))
        ch.add('hangL', kneads * np.array([-0.42, 0.62, 0.62]))
        ch.add('elbowL', kneads * np.array([0.25, 0.10, 0.10]))
        ch['claspL'] = np.array([0.72 * kneads])
        ch.add('curlL', (18.0 * kneads + 14.0 * kneads * sin(tau * 9 * u),))
        ch.add('splayL', (-7.0 * kneads,))
        ch.add('twistLA', (9.0 * kneads * sin(tau * 7 * u),))
        ch.add('twistLB', (9.0 * kneads * sin(tau * 7 * u + 2.0),))
        ch.add('hangR', flexes * np.array([-0.08, 0.13, 0.15]))
        ch.add('curlR', (flexes * (10.0 - 26.0 * sin(tau * 8 * (u - 0.66))),))
        ch.add('fanR', (flexes * (3.0 + 6.0 * sin(tau * 8 * (u - 0.66))),))
        ch.add('wristR', (flexes * -9.0 * sin(tau * 8 * (u - 0.67)), 0.0))
        life.speech(ch, u, 1.0, 0.0)
        life.paws(ch, u, 1.0, 0.0)
        life.breath(ch, u, 5, 1.0, 0.0)
    c.layer(stand)
    c.layer(life.within(mod, sk))
    c.plant('footL', 0, n)
    c.plant('footR', 0, n)
    return c


def _wound(name, seed, *parts, frames=32):
    """A wound's flinch: `parts` are (the frame its peak falls on, how far each channel is carried by then); each comes back a little past
    rest and settles, and the later ones trail the first, as the blow runs through so much flesh. The feet keep their ground."""
    def make(sk, mod):
        c = Clip(name, frames, base=mod.base(sk))
        r = rest(c.base)
        for peak, far in parts:
            at = lambda share: {k: r[k] + share * np.asarray(v, float) for k, v in far.items()}  # noqa: E731, B023
            c.key(0, **at(0.0))
            c.key(peak, ease='out', **at(1.0))
            c.key(int(peak + 0.46 * (frames - peak)), ease='smooth', **at(-0.22))
            c.key(int(peak + 0.75 * (frames - peak)), ease='smooth', **at(0.08))
            c.key(frames, ease='smooth', **at(0.0))
        c.layer(life.alive(frames, 1.2, 1.7, seed, face=1.3))
        c.layer(life.trailing(mod, sk, c, 4, 0.6))
        c.layer(life.within(mod, sk))
        for foot in ('footL', 'footR'):
            c.plant(foot, 0, frames)
        return c
    return make


def _gasp(wide=9.0, out=0.035, brows=0.05):
    """The face at a wound: the mouth's halves knocked apart, the eyes starting, the brows thrown up."""
    far = {}
    for S, s in SIDES:
        far['jaw' + S] = (0.0, s * wide, -s * 2.0)
        far['eye_out' + S], far['brow_up' + S], far['scale_eye' + S] = (out,), (brows,), (0.18,)
    return far


hurt_front = _wound('hurt_front', 0.3, (5, {'hips': (0.0, -0.05, -0.12), 'hips_rot': (-7, 2, 1), 'spine': (-5, 1, 0)}),
                    (7, {'chest': (-7, 3, 2), 'belly': (-8, 0, 0), 'scapL': (0, 0, 8), 'scapR': (0, 0, -8)}), (9, {'face': (-13, 5, 7), **_gasp(13.0)}),
                    (10, {'hangL': (0.14, 0.22, 0.38), 'hangR': (-0.16, 0.26, 0.34), 'curlL': (-14,), 'curlR': (-16,), 'fanL': (7,), 'fanR': (7,)}))
hurt_back = _wound('hurt_back', 0.9, (5, {'hips': (0.0, -0.07, 0.13), 'hips_rot': (5, -2, 0), 'spine': (-6, 0, 0)}),
                   (7, {'chest': (-5, -3, -2), 'belly': (7, 0, 0), 'scapL': (0, 6, 9), 'scapR': (0, -6, -9)}), (9, {'face': (-15, -6, -6), **_gasp(10.0)}),
                   (10, {'hangL': (0.20, 0.20, -0.36), 'hangR': (-0.20, 0.16, -0.40), 'curlL': (24,), 'curlR': (24,)}))
hurt_left = _wound('hurt_left', 1.4, (5, {'hips': (-0.12, -0.05, -0.02), 'hips_rot': (1, 5, 6), 'spine': (1, 4, 4)}),
                   (7, {'chest': (4, 8, 7), 'belly': (0, -6, 0), 'scapL': (0, -4, 9)}), (9, {'face': (3, 17, -12), **_gasp(8.0)}),
                   (10, {'hangL': (-0.10, 0.44, 0.48), 'elbowL': (0.3, 0.0, 0.2), 'curlL': (26,), 'hangR': (-0.22, 0.16, 0.10), 'fanR': (8,)}))
hurt_right = _wound('hurt_right', 2.0, (5, {'hips': (0.12, -0.05, -0.02), 'hips_rot': (1, -5, -6), 'spine': (1, -4, -4)}),
                    (7, {'chest': (4, -8, -7), 'belly': (0, 6, 0), 'scapR': (0, 4, -9)}), (9, {'face': (3, -17, 12), **_gasp(8.0)}),
                    (10, {'hangR': (0.10, 0.44, 0.48), 'elbowR': (-0.3, 0.0, 0.2), 'curlR': (26,), 'hangL': (0.22, 0.16, 0.10), 'fanL': (8,)}))


def clips(sk, mod):
    import gug_blows as blows
    import gug_fall as fall
    import gug_gait as gait
    makers = (idle, gait.walk, gait.run, gait.turn, hurt_front, hurt_back, hurt_left, hurt_right, *fall.made(), *blows.made())
    return [make(sk, mod) for make in makers]
