"""
'Umr at-Tawil come, and changed (docs/creature_models/umr_at_tawil.md, Phase 19c). There is a length of cloth, hung in the air by nothing; and something fills it from
inside, not all at once, and not as a man would. At three fifths of him he has the sphere put forward, over your head, and it wakes: "a chanting"
"followed no rhythm of earth". At a quarter the light stops where it stood in its beat, and he lets it go; and it stays where it is.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import umr_kit as kit
import umr_rig as rig
from umr_kit import Shrouded, bump, held, path, rest, rung, shot, smooth, turns


def arrive():
    n, LAID = 430, 11  # (the white is on the screen until then, and he is let down out of the way he is carried)
    FILLS, WHOLE, BALL = 122, 318, 232  # when something begins to be in it; when it is he; when there is something round in the folds
    limp = (0.36, 0.20, 0.24, 0.42)
    c = shot('arrive', n, 0, girth=[(LAID, limp), (60, (0.36, 0.19, 0.22, 0.38)), (FILLS, (0.36, 0.21, 0.25, 0.42)), (FILLS + 26, (0.40, 0.62, 0.30, 0.44)), (FILLS + 58, (0.42, 0.74, 1.06, 0.62)), (FILLS + 92, (0.56, 0.66, 0.96, 1.26)), (FILLS + 126, (0.70, 1.13, 0.78, 1.10)),
                                             (WHOLE - 34, (0.62, 1.05, 0.98, 0.93)), (WHOLE, (1.08, 0.98, 1.05, 1.03)), (WHOLE + 34, (0.99, 1.01, 0.99, 1.0))],
             bend=[(LAID, (0, 0, 9)), (44, (3, 8, -6)), (84, (-2, -6, 5)), (FILLS, (2, 4, -2)), (FILLS + 26, (0, 16, -13)), (FILLS + 60, (-9, -10, 10)), (FILLS + 98, (13, 9, 4)), (FILLS + 136, (-6, -5, -7)), (WHOLE - 14, (4, 0, 2)), (WHOLE + 14, (-3, 0, 0)), (WHOLE + 50, (0.6, 0, 0))],
             head=[(LAID, (0, 0, 14)), (50, (6, 0, -10)), (FILLS, (4, 0, 8)), (FILLS + 40, (10, 0, 26)), (FILLS + 90, (38, 0, -14)), (WHOLE - 40, (47, 10, 8)), (WHOLE - 4, (30, 4, 2)), (WHOLE + 16, (-9, 0, 0), 'out'), (WHOLE + 46, (2, 0, 0))],
             root=[(LAID, (0, 0.10, 0)), (FILLS, (0, 0.06, 0)), (FILLS + 60, (0, -0.06, 0)), (WHOLE - 20, (0, -0.09, 0)), (WHOLE + 14, (0, 0.04, 0)), (WHOLE + 60, (0, 0, 0))],
             sphere_rot=[(LAID, (0, 0, 0)), (BALL - 40, (0, -200, 0), 'smooth'), (BALL, (0, -200, 0), 'linear'), (WHOLE + 20, (0, 0, 0))])  # (wound back while there is none)
    for name, keys in {  # it is pushed at from inside, here and there, by something finding out how large it is
        'sh0': [(FILLS + 6, 0.0), (FILLS + 24, 0.26), (FILLS + 50, 0.10), (WHOLE - 60, 0.16)], 'sh3': [(FILLS + 34, 0.0), (FILLS + 54, 0.28), (FILLS + 84, 0.05)], 'sh4': [(FILLS + 62, 0.0), (FILLS + 86, 0.25), (FILLS + 118, 0.02)],
        'sh2': [(FILLS + 96, 0.0), (FILLS + 118, 0.22), (FILLS + 150, 0.03)], 'sh1': [(FILLS + 104, 0.0), (FILLS + 130, 0.24), (WHOLE - 30, 0.05)], 'sh5': [(WHOLE - 60, 0.0), (WHOLE - 14, 0.24), (WHOLE + 18, -0.03)],
    }.items():
        c.key(0, **{name: (0.0,)})
        for f, v in keys:
            c.key(f, 'smooth', **{name: (v,)})
        c.key(WHOLE + 50, 'smooth', **{name: (0.0,)}).key(n, **{name: (0.0,)})
    for s, x in rig.SIDES.items():
        base = rest(0)
        c.keys.pop('hold' + s, None)
        c.key(0, **{'hold' + s: base['hold' + s]}).key(LAID, **{'hold' + s: (0.0,)}).key(BALL + 6, **{'hold' + s: (0.0,)}).key(BALL + 46 + 6 * x, 'smooth', **{'hold' + s: (1.0,)}).key(n, **{'hold' + s: (1.0,)})
        c.key(0, **{'end' + s: base['end' + s]}).key(LAID, **{'end' + s: (0.10 * x, 0.66, 0.17)}).key(BALL - 20, **{'end' + s: (0.13 * x, 0.70, 0.22)}).key(BALL + 16, **{'end' + s: (0.20 * x, 1.30, 0.62)}).key(n, **{'end' + s: base['end' + s]})
        c.key(0, **{'leave' + s: base['leave' + s]}).key(LAID, **{'leave' + s: (0.10 * x, -1.0, 0.10)}).key(BALL - 26, **{'leave' + s: (0.16 * x, -1.0, 0.16)}).key(BALL + 50, 'smooth', **{'leave' + s: base['leave' + s]}).key(n, **{'leave' + s: base['leave' + s]})
        c.key(0, **{'cup' + s: base['cup' + s]}).key(LAID, **{'cup' + s: (0.55,)}).key(BALL, **{'cup' + s: (0.50,)}).key(BALL + 42, 'smooth', **{'cup' + s: (1.05,)}).key(n, **{'cup' + s: (1.0,)})
        c.key(0, **{'long' + s: base['long' + s]}).key(LAID, **{'long' + s: (0.94,)}).key(BALL, **{'long' + s: (0.94,)}).key(BALL + 40, 'smooth', **{'long' + s: (1.0,)}).key(n, **{'long' + s: (1.0,)})
    grows = path((0, 1.0), (LAID - 3, 0.0, 'smooth'), (BALL, 0.0), (BALL + 40, 1.08), (BALL + 54, 1.0))
    at = path((0, rig.SPHERE), (LAID, (0.0, 1.62, 0.30), 'smooth'), (BALL, (0.0, 1.62, 0.34)), (BALL + 44, rig.SPHERE + [0, -0.07, 0.03]), (BALL + 70, rig.SPHERE), (n, rig.SPHERE))

    def layer(f, ch):
        ch['scale_sphere'] = np.full(3, max(1e-3, float(np.ravel(grows(f))[0])))
        ch['sphere'] = at(f)
        empty = smooth(0, LAID, f) - smooth(FILLS + 10, WHOLE, f)
        a = tau * f / 143.0  # (hung by its middle, and turning a little one way and the other)
        ch.add('bend', (2.6 * empty * sin(a), 14.0 * empty * sin(0.5 * a + 0.4), 3.4 * empty * sin(0.83 * a + 1.0))).add('sweep', (6.0 * empty * sin(0.83 * a), 5.0 * empty * sin(a - 0.9)))
        ch.add('twirl', (9.0 * empty * sin(0.5 * a - 0.3),)).add('wave', (4.6 * empty + 7.0 * bump(f, FILLS, WHOLE), 0.0)).add('ruffle', (6.0 * empty + 4.0 * bump(f, FILLS, WHOLE), 0.0))
        done = smooth(WHOLE + 20, n, f)
        kit.shift(ch, 'wave', f / 118.0 * (1 - done))
        kit.shift(ch, 'ruffle', f / 160.0 * (1 - done))
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.05 * empty * sin(a - 0.7 * x), 0.0, 0.05 * empty * sin(0.8 * a + x)))
        for k, (f0, x, z) in enumerate(((FILLS + 22, 1.0, 0.1), (FILLS + 54, -1.0, 0.0), (FILLS + 86, 0.2, -1.0), (FILLS + 120, 0.4, 0.9), (WHOLE + 2, 0.0, -0.8))):  # (and at each the whole cloth is knocked, and swings)
            r = rung(f - f0 + 8, 34, 13) * (1 - done)
            ch.add('root', (0.035 * x * r, 0.0, 0.035 * z * r)).add('sweep', (-6.0 * x * r, -6.0 * z * r))
    c.layer(layer).mark(whole=10, snd_swing=[FILLS + 20, FILLS + 52, FILLS + 84, FILLS + 118], snd_pulse=[60, WHOLE + 4], snd_hum=BALL + 8, snd_wake=WHOLE - 8)
    return kit.hangs(c, 0, lambda f: 1.0 - smooth(0, LAID, f) + smooth(WHOLE - 20, n, f))


def wakes():
    """Nothing has wounded him: he has only stopped. He puts the sphere forward, higher than your head, and something begins to chant."""
    n, UP, WAKES = 216, 92, 118
    y0, y1 = rig.SPHERE, kit.FORWARD
    end = rest(1)
    c = shot('phase', n, 0, sphere=[(18, y0 + [0, 0.02, -0.02]), (44, y0 + [0, -0.30, 0.10]), (UP, y1 + [0, 0.40, 0.18]), (WAKES, y1 + [0, 0.46, 0.20]), (WAKES + 30, y1 + [0, 0.34, 0.14]), (n - 26, y1 + [0, 0.03, 0.02])],
             bend=[(18, (-1, 0, 0)), (44, (9, 0, 0)), (UP, (-8, 0, 0)), (WAKES + 6, (-11, 0, 0)), (WAKES + 44, (-4, 0, 0)), (n - 24, (1, 0, 0))], head=[(20, (12, 0, 0)), (46, (17, 0, 0)), (UP, (-6, 0, 0)), (WAKES + 8, (-13, 0, 0)), (n - 30, (2, 0, 0))],
             girth=[(20, (0.97, 0.95, 0.95, 0.97)), (UP, (1.0, 1.03, 1.05, 1.05)), (WAKES + 5, (1.03, 1.09, 1.12, 1.10)), (WAKES + 44, (1.0, 1.0, 1.0, 1.0))], flare=[(30, -2.0), (UP, 2.0), (WAKES + 9, 10.0, 'out'), (WAKES + 34, 1.0), (n - 24, 1.0)],
             root=[(44, (0, -0.06, 0)), (UP, (0, 0.10, 0)), (WAKES + 8, (0, 0.13, 0)), (n - 30, (0, 0.01, 0))])
    c.keys['lit'] = [(float(f), np.array(v, float), e) for f, v, e in ((0, (0, 0, 0), 'cr'), (UP - 30, (0, 0, 0), 'cr'), (UP, (0.22, 0.4, 0.0), 'cr'), (WAKES - 6, (0.30, 0.6, 0.0), 'cr'), (WAKES, (2.2, 0.0, 0.7), 'snap'), (WAKES + 22, (1.35, 0.4, 1.5), 'cr'), (WAKES + 50, (1.0, 0.9, 1.15), 'cr'), (n, kit.LIT[1], 'cr'))]
    c.keys['blaze'] = [(float(f), np.array([v], float), e) for f, v, e in ((0, 0.0, 'cr'), (WAKES - 2, 0.0, 'cr'), (WAKES + 14, 1.26, 'out'), (WAKES + 34, 0.92, 'cr'), (WAKES + 56, 1.05, 'cr'), (n, 1.0, 'cr'))]
    for name in ('sphere', 'wayL', 'wayR', 'leaveL', 'leaveR'):
        c.keys[name] = [k for k in c.keys.get(name, [(0.0, np.ravel(np.asarray(rest(0)[name], float)), 'cr')]) if k[0] < n] + [(float(n), np.ravel(np.asarray(end[name], float)), 'cr')]
    for s, x in rig.SIDES.items():
        c.key(20, **{'way' + s: rest(0)['way' + s], 'leave' + s: rest(0)['leave' + s]}).key(52, **{'way' + s: (-0.80 * x, 0.10, 0.58), 'leave' + s: (0.92 * x, -0.34, 0.22)})  # (they open wide, and come together again under it)
        c.key(UP, **{'way' + s: (-0.50 * x, 0.76, 0.42), 'leave' + s: (0.88 * x, -0.06, 0.50)}).key(WAKES + 24, **{'way' + s: (-0.52 * x, 0.74, 0.44), 'leave' + s: (0.84 * x, -0.14, 0.54)})

    def layer(f, ch):
        late = rung(f - WAKES, 32, 15) * (1 - smooth(n - 30, n, f))
        for s, x in rig.SIDES.items():
            ch.add('belly' + s, (0.13 * x * bump(f, 22, UP) + 0.07 * x * late, 0.05 * late, -0.10 * late)).add('roll' + s, (26.0 * bump(f, 22, UP + 10) + 16.0 * late,))
        ch.add('sweep', (0.0, -8.0 * late)).add('ruffle', (7.0 * bump(f, WAKES - 4, n - 14), 0.0)).add('wave', (5.0 * bump(f, UP - 20, n - 10), 0.0))
        kit.shift(ch, 'ruffle', 1.0 * smooth(WAKES - 10, n, f))
        kit.shift(ch, 'wave', 1.0 * smooth(UP - 20, n, f))
        shake = held(f, WAKES - 26, WAKES - 4, WAKES, WAKES + 6)
        ch.add('sphere', (0.007 * shake * sin(1.7 * f), 0.008 * shake * sin(2.2 * f), 0.0)).add('sphere_rot', (0.0, 720.0 * smooth(40, n - 10, f), 0.0))
    c.layer(layer).mark(whole=10, swap=n - 26, snd_pulse=[16, 60], snd_swing=[34, WAKES + 3], snd_chant=WAKES - 24, snd_wake=WAKES - 2, snd_hum=WAKES + 14)
    kit.stirs(c, 0, lambda f: 1.0 - smooth(0, 26, f))
    return kit.hangs(c, 1, lambda f: smooth(WAKES + 8, n, f))


def stills():
    """The light stops where it stood in its beat. The folds come away from the sphere, and hang; it does not fall."""
    n, STOPS, LETS = 190, 46, 76
    c = shot('phase@2', n, 1, only=True)
    end, base = rest(2), rest(1)

    def to(name, *keys):
        c.keys[name] = [(float(f), np.ravel(np.asarray(v, float)), e) for f, v, e in ((0, base[name], 'cr'), *keys, (n, end[name], 'cr'))]
    to('lit', (STOPS - 14, (1.3, 1.0, 1.1), 'cr'), (STOPS, (1.0, 0.0, 1.6), 'snap'), (STOPS + 40, (0.86, 0.0, 1.35), 'cr'), (n - 20, end['lit'], 'cr'))
    to('blaze', (STOPS - 10, (1.1,), 'cr'), (STOPS + 2, (1.18,), 'out'), (STOPS + 60, (1.04,), 'cr'))
    to('still', (STOPS - 22, (0.0,), 'cr'), (STOPS, (0.93,), 'smooth'), (LETS, (0.90,), 'cr'), (n - 30, (1.0,), 'cr'))
    to('sphere', (STOPS - 18, np.array(kit.FORWARD) + [0.05, 0.10, 0.03], 'cr'), (STOPS, np.array(kit.FORWARD) + [0.02, 0.08, 0.02], 'smooth'), (LETS + 6, np.array(kit.FORWARD) + [0.02, 0.08, 0.02], 'linear'), (n - 34, np.array(kit.STILL), 'smooth'))
    to('bend', (STOPS - 16, (3, 5, 7), 'cr'), (STOPS, (1, 2, 4), 'smooth'), (LETS + 4, (1, 2, 4), 'linear'), (LETS + 40, (5, 0, 0), 'smooth'), (n - 30, (1.5, 0, 0), 'smooth'))
    to('head', (STOPS - 16, (0, 0, -8), 'cr'), (STOPS + 4, (2, 0, -5), 'smooth'), (LETS + 8, (2, 0, -5), 'linear'), (LETS + 48, (13, 0, 0), 'smooth'), (n - 26, (4, 0, 0), 'smooth'))
    to('flare', (STOPS, (4.0,), 'cr'), (LETS, (4.0,), 'linear'), (LETS + 40, (-1.0,), 'smooth'))
    for i, (s, x) in enumerate(rig.SIDES.items()):
        off = LETS + 9 * i
        free = np.array([0.34 * x, 1.30, 0.80])
        to('hold' + s, (off, (1.0,), 'cr'), (off + 15, (0.0,), 'in'))
        to('end' + s, (off, free, 'cr'), (off + 14, free, 'cr'), (off + 30, (0.44 * x, 0.66, 0.24), 'in'), (off + 43, (0.50 * x, 0.76, 0.47), 'smooth'), (off + 58, (0.45 * x, 0.71, 0.31), 'smooth'), (off + 76, (0.465 * x, 0.722, 0.372), 'smooth'))
        to('endway' + s, (off, (0.1 * x, -0.6, 0.7), 'cr'), (off + 20, (0.05 * x, -0.9, 0.5), 'cr'), (off + 32, (0.05 * x, -1.0, -0.35), 'smooth'), (off + 45, (0.08 * x, -1.0, 0.22), 'smooth'), (off + 62, (0.05 * x, -1.0, -0.04), 'smooth'))
        to('leave' + s, (off + 4, base['leave' + s], 'cr'), (off + 34, end['leave' + s], 'smooth'))
        to('way' + s, (off, base['way' + s], 'cr'), (off + 14, end['way' + s], 'cr'))
        to('cup' + s, (off, (1.0,), 'cr'), (off + 12, (1.22,), 'out'), (off + 36, (0.95,), 'smooth'))
    for name in ('sh0', 'sh2', 'sh5'):
        c.keys[name] = [(0.0, np.zeros(1), 'cr'), (float(STOPS), np.array(end[name], float), 'smooth'), (float(n), np.array(end[name], float), 'cr')]

    def layer(f, ch):
        for i, (s, x) in enumerate(rig.SIDES.items()):
            late = rung(f - LETS - 9 * i - 26, 27, 13) * (1 - smooth(n - 24, n, f))
            ch.add('belly' + s, (0.0, 0.0, 0.07 * late)).add('sweep', (1.0 * x * late, 2.0 * late))
        ch.add('wave', (5.0 * bump(f, LETS + 14, n - 20), 0.0))
        kit.shift(ch, 'wave', smooth(LETS, n, f))
        ch.add('sphere_rot', (0.0, 40.0 * (smooth(0, STOPS, f) - smooth(LETS, n, f)), 0.0))
    c.layer(layer).mark(whole=10, swap=n - 26, snd_chant=0, snd_wake=STOPS - 2, snd_swing=[LETS + 10, LETS + 20], snd_hum=STOPS + 8, snd_pulse=n - 40)
    kit.stirs(c, 1, lambda f: 1.0 - smooth(STOPS - 20, STOPS, f))
    return kit.hangs(c, 2, lambda f: smooth(STOPS, n, f))


def clips(sk, mod):
    return [arrive(), wakes(), stills()]
