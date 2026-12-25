"""
The blows of 'Umr at-Tawil (docs/CREATURE_REVIEWS.md §75; docs/creature_models/umr_at_tawil.md, Phase 19c). All he does he does with the one cloth and what is
wrapped in it: he turns to you, and the cloth smooths over a face; he is not there, and is here; the folds put the sphere at your breast; it gives
its light straight out, or is carried round in one fold with the light standing out of it; it is let down to the floor, and it is held up.
"""

from __future__ import annotations

from math import cos, radians, sin, tau

import numpy as np

import umr_kit as kit
import umr_rig as rig
from umr_kit import MOVES, bump, hangs, held, path, rest, rung, shot, smooth


def veil(stage):
    """"Probably it did not need to gaze": the sphere is let down out of the way, the cloth is drawn back close over the head till you can very nearly see who it
    is, and that is turned to you."""
    m = MOVES['umr_veil']
    n, (on, off) = m['frames'], m['effect']['window']
    y = rest(stage)['sphere']
    low = y + ([0.0, -0.20, -0.02] if stage == 0 else [0.0, -0.34, -0.16])
    c = shot('umr_veil', n, stage, sphere=[(26, low), (on, low + [0, -0.03, 0]), (off, low + [0, 0.01, 0]), (n - 12, y + [0, 0.02, 0])],
             girth=[(20, (0.99, 0.97, 0.98, 1.02)), (on, (0.93, 0.92, 0.94, 1.02)), (off, (0.94, 0.93, 0.95, 1.01)), (n - 15, (1.01, 1.02, 1.01, 1.0))], flare=[(on, -2.5), (off, -2.0), (n - 14, 1.8)],
             head=[(12, (-7.0, 0, 3)), (30, (6.0, -7, -9)), (on, (13.0, 0, 0)), (on + 9, (15.0, 2.5, 3.5)), (off, (13.5, -2.0, -1.5)), (n - 18, (-3.0, 0, 1))],
             bend=[(14, (-4.0, 0, 1)), (on, (8.5, 0, 0)), (off, (9.5, 0, 0)), (n - 16, (-1.5, 0, 0))], sweep=[(24, (0.0, 3.0)), (on, (0.0, -9.0)), (off, (0.0, -8.0)), (n - 16, (0.0, 3.5))],
             root=[(on, (0.0, 0.07, 0.03)), (off, (0.0, 0.09, 0.04)), (n - 14, (0.0, -0.01, 0.0))])
    c.base['morph_face'] = (0.0,)
    c.key(0, morph_face=(0.0,)).key(17, morph_face=(0.0,)).key(on - 3, 'smooth', morph_face=(1.0,)).key(on + 8, morph_face=(0.90,)).key(off, morph_face=(1.0,)).key(n - 11, 'smooth', morph_face=(0.0,)).key(n, morph_face=(0.0,))
    return hangs(c.mark(snd_pulse=6, snd_hum=on - 10), stage, lambda f: 1.0 - 0.6 * held(f, 8, on, off, n - 6))


def step(stage):
    """What he is gives at every edge, and there is less of him, and he is not there; he is here, and the cloth hangs as if it had hung here always."""
    m = MOVES['umr_step']
    n, gone = m['frames'], m['effect']['window'][0]
    c = shot('umr_step', n, stage)
    size = path((0, 1.0), (8, 1.05), (gone - 7, 0.70), (gone, 0.16, 'in'), (gone + 1, 1.0, 'hold'))

    def layer(f, ch):
        if f > gone:  # (all at once: it is over before it is seen)
            return
        k = float(size(f)[0])
        t = smooth(4, gone, f)
        ch['girth'] = np.array([1.0 + (k - 1.0) * a for a in (0.80, 1.0, 1.04, 1.06)])
        ch.add('ruffle', (13.0 * t, 0.0)).add('wave', (9.0 * t, 0.0)).add('root', (0.0, 0.16 * t * t, 0.0))
        kit.shift(ch, 'ruffle', 0.055 * f)
        kit.shift(ch, 'wave', -0.07 * f)
        ch.add('bend', (0.0, 22.0 * t * t, 5.0 * t * sin(0.55 * f))).add('twirl', (16.0 * t * t,)).add('head', (0.0, 10.0 * t, -6.0 * t * sin(0.55 * f - 0.8)))
        ch.add('sphere', (0.0, 0.10 * t, -0.30 * t))
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.06 * t * sin(0.6 * f + x), 0.05 * t, 0.0))
    c.layer(layer)
    return hangs(c.mark(snd_swing=gone - 12), stage, lambda f: float(f <= gone) + float(f > gone) * smooth(gone + 6, n, f))


def thrust(stage):
    """The folds draw the sphere in to his breast, and put it at yours, and he comes with it."""
    m = MOVES['umr_sphere']
    n, (on, off) = m['frames'], m['hit']['window']
    y = rest(stage)['sphere']
    drawn, far = np.array([0.0, 1.98, 0.46]), np.array([0.0, 1.42, 2.36])
    c = shot('umr_sphere', n, stage, sphere=[(15, drawn), (on - 7, drawn + [0, 0.05, -0.05]), (on, far, 'in'), (off - 1, far + [0, -0.05, 0.13], 'out'), (off + 6, far + [0, -0.12, 0.02]), (off + 20, y + [0, -0.16, 0.16]), (n - 6, y + [0, 0.02, 0])],
             bend=[(on - 8, (-11.0, 0, 0)), (on + 1, (17.0, 0, 0), 'in'), (off + 5, (14.0, 0, 0)), (n - 14, (-3.0, 0, 0))], head=[(on - 6, (8.0, 0, 0)), (on, (-7.0, 0, 0)), (off + 3, (5.0, 0, 0)), (n - 12, (2.0, 0, 0))],
             root=[(on - 8, (0.0, 0.05, -0.12)), (on, (0.0, -0.05, 0.10), 'in'), (off + 6, (0.0, -0.04, 0.09)), (n - 10, (0.0, 0.01, -0.01))],
             sweep=[(on - 8, (0.0, 6.0)), (on, (0.0, -21.0), 'in'), (off + 3, (0.0, -13.0)), (off + 12, (0.0, 15.0)), (off + 22, (0.0, -6.0)), (n - 6, (0.0, 1.0))], flare=[(on, -3.0), (off + 9, 5.0), (n - 12, 0.0)],
             cupL=[(on, 1.12), (n - 14, 1.0)], cupR=[(on, 1.12), (n - 14, 1.0)], lit=[(12, kit.LIT[stage]), (on - 3, _lit(stage, 0.75)), (on + 1, _lit(stage, 1.5), 'snap'), (off + 6, _lit(stage, 0.5)), (n - 10, kit.LIT[stage])])
    for s, x in rig.SIDES.items():
        for f, long, way, leave in ((0, 1.0, None, None), (on - 8, 1.0, (-0.72 * x, 0.40, 0.56), (0.80 * x, -0.50, 0.10)), (on, 1.45, (-0.34 * x, 0.16, 0.93), (0.42 * x, -0.12, 0.90)), (off + 4, 1.48, (-0.36 * x, 0.24, 0.90), (0.45 * x, -0.20, 0.86)), (off + 18, 1.12, None, None), (n, 1.0, None, None)):
            base = rest(stage)
            c.key(f, **{'way' + s: way or base['way' + s], 'leave' + s: leave or base['leave' + s], 'long' + s: (long,)})
    spin = path((0, (0, 0, 0)), (on - 8, (-60, 0, 0)), (off + 2, (170, 0, 0)), (n, (360, 0, 0), 'out'))

    def layer(f, ch):
        ch.add('sphere_rot', spin(f))
        late = rung(f - off, 24, 9) * (1 - smooth(n - 14, n, f))
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.06 * x * bump(f, on - 14, on + 3) + 0.03 * x * late, -0.10 * late, 0.0)).add('roll' + s, (26.0 * bump(f, 6, on) - 18.0 * late,))
        ch.add('wave', (6.0 * held(f, on, off, off + 8, n - 6), 0.0))
        kit.shift(ch, 'wave', 0.022 * max(0.0, f - on) * (1 - smooth(n - 16, n, f)))
    c.layer(layer).mark(snd_swing=on - 9, hit0=on, hit1=off)
    return hangs(c, stage, lambda f: 1.0 - 0.8 * held(f, 6, 20, off + 6, n - 4))


def _lit(stage, far, beats=0.0):
    """The sphere lit so far, with the nimbus as its phase has it."""
    return (max(far, kit.LIT[stage][0]), beats, kit.LIT[stage][2])


def light(stage):
    """It flares in the folds that hold it out, and the light goes straight out of it, and the folds are blown back by nothing."""
    m = MOVES['umr_light']
    n, on = m['frames'], m['shot']['frame']
    y = rest(stage)['sphere']
    out = np.array([0.0, 2.10, 1.10])
    c = shot('umr_light', n, stage, sphere=[(13, y + [0, -0.12, -0.14]), (34, out), (on - 6, out + [0, 0.03, 0.05]), (on, out + [0, 0.02, 0.09]), (on + 4, out + [0, 0.05, -0.20], 'out'), (on + 15, out + [0, -0.02, -0.06]), (n - 10, y + [0, 0.03, 0.02])],
             lit=[(16, kit.LIT[stage]), (30, _lit(stage, 0.35)), (on - 3, _lit(stage, 1.1)), (on, _lit(stage, 2.1), 'snap'), (on + 6, _lit(stage, 1.5)), (on + 22, _lit(stage, 0.35, kit.LIT[stage][1])), (n - 6, kit.LIT[stage])],
             bend=[(16, (5.0, 0, 0)), (36, (-5.0, 0, 0)), (on - 2, (-3.0, 0, 0)), (on + 5, (-10.0, 0, 0), 'out'), (on + 18, (3.0, 0, 0)), (n - 10, (0.5, 0, 0))], head=[(16, (9.0, 0, 0)), (38, (4.0, 0, 0)), (on + 6, (-8.0, 0, 0), 'out'), (on + 20, (5.0, 0, 0))],
             sweep=[(on - 2, (0.0, 3.0)), (on + 7, (0.0, -13.0), 'out'), (on + 20, (0.0, 6.0)), (n - 10, (0.0, -1.0))], cupL=[(36, 1.10), (on + 2, 1.28, 'snap'), (on + 20, 1.0)], cupR=[(36, 1.10), (on + 2, 1.28, 'snap'), (on + 20, 1.0)])
    for s, x in rig.SIDES.items():
        base = rest(stage)
        c.key(0, **{'way' + s: base['way' + s], 'leave' + s: base['leave' + s]}).key(36, **{'way' + s: (-0.62 * x, 0.36, 0.70), 'leave' + s: (0.72 * x, -0.30, 0.62)})
        c.key(on + 8, **{'way' + s: (-0.60 * x, 0.40, 0.68), 'leave' + s: (0.76 * x, -0.34, 0.54)}).key(n, **{'way' + s: base['way' + s], 'leave' + s: base['leave' + s]})

    def layer(f, ch):
        a, back = held(f, 18, on - 4, on, on + 6), rung(f - on, 25, 10) * (1 - smooth(n - 12, n, f))
        ch.add('sphere', (0.006 * a * sin(1.9 * f), 0.006 * a * sin(2.3 * f + 1), 0.0)).add('ruffle', (4.0 * a, 0.0))
        kit.shift(ch, 'ruffle', 0.03 * f * a)
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.08 * x * back, 0.04 * back, -0.16 * back)).add('roll' + s, (20.0 * back,))
        ch.add('sphere_rot', (0.0, 200.0 * smooth(8, n, f) + 160.0 * smooth(on - 20, on + 20, f), 0.0))
    c.layer(layer).mark(snd_hum=on - 34, snd_pulse=on - 6)
    return hangs(c, stage, lambda f: 1.0 - 0.7 * held(f, 6, 30, on + 10, n - 6))


def arch(stage):
    """One fold lets go. The other has the sphere, and carries it out to his right and behind him, lit; and it comes round, with the light standing out of it, and
    the whole cloth is wound after it."""
    m = MOVES['umr_arch']
    n, (on, off), (a0, a1) = m['frames'], m['sweep']['window'], m['sweep']['arc']
    y0 = rest(stage)['sphere']
    round_ = path((8, 0.0), (on - 9, a0 + 7.0, 'smooth'), (on, a0), (off, a1, 'linear'), (off + 7, a1 - 15.0, 'out'), (off + 14, a1 - 12.0), (n - 5, 0.0, 'smooth'))
    c = shot('umr_arch', n, stage, lit=[(14, kit.LIT[stage]), (on - 8, _lit(stage, 0.8)), (on, _lit(stage, 1.7), 'snap'), (off - 4, _lit(stage, 1.45)), (off + 8, _lit(stage, 0.4)), (n - 10, kit.LIT[stage])],
             holdL=[(8, 1.0), (22, 0.0, 'smooth'), (off + 6, 0.0), (n - 7, 1.0, 'smooth')])

    def place(f):
        a = float(round_(f)[0])
        k = held(f, 6, on - 14, off + 4, n - 5)
        r = 1.12 + 0.08 * bump(f, on, off)
        at = np.array([-sin(radians(a)) * r, 1.86 + 0.08 * bump(f, on - 12, off + 6), cos(radians(a)) * r])
        return a, k, y0 + (at - y0) * k

    def layer(f, ch):
        a, k, at = place(f)
        was, soon = place(max(0, f - 5))[0], place(min(n, f + 4))[0]
        quick = held(f, on - 4, on + 8, off - 4, off + 8)
        ch['sphere'] = at
        ch.add('sphere_rot', (0.0, -a * k, 0.0))
        ch.add('bend', (3.0 * quick, -0.42 * soon * k, 0.045 * a * k - 5.0 * quick)).add('head', (4.0 * k, -0.22 * soon * k, 2.0 * quick))  # (he looks where it will be)
        ch.add('twirl', (0.17 * (was - a) * k + 0.10 * was * k,)).add('flare', (7.0 * quick,)).add('sweep', (6.0 * sin(radians(was)) * k, -4.0 * cos(radians(was)) * k))
        ch.add('root', (0.05 * sin(radians(a)) * k, 0.02 * quick, -0.05 * cos(radians(a)) * k))
        out = np.array([-sin(radians(a)), 0.30, cos(radians(a))])
        trail = np.array([-cos(radians(a)), 0.0, -sin(radians(a))])  # the way the arc is taken from
        base = rest(stage)
        ch['wayR'] = np.array(base['wayR']) * (1 - k) + (out - 0.45 * quick * trail) * k
        ch['leaveR'] = np.array(base['leaveR']) * (1 - k) + np.array([-0.85 + 0.25 * smooth(60, 0, a), -0.30, -0.42 + 0.95 * smooth(100, -10, a)]) * k
        ch['longR'] = np.array([1.0 + 0.06 * quick])
        ch.add('bellyR', 0.16 * quick * trail + [0.0, 0.05 * quick, 0.0]).add('cupR', (0.14 * k,)).add('rollR', (30.0 * quick,))
        late = place(max(0, f - 9))[0]
        ch['endL'] = np.array([0.50 + 0.16 * quick, 0.80 + 0.30 * quick, 0.10 + 0.40 * sin(radians(late)) * k + 0.18 * (1 - k)])  # (and the empty one streams behind)
        ch['endwayL'] = np.array([0.30 + 0.5 * quick, -0.85, 0.55 * quick * (1 if a > 30 else -0.4)])
        ch.add('bellyL', (0.05 * k * sin(tau * f / 31), 0.0, 0.05 * k * sin(tau * f / 27 + 1)))
    c.layer(layer).mark(snd_swing=[12, on + 4], snd_hum=on - 26)
    return hangs(c, stage, lambda f: 1.0 - 0.8 * held(f, 6, 24, off + 6, n - 4))


def calls():
    """It is held up in both folds over everything, and beats, and they come who sit on the thrones."""
    m = MOVES['summon']
    n, on = m['frames'], m['effect']['window'][0]
    y = np.array(kit.FORWARD)
    up = np.array([0.0, 2.82, 0.92])
    c = shot('summon', n, 1, only=True, sphere=[(12, y + [0, -0.20, -0.10]), (on - 6, up), (on + 4, up + [0, 0.05, 0.02]), (on + 14, up + [0, -0.04, 0.04]), (n - 7, y + [0, -0.03, 0.02])],
             lit=[(12, (0.7, 1, 1)), (on - 2, (1.2, 0.4, 1.2)), (on + 1, (1.9, 0, 1.5), 'snap'), (on + 14, (1.1, 0.6, 1.2)), (n - 6, kit.LIT[1])], blaze=[(12, 0.9), (on + 2, 1.24), (n - 12, 1.0)],
             bend=[(12, (7.0, 0, 0)), (on, (-10.0, 0, 0)), (on + 14, (-8.0, 0, 0)), (n - 8, (1.5, 0, 0))], head=[(12, (8.0, 0, 0)), (on, (-14.0, 0, 0)), (on + 14, (-12.0, 0, 0)), (n - 9, (2.0, 0, 0))],
             flare=[(14, -2.0), (on + 3, 5.0), (n - 14, -1.0)], root=[(12, (0, -0.05, 0)), (on, (0, 0.08, 0)), (n - 10, (0, -0.01, 0))], longL=[(on, 1.04), (n - 10, 1.0)], longR=[(on, 1.04), (n - 10, 1.0)])
    for s, x in rig.SIDES.items():
        base = rest(1)
        c.key(0, **{'way' + s: base['way' + s], 'leave' + s: base['leave' + s]}).key(on, **{'way' + s: (-0.42 * x, 0.86, 0.22), 'leave' + s: (0.86 * x, 0.10, 0.50)})
        c.key(on + 14, **{'way' + s: (-0.42 * x, 0.86, 0.24), 'leave' + s: (0.86 * x, 0.04, 0.50)}).key(n, **{'way' + s: base['way' + s], 'leave' + s: base['leave' + s]})

    def layer(f, ch):
        late = rung(f - on, 30, 14) * (1 - smooth(n - 14, n, f))
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.09 * x * bump(f, 8, on + 6), -0.05 * late, 0.0)).add('roll' + s, (22.0 * bump(f, 6, n - 8),))
        ch.add('wave', (5.0 * bump(f, on - 10, n), 0.0))
        kit.shift(ch, 'wave', 0.02 * f * bump(f, 6, n))
        ch.add('sphere_rot', (0.0, 360.0 * smooth(6, n - 4, f), 0.0))
    c.layer(layer).mark(snd_chant=6, snd_wake=on - 4)
    return hangs(c, 1)


def seals():
    """It is let down till it is nearly on the floor, and where its light touches there are the feet of the hexagonal thrones."""
    m = MOVES['umr_seals']
    n, on = m['frames'], m['marks']['frame']
    y = np.array(kit.FORWARD)
    low = np.array([0.0, 0.56, 1.06])
    c = shot('umr_seals', n, 1, only=True, sphere=[(9, y + [0, 0.14, -0.04]), (on, low, 'in'), (on + 5, low + [0, 0.10, 0.0], 'out'), (on + 14, low + [0, 0.05, 0.02]), (n - 12, y + [0, -0.12, 0.06]), (n - 5, y + [0, 0.02, 0])],
             lit=[(12, (0.8, 1, 1)), (on - 3, (1.0, 0.3, 1.0)), (on, (1.95, 0, 1.2), 'snap'), (on + 16, (1.0, 0.7, 1.0)), (n - 6, kit.LIT[1])],
             bend=[(9, (-5.0, 0, 0)), (on, (20.0, 0, 0), 'in'), (on + 12, (17.0, 0, 0)), (n - 12, (-2.0, 0, 0))], head=[(10, (-6.0, 0, 0)), (on + 2, (17.0, 0, 0)), (on + 14, (13.0, 0, 0)), (n - 12, (-3.0, 0, 0))],
             root=[(9, (0, 0.05, 0)), (on, (0, -0.06, -0.10), 'in'), (n - 12, (0, 0.01, 0))], flare=[(on, 1.0), (on + 6, 9.0, 'out'), (on + 18, -2.0), (n - 10, 1.0)])
    for s, x in rig.SIDES.items():
        base = rest(1)
        c.key(0, **{'way' + s: base['way' + s], 'leave' + s: base['leave' + s], 'long' + s: (1.0,)}).key(on, **{'way' + s: (-0.66 * x, -0.45, 0.60), 'leave' + s: (0.50 * x, -0.72, 0.48), 'long' + s: (1.12,)})
        c.key(on + 14, **{'way' + s: (-0.68 * x, -0.36, 0.60), 'leave' + s: (0.50 * x, -0.72, 0.46), 'long' + s: (1.10,)}).key(n, **{'way' + s: base['way' + s], 'leave' + s: base['leave' + s], 'long' + s: (1.0,)})

    def layer(f, ch):
        late = rung(f - on, 26, 11) * (1 - smooth(n - 14, n, f))
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.07 * x * late, -0.08 * late, 0.05 * late)).add('roll' + s, (22.0 * late,))
        ch.add('ruffle', (4.0 * bump(f, on - 2, n - 4), 0.0)).add('sweep', (0.0, 7.0 * late))
        kit.shift(ch, 'ruffle', 0.02 * f * bump(f, 6, n))
        ch.add('sphere_rot', (360.0 * smooth(4, n - 4, f), 0.0, 0.0))
    c.layer(layer).mark(snd_swing=on - 14, snd_wake=on - 1)
    return hangs(c, 1, lambda f: 1.0 - 0.6 * held(f, 6, 24, on + 14, n - 4))


def yields():
    """It is over, for him: the empty folds open to either side, to show you the way, and he is a little farther off."""
    m = MOVES['umr_yield']
    n, gone = m['frames'], m['effect']['window'][0]
    c = shot('umr_yield', n, 2, only=True, bend=[(24, (7.0, 0, 0)), (gone, (5.0, 0, 0)), (gone + 1, (0.0, 0, 0), 'snap')], head=[(26, (16.0, 0, 0)), (gone, (12.0, 0, 0)), (gone + 1, (0.0, 0, 0), 'snap')])
    size = path((0, 1.0), (gone - 12, 1.0), (gone, 0.22, 'in'), (gone + 1, 1.0, 'hold'))

    def layer(f, ch):
        if f > gone:
            return
        k = float(size(f)[0])
        open_ = smooth(2, 25, f)
        ch['girth'] = np.array([1.0 + (k - 1.0) * a for a in (0.80, 1.0, 1.04, 1.06)])
        for s, x in rig.SIDES.items():
            late = smooth(5 + 2 * x, 28 + 2 * x, f)
            ch.add('end' + s, (0.78 * x * late, 0.86 * late, 0.26 * late)).add('endway' + s, (1.1 * x * open_, 0.86 * open_, 0.35 * open_)).add('leave' + s, (0.45 * x * open_, 0.62 * open_, 0.2 * open_))
            ch.add('belly' + s, (0.0, -0.05 * late, 0.0)).add('roll' + s, (18.0 * late,))
        t = smooth(gone - 14, gone, f)
        ch.add('ruffle', (9.0 * t, 0.0)).add('twirl', (10.0 * t,)).add('root', (0.0, 0.10 * t, 0.0))
        kit.shift(ch, 'ruffle', 0.05 * f * t)
    c.layer(layer).mark(snd_swing=gone - 12)
    return hangs(c, 2)


def clips(sk, mod):
    return [*(make(k) for make in (veil, step, thrust, light, arch) for k in (0, 1)), calls(), seals(), yields()]
