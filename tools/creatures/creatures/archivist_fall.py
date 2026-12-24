"""
The archivist's death (docs/creature_models/yithian_archivist.md): "He dies as they do, the cone sinking into its own folds; the case is set down first." He is
shot upright by it, all limbs out; then, before anything of him gives, the case is put on the ground, square and flat, and the nipper left lying on it.
The free limb falls, and the trumpets over his back; the satchels lie down on the folds of him; and last the globe comes to the ground beside the
case, its eyes to it. The feelers go on a little when the rest has stopped, the pen in one of them.
"""

from __future__ import annotations

from math import sin

import numpy as np

import archivist_life as life
from archivist_blows import LIMBS
from archivist_life import CARRIED as AT, bump, held, smooth


def death(sk, mod):
    n = 80
    c = life.new('death', n)
    names = (*LIMBS, 'tiehead', 'tiehorn', 'flare')
    c.key(0, **{k: AT[k] for k in names})
    c.key(6, ease='out', apex=(0.02, 0.10, -0.20), lean=(-10, 0, 4), turn=(8,), head=(-0.20, 2.76, 0.0), head_rot=(-24, 10, -9), clawL=(1.10, 2.02, 0.70), aimL=(0.40, 0.72, 0.52), openL=(40,))
    c.key(8, ease='out', clawR=(-0.30, 1.72, 0.80), aimR=(0.80, 0.20, 0.50), horn=(0.56, 2.42, -0.54), horn_rot=(-24, 0, 14), flare=(18,))
    c.key(18, ease='smooth', clawR=(-0.56, 0.86, 1.26), aimR=(0.44, -0.24, 0.86), jawR=(0.0, 0.94, 0.30), tieR=(0.35,), apex=(-0.04, -0.06, 0.08), lean=(8, 0, 3), turn=(-6,), head=(-0.26, 2.24, 0.58), head_rot=(26, -10, 8))
    c.key(20, ease='smooth', clawL=(1.22, 1.96, 0.66), aimL=(0.50, 0.60, 0.60), openL=(26,), flare=(6,))
    c.key(27, ease='smooth', clawR=(-0.58, 0.29, 1.34), aimR=(0.36, -0.06, 0.93), jawR=(0.0, 1.0, 0.06), tieR=(0.0,), slackR=(0.16,), apex=(-0.06, -0.14, 0.12), lean=(11, 0, 4), head=(-0.30, 2.10, 0.70), head_rot=(34, -8, 6))
    c.key(33, ease='smooth', openR=(9,), clawR=(-0.58, 0.29, 1.34), aimR=(0.36, -0.06, 0.93))
    c.key(40, ease='in', apex=(-0.06, -0.44, 0.10), lean=(13, 0, 5), turn=(4,), clawL=(1.32, 0.70, 0.96), aimL=(0.40, -0.48, 0.80), tieL=(0.10,), slackL=(0.14,))
    c.key(43, ease='linear', clawL=(1.34, 0.24, 0.92), aimL=(0.40, -0.18, 0.90), jawL=(0.80, 0.40, -0.3), tieL=(0.0,), openL=(20,))
    c.key(45, ease='in', horn=(0.68, 1.10, -0.86), horn_rot=(-48, 0, 30), tiehorn=(0.0,), flare=(-6,))
    c.key(50, ease='out', horn=(0.80, 0.52, -1.04), horn_rot=(-66, 0, 44))
    c.key(52, ease='linear', apex=(-0.05, -0.74, 0.13), lean=(20, 0, 5), turn=(8,), head=(-0.10, 1.50, 0.98), head_rot=(38, -12, 12), tiehead=(0.2,))
    c.key(56, ease='smooth', clawL=(1.36, 0.21, 0.90), openL=(5,), horn=(0.82, 0.47, -1.06), horn_rot=(-72, 0, 46), flare=(-14,))
    c.key(62, ease='in', head=(0.16, 0.44, 1.38), head_rot=(28, -26, 30), tiehead=(0.0,), apex=(-0.05, -0.82, 0.15), lean=(23, 0, 6))
    c.key(66, ease='out', head=(0.17, 0.47, 1.40), head_rot=(25, -30, 36))
    c.key(72, ease='smooth', head=(0.18, 0.37, 1.42), head_rot=(23, -36, 42), apex=(-0.05, -0.85, 0.16), lean=(24, 0, 6), turn=(9,))
    c.key(n, ease='smooth', head=(0.18, 0.36, 1.42), head_rot=(23, -37, 43), apex=(-0.05, -0.86, 0.16), lean=(24, 0, 6), turn=(9,), openR=(7,), openL=(8,), clawR=(-0.58, 0.29, 1.34), aimR=(0.36, -0.06, 0.93), jawR=(0.0, 1.0, 0.06))

    def layer(f, ch):
        empty = smooth(28, 68, f)
        life.stirs(ch, life.passing(f, 0.1, 2.0), 0.7 * (1.0 - smooth(18, 46, f)) * smooth(0, 6, f))
        life.shivers(ch, f, 1.2 * held(f, 0, 3, 14, 24) + 0.5 * bump(f, 62, 77))
        ch.add('morph_deflate', (empty,))
        ch.add('morph_breathe', (0.8 * bump(f, 0, 22),))
        life.creeps(ch, f / 14.0, 0.8 * held(f, 0, 6, 20, 34))
        for k in range(8):
            a = np.radians(45.0 * k)
            ch.add(f'skirt{k}', 0.10 * empty * (0.8 + 0.4 * sin(2.3 * k)) * np.array([np.sin(a), 0.0, np.cos(a)]))
        late = smooth(48, 64, f)
        ch['laid'] = np.array([smooth(40, 52, f)])
        life.feelers(ch, life.passing(f, 0.1, 3.0), 0.9 * bump(f, 50, 86) * (f < n) * (1.0 - smooth(70, n, f)) + 0.6 * bump(f, 0, 40), spread=26.0 * held(f, 2, 8, 24, 44) + 60.0 * late, ahead=14.0 * late)
        life.flowers(ch, life.passing(f, 0.1), 0.0, open_=0.2 * held(f, 2, 8, 22, 40) - 0.3 * late, droop=50.0 * smooth(42, 70, f))
        life.swallowed(ch, 'neck', 1.15 - 1.35 * ((f - 6) / 20.0), 0.22 * held(f, 6, 10, 20, 26))
        life.bags(ch, life.passing(f, 0.1), 0.0, swing=11.0 * bump(f, 6, 26) + 34.0 * empty, flap=20.0 * bump(f, 8, 28) + 16.0 * empty)
    c.layer(layer)
    return c


def clips(sk, mod):
    return [death(sk, mod)]
