"""
The Yithian's death (docs/creature_models/yithian.md, the remodel of 2026-12-24): what held it up goes out of it. All four limbs are shot up to their length
at once, and shake there; then the cone empties from the top, folding out over its own foot, and the limbs come down on it one after
another, the weapon first by its own weight, the trumpets over its back, and last, slowly, the globe, which is laid on the ground before it
and rolls on its side. The feelers go on for a little when the rest has stopped.
"""

from __future__ import annotations

from math import sin

import numpy as np

import yithian_life as life
from yithian_life import CARRIED as AT, bump, held, smooth


def death(sk, mod):
    n = 80
    c = life.new('death', n)
    names = ('apex', 'lean', 'turn', 'clawL', 'aimL', 'jawL', 'openL', 'slackL', 'tieL', 'clawR', 'aimR', 'jawR', 'openR', 'slackR', 'tieR', 'head', 'head_rot', 'tiehead', 'horn', 'horn_rot', 'tiehorn',
             'flare')
    c.key(0, **{k: AT[k] for k in names})
    c.key(6, ease='out', apex=(0.0, 0.08, -0.22), lean=(-12, 0, 4), turn=(10,), head=(-0.24, 2.92, -0.06), head_rot=(-28, 10, -10))
    c.key(9, ease='out', clawR=(-1.16, 2.34, 0.50), aimR=(-0.45, 0.86, 0.35), openR=(38,), tieR=(0.75,), jawR=AT['jawR'])
    c.key(11, ease='out', clawL=(1.12, 2.44, 0.36), aimL=(0.40, 0.90, 0.25), openL=(46,), tieL=(0.75,), jawL=AT['jawL'], horn=(0.64, 2.60, -0.60), horn_rot=(-24, 0, 14), flare=(20,))
    c.key(18, ease='smooth', apex=(0.03, 0.12, -0.10), lean=(-6, 0, -5), turn=(-8,), head=(-0.10, 2.98, 0.08), head_rot=(-16, -14, 12))
    c.key(20, ease='smooth', clawR=(-1.10, 2.40, 0.62), aimR=(-0.35, 0.88, 0.45), clawL=(1.18, 2.36, 0.46), aimL=(0.42, 0.82, 0.40), openR=(20,), openL=(30,))
    c.key(34, ease='in', apex=(-0.10, -0.36, 0.10), lean=(12, 0, 5), turn=(4,))
    c.key(37, ease='in', clawR=(-1.18, 0.62, 1.02), aimR=(-0.30, -0.55, 0.80), tieR=(0.10,), slackR=(0.12,))
    c.key(40, ease='linear', clawR=(-1.22, 0.24, 1.12), aimR=(-0.35, -0.16, 0.92), jawR=(-0.80, 0.40, -0.3), openR=(12,), tieR=(0.0,))
    c.key(43, ease='in', horn=(0.70, 1.20, -0.86), horn_rot=(-48, 0, 30), tiehorn=(0.0,), flare=(-6,))
    c.key(46, ease='in', clawL=(1.26, 0.22, 0.86), aimL=(0.35, -0.20, 0.90), jawL=(0.80, 0.40, -0.3), openL=(24,), tieL=(0.0,), slackL=(0.14,))
    c.key(50, ease='linear', apex=(-0.06, -0.72, 0.13), lean=(20, 0, 6), turn=(10,), head=(-0.36, 1.62, 0.92), head_rot=(36, 6, 14), tiehead=(0.2,))
    c.key(48, ease='out', horn=(0.80, 0.52, -1.06), horn_rot=(-66, 0, 44))
    c.key(54, ease='smooth', clawR=(-1.24, 0.23, 1.10), openR=(3,), clawL=(1.30, 0.20, 0.84), openL=(5,), horn=(0.82, 0.47, -1.08), horn_rot=(-72, 0, 46), flare=(-14,))
    c.key(60, ease='in', head=(-0.34, 0.42, 1.42), head_rot=(30, 14, 34), tiehead=(0.0,), apex=(-0.05, -0.80, 0.15), lean=(24, 0, 7))
    c.key(64, ease='out', head=(-0.33, 0.46, 1.45), head_rot=(26, 16, 44))
    c.key(70, ease='smooth', head=(-0.30, 0.37, 1.48), head_rot=(24, 18, 56), apex=(-0.05, -0.84, 0.16), lean=(25, 0, 7), turn=(11,))
    c.key(n, ease='smooth', head=(-0.30, 0.36, 1.48), head_rot=(24, 18, 58), apex=(-0.05, -0.86, 0.16), lean=(25, 0, 7), turn=(11,), openR=(0,), openL=(9,))

    def layer(f, ch):
        empty = smooth(22, 66, f)
        life.stirs(ch, life.passing(f, 0.1, 2.0), 0.8 * (1.0 - smooth(20, 50, f)) * smooth(0, 6, f))
        life.shivers(ch, f, 1.3 * held(f, 0, 3, 18, 30) + 0.5 * bump(f, 60, 76))
        ch.add('morph_deflate', (empty,))
        ch.add('morph_breathe', (0.8 * bump(f, 0, 24),))
        life.creeps(ch, f / 14.0, 0.8 * held(f, 0, 6, 20, 34))
        for k in range(8):
            a = np.radians(45.0 * k)
            ch.add(f'skirt{k}', 0.10 * empty * (0.8 + 0.4 * sin(2.3 * k)) * np.array([np.sin(a), 0.0, np.cos(a)]))
        late = smooth(46, 62, f)
        ch['laid'] = np.array([smooth(38, 50, f)])
        life.feelers(ch, life.passing(f, 0.1, 3.0), 0.9 * bump(f, 48, 84) * (f < n) * (1.0 - smooth(70, n, f)) + 0.6 * bump(f, 0, 40),
                     spread=30.0 * held(f, 2, 8, 24, 44) + 62.0 * late, ahead=14.0 * late)
        life.flowers(ch, life.passing(f, 0.1), 0.0, open_=0.2 * held(f, 2, 8, 22, 40) - 0.3 * late, droop=52.0 * smooth(40, 68, f))
        life.swallowed(ch, 'neck', 1.15 - 1.35 * ((f - 6) / 20.0), 0.25 * held(f, 6, 10, 20, 26))
    c.layer(layer)
    return c


def clips(sk, mod):
    return [death(sk, mod)]
