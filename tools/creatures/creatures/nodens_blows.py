"""
What Nodens does with his own hands and voice (docs/creature_models/nodens.md, §10; Phase 21a), on the game's own frames: his right hand swept over
the rim, the palm leading it; his left raised open over his head and brought down flat, the flames running up his beard as it rises; his right
palm turned out at whoever he means, and the light goes from it in ribbons; and the bellow, a breath drawn with his whole back, his beard lifted by
his own voice as his head goes across. He leans out from the hips to strike, for the shell is between him and all he reaches, and the dolphins
bear up under the side he leans to.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip
from nodens_clips import MOVES, bow
from nodens_poses import bent, burning, counters, own, rocked, shoulder, swimming, toward
from swim_poses import alive, bump, points, reach, rest, smooth
from swim_strike import struck_at
from swim_trail import Trail


def bears(r, left=(0.0, 0.0), right=(0.0, 0.0), ahead=0.0):
    """How the dolphins stand under a lean: (lifted, nose down) for each, both slid `ahead`."""
    out = {}
    for s, (up, nose) in (('L', left), ('R', right)):
        out['dol' + s + '_at'] = np.array([0.0, up, ahead])
        out['dol' + s] = r['dol' + s] + own(s, nose, 0.0, 0.0)
        out['dhead' + s] = r['dhead' + s] - own(s, 0.6 * nose, 0.0, 0.0)
        out['dtail' + s] = r['dtail' + s] + bent(s, *[-0.5 * nose * k for k in (0.4, 0.7, 1.0, 1.2, 1.6)])
    return out


def live(c, mod, sk, n, seed, free='LR', depth=0.6, **more):
    """What every blow has under it: the two swimming, the shell on the water, the flames, the breath, and all that trails."""
    c.layer(swimming(n, rate=(max(1, round(n / 34)), max(1, round(n / 28))), size=1.0, heave=0.022, seed=seed))
    c.layer(rocked(n, size=0.6, count=(2, 1), seed=seed))
    c.layer(burning(n, seed=seed))
    c.layer(alive(n, depth=depth, seed=seed, free=free))
    c.layer(Trail(mod, sk, c, **more))
    return c


def hand(sk, mod):
    m = MOVES['nodens_hand']
    n, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('nodens_hand', n, base=b)
    c.key(0, **r)
    # he turns away from it and draws the hand back low, open; his eyes stay on whom he means it for
    back = bow(r, (0.03, -0.01, -0.02), 4.0, -26.0, -5.0, 24.0, 2.0, shell=(1.0, -3.0, 2.0), hangL=r['hangL'] + [0.05, 0.06, 0.12], **bears(r, (0.03, 0.0), (-0.05, 2.0)))
    back = toward(mod, sk, dict(back, elbowR=np.array([-0.8, -0.2, -0.6]), curlR=np.array([12.0])), 'R', 'handR', shoulder(mod, sk, back, 'R') + [-0.58, -0.42, -0.12],
                  palm=(0.25, 0.05, 0.95), fingers=(-0.86, -0.42, 0.10))
    c.key(11, ease='smooth', **back)
    deep = bow(r, (0.04, -0.03, -0.04), 14.0, -40.0, -8.0, 34.0, -8.0, shell=(2.0, -5.0, 3.0), hangL=r['hangL'] + [0.09, 0.10, 0.16], curlL=(8.0,),
               **bears(r, (0.05, 0.0), (-0.09, 4.0)))
    deep = toward(mod, sk, dict(deep, elbowR=np.array([-0.8, -0.1, -0.6]), curlR=np.array([6.0]), spreadR=np.array([10.0])), 'R', 'handR',
                  shoulder(mod, sk, deep, 'R') + [-0.76, -0.34, -0.18], palm=(0.30, 0.0, 0.92), fingers=(-0.90, -0.40, 0.05))
    c.key(20, ease='smooth', **deep)
    # and round over the rim, out from the hips, the palm before it all the way
    for f, yaw, roll, gaze, ease in ((h0, -30.0, -14.0, 12.0, 'in'), (0.5 * (h0 + h1), 6.0, 0.0, 0.0, 'linear'), (h1, 48.0, 15.0, -16.0, 'linear')):
        t = (f - h0) / (h1 - h0)
        a = np.radians(m['hit']['arc'][0] + (m['hit']['arc'][1] - m['hit']['arc'][0]) * t)
        keys = bow(r, (0.02 - 0.05 * t, -0.10, -0.10), 46.0, yaw, roll, gaze, -34.0, shell=(7.0, -4.0 + 9.0 * t, 3.0 - 6.0 * t), shell_at=(0.0, -0.02, 0.06),
                   curlR=(4.0,), thumbR=(2.0,), spreadR=(12.0,),
                   **bears(r, (-0.02 - 0.07 * t, 4.0 + 2.0 * t), (-0.10 + 0.06 * t, 6.0 - 2.0 * t), 0.05))
        keys = counters(mod, sk, keys, 'L', (0.40 - 0.04 * t, -0.60 + 0.05 * t, 0.02 - 0.26 * t))
        keys = toward(mod, sk, dict(keys, elbowR=np.array([-0.9, 0.35, -0.3])), 'R', 'handR', struck_at(mod, m['hit'], f), share=0.95,
                      palm=(np.cos(a), -0.12, np.sin(a)), fingers=(-np.sin(a), -0.45, np.cos(a)))
        c.key(f, ease=ease, **keys)
    past = bow(r, (-0.04, -0.06, -0.06), 32.0, 46.0, 10.0, -20.0, -24.0, shell=(3.0, 5.0, -2.5), curlR=(14.0,),
               **bears(r, (-0.08, 3.0), (0.03, 0.0)))
    past = counters(mod, sk, past, 'L', (0.36, -0.58, -0.20), 14.0)
    past = toward(mod, sk, dict(past, elbowR=np.array([-0.7, 0.2, 0.3])), 'R', 'handR', shoulder(mod, sk, past, 'R') + [0.62, -0.42, 0.42], share=0.86,
                  palm=(0.55, -0.35, -0.75), fingers=(0.70, -0.50, 0.40))
    c.key(39, ease='out', **past)
    c.key(48, ease='smooth', **bow(r, (-0.01, -0.01, -0.01), 6.0, 10.0, 1.0, -4.0, -2.0, shell=(-1.5, 1.0, -1.0), hangR=r['hangR'] + [0.14, 0.02, 0.12], curlR=(16.0,),
                                   **bears(r, (0.02, -1.0), (0.0, 0.0))))
    c.key(n, ease='smooth', **r)
    c.key(0, morph_flames=b['morph_flames']).key(22, ease='smooth', morph_flames=(0.55,)).key(h1, morph_flames=(0.70,)).key(n, ease='smooth', morph_flames=b['morph_flames'])
    c.mark(hit0=h0, hit1=h1)
    return live(c, mod, sk, n, 0.6, free='', carry=(m['motion']['window'], m['motion']['distance']))


def palm(sk, mod):
    m = MOVES['nodens_palm']
    n, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('nodens_palm', n, base=b)
    c.key(0, **r)
    half = bow(r, (-0.02, -0.02, 0.0), 6.0, 8.0, 4.0, -4.0, 6.0, shell=(2.0, 0.0, 2.0), **bears(r, (-0.04, 1.0), (-0.02, 1.0)))
    half = toward(mod, sk, dict(half, elbowL=np.array([1.0, -0.3, 0.1]), curlL=np.array([20.0])), 'L', 'handL', shoulder(mod, sk, half, 'L') + [0.38, -0.22, 0.42],
                  palm=(-0.45, 0.85, 0.10), fingers=(0.25, 0.30, 0.90))
    c.key(12, ease='smooth', **half)
    # up it goes over his head, open, and the shell with it as the dolphins rise; he looks up along it, then down where it will fall
    up = bow(r, (0.02, 0.02, -0.04), -13.0, 12.0, -6.0, -6.0, -8.0, shell=(-6.0, 2.0, -1.5), shell_at=(0.0, 0.02, -0.04), hangR=r['hangR'] + [-0.10, 0.05, 0.02], curlR=(16.0,),
             clavL=(0.0, 0.0, 16.0), **bears(r, (0.08, -4.0), (0.06, -3.0)))
    up = toward(mod, sk, dict(up, elbowL=np.array([1.0, 0.1, 0.25]), curlL=np.array([4.0]), spreadL=np.array([12.0])), 'L', 'handL', shoulder(mod, sk, up, 'L') + [0.20, 0.92, 0.06],
                share=0.93, palm=(-0.10, 0.10, 1.0), fingers=(0.12, 1.0, -0.05))
    c.key(29, ease='smooth', **up)
    held = bow(r, (0.02, 0.03, -0.06), -18.0, 15.0, -7.0, -10.0, 12.0, shell=(-7.5, 2.5, -2.0), shell_at=(0.0, 0.03, -0.05), hangR=r['hangR'] + [-0.15, 0.10, -0.04], curlR=(10.0,),
               clavL=(0.0, 0.0, 19.0), **bears(r, (0.10, -4.5), (0.08, -4.0)))
    held = toward(mod, sk, dict(held, elbowL=np.array([1.0, 0.15, 0.10]), curlL=np.array([0.0]), spreadL=np.array([15.0])), 'L', 'handL', shoulder(mod, sk, held, 'L') + [0.22, 0.90, -0.14],
                  share=0.95, palm=(-0.08, 0.05, 1.0), fingers=(0.10, 1.0, -0.22))
    c.key(38, ease='smooth', **held)
    for f, low, ease in ((h0, 0.12, 'in'), (h1, -0.12, 'out')):
        keys = bow(r, (-0.02, -0.12, -0.10), 50.0 - 30.0 * low, -20.0, 6.0, 14.0, -30.0, shell=(9.0, -2.0, 2.0), shell_at=(0.0, -0.05, 0.05), curlL=(0.0,), spreadL=(14.0,), **bears(r, (-0.11 + 0.3 * low, 7.0), (-0.09 + 0.3 * low, 6.0), 0.04))
        keys = counters(mod, sk, keys, 'R', (-0.40, -0.58, -0.10), 16.0)
        keys = toward(mod, sk, dict(keys, elbowL=np.array([0.95, 0.35, -0.1])), 'L', 'handL', struck_at(mod, m['hit'], f) + [0.05, low, 0.0], share=0.95,
                      palm=(0.0, -0.96, 0.25), fingers=(-0.05, -0.12, 0.99))
        c.key(f, ease=ease, **keys)
        last = keys
    c.key(57, ease='smooth', **dict(last, hips=last['hips'] + [0.0, 0.015, 0.01], head=last['head'] + [-4.0, 3.0, 0.0], shell=np.array([6.0, -2.0, 1.0]), curlL=(6.0,),
                                    hangL=0.97 * last['hangL'], **bears(r, (-0.05, 4.0), (-0.04, 3.0), 0.02)))
    c.key(70, ease='smooth', **bow(r, (0.0, -0.01, 0.0), 9.0, -4.0, 1.0, 2.0, -2.0, shell=(-2.5, 0.0, -0.5), hangL=r['hangL'] + [0.12, 0.10, 0.16], curlL=(14.0,),
                                   **bears(r, (0.03, -2.0), (0.035, -2.0))))
    c.key(n, ease='smooth', **r)
    c.key(0, morph_flames=b['morph_flames']).key(20, morph_flames=(0.5,)).key(38, ease='smooth', morph_flames=(1.05,)).key(h1, morph_flames=(0.85,)).key(
        n, ease='smooth', morph_flames=b['morph_flames'])
    c.layer(lambda f, ch: ch.add('morph_breath', (0.9 * bump((f - 10) / 40.0),)))
    c.mark(hit0=h0, hit1=h1)
    return live(c, mod, sk, n, 1.4, free='R')


def ribbons(sk, mod):
    m = MOVES['nodens_ribbons']
    n, at = m['frames'], m['shot']['frame']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('nodens_ribbons', n, base=b)
    c.key(0, **r)
    # he bows his head over his closed hand, and the flames in his beard run to it
    kept = bow(r, (0.0, -0.02, -0.01), 9.0, 8.0, 0.0, -10.0, 20.0, shell=(2.0, 0.0, 0.0), hangL=r['hangL'] + [0.04, 0.05, 0.04], **bears(r, (-0.03, 1.0), (-0.03, 1.0)))
    breast = points(mod, sk, kept, ['chest'])[0]
    kept = reach(mod, sk, dict(kept, elbowR=np.array([-1.0, -0.35, 0.15]), curlR=np.array([66.0]), thumbR=np.array([40.0])), 'R', 'palmR', breast + np.array([-0.07, -0.02, 0.30]),
                 palm=(0.30, 0.45, -0.85), fingers=(0.80, 0.45, 0.10))
    c.key(22, ease='smooth', **kept)
    c.key(31, ease='smooth', **dict(kept, head=kept['head'] + [2.0, -3.0, 1.5], curlR=np.array([72.0]), hangR=kept['hangR'] + [0.0, 0.015, 0.01]))
    # then the arm goes out and the palm is turned on whom he means it for, the fingers up and apart
    out = bow(r, (0.0, -0.05, -0.04), 22.0, 26.0, 2.0, -24.0, -18.0, shell=(4.0, 3.0, 0.0), **bears(r, (-0.02, 2.0), (-0.05, 3.0), 0.03))
    out = toward(mod, sk, dict(out, elbowL=np.array([0.9, -0.1, -0.5]), curlL=np.array([14.0])), 'L', 'palmL', shoulder(mod, sk, out, 'L') + [0.42, -0.62, -0.18], share=0.84,
                 palm=(-0.10, -0.95, 0.10), fingers=(0.75, -0.30, 0.30))
    aim = np.array([-0.03, 1.75, 1.24])
    out = toward(mod, sk, dict(out, elbowR=np.array([-0.9, -0.45, 0.0]), curlR=np.array([2.0]), thumbR=np.array([0.0]), spreadR=np.array([13.0])), 'R', 'palmR', aim, share=0.93,
                 palm=(0.02, -0.05, 1.0), fingers=(0.10, 0.98, 0.18))
    c.key(46, ease='smooth', **out)
    c.key(at - 3, ease='smooth', **dict(out, hangR=0.965 * out['hangR'], chest=out['chest'] + [1.0, -3.0, 0.0], head=out['head'] + [1.0, 2.0, 0.0], spreadR=np.array([8.0])))
    c.key(at, ease='in', **out)
    # it drives him back, shell and all
    kick = bow(r, (0.0, -0.02, -0.06), 6.0, 12.0, 0.0, -11.0, -6.0, shell=(-5.0, 1.0, 1.0), shell_at=(0.0, 0.0, -0.15), hangL=out['hangL'] + [0.06, 0.05, -0.05], **bears(r, (-0.02, -4.0), (-0.04, -5.0), -0.09))
    kick = toward(mod, sk, dict(kick, elbowR=np.array([-0.9, -0.45, 0.0]), curlR=np.array([4.0]), spreadR=np.array([17.0])), 'R', 'palmR', aim + [-0.05, 0.16, -0.20], share=0.86,
                  palm=(0.0, 0.10, 1.0), fingers=(0.05, 1.0, -0.12))
    c.key(at + 5, ease='out', **kick)
    c.key(at + 16, ease='smooth', **dict(kick, shell=np.array([1.5, 1.0, 0.0]), shell_at=np.array([0.0, 0.0, -0.04]), hips=r['hips'] + [0.0, -0.03, -0.02], head=kick['head'] + [3.0, 2.0, 0.0],
                                         curlR=np.array([12.0]), hangR=kick['hangR'] + [0.0, -0.05, 0.02], **bears(r, (0.02, 1.0), (0.02, 1.0), -0.02)))
    c.key(at + 27, ease='smooth', **bow(r, (0.0, -0.01, 0.0), 4.0, 4.0, 0.0, -4.0, 5.0, shell=(-1.0, 0.0, 0.0), hangR=r['hangR'] + [0.06, 0.14, 0.22], curlR=(22.0,), wristR=(-4.0, 0.0, 0.0)))
    c.key(n, ease='smooth', **r)
    c.key(0, morph_flames=b['morph_flames']).key(26, ease='smooth', morph_flames=(0.70,)).key(at - 2, ease='smooth', morph_flames=(1.15,)).key(at + 5, morph_flames=(0.35,)).key(
        n, ease='smooth', morph_flames=b['morph_flames'])

    def shakes(f, ch):  # (what it costs to hold it back)
        k = smooth((f - 34) / 18.0) * (f < at)
        ch.add('hangR', 0.007 * k * np.array([np.sin(1.9 * f), np.sin(2.3 * f + 1.0), 0.0])).add('wristR', (2.5 * k * np.sin(2.1 * f), 0.0, 0.0))
        ch.add('gripR', 4.0 * k * np.sin(1.7 * f + np.arange(4)))
    c.layer(shakes)
    c.mark(loose=at)
    return live(c, mod, sk, n, 2.2, free='L')


def bellow(sk, mod):
    m = MOVES['nodens_bellow']
    n, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('nodens_bellow', n, base=b)
    c.key(0, **r)
    # the breath: his back bows, his arms go out from him low, his chin goes down on it, then up
    c.key(14, ease='smooth', **bow(r, (0.0, -0.03, 0.0), 12.0, 4.0, 0.0, -3.0, 14.0, shell=(2.5, 0.0, 0.0), hangL=r['hangL'] + [0.06, 0.03, 0.05], hangR=r['hangR'] + [0.03, 0.02, 0.10],
                                   **bears(r, (-0.05, 1.5), (-0.04, 1.0))))
    full_ = bow(r, (0.0, 0.03, -0.05), -20.0, -16.0, -3.0, -6.0, -14.0, shell=(-5.0, -3.0, -1.0), shell_at=(0.0, 0.02, -0.05), clavL=(0.0, 0.0, 12.0), clavR=(0.0, 0.0, -13.0),
                **bears(r, (0.06, -3.0), (0.05, -3.5)))
    full_ = toward(mod, sk, dict(full_, elbowL=np.array([0.7, 0.0, -0.8]), curlL=np.array([22.0])), 'L', 'palmL', shoulder(mod, sk, full_, 'L') + [0.42, -0.62, -0.28], share=0.86,
                   palm=(0.10, -0.50, 0.85), fingers=(0.50, -0.85, 0.05))
    full_ = toward(mod, sk, dict(full_, elbowR=np.array([-0.7, 0.0, -0.8]), curlR=np.array([26.0])), 'R', 'palmR', shoulder(mod, sk, full_, 'R') + [-0.46, -0.58, -0.24], share=0.84,
                   palm=(-0.10, -0.50, 0.85), fingers=(-0.50, -0.85, 0.05))
    c.key(33, ease='smooth', **full_)
    c.key(37, ease='smooth', **dict(full_, hips=full_['hips'] + [0.0, 0.01, -0.01], head=full_['head'] + [-2.0, -2.0, 0.0]))
    a0, a1 = -m['hit']['arc'][0], -m['hit']['arc'][1]
    for f, t, ease in ((h0, 0.0, 'in'), (h0 + 5, 0.5, 'linear'), (h1, 1.0, 'linear')):  # and out over the rim with it, his head going across from his right to his left
        turn = a0 + (a1 - a0) * t
        keys = bow(r, (0.0, -0.07, -0.05), 26.0, 0.50 * turn, 0.10 * turn, 0.52 * turn, -21.0, shell=(6.0, 0.12 * turn, 0.05 * turn), shell_at=(0.0, -0.02, 0.05), jaw=(27.0, 0.0, 0.0),
                   clavL=(0.0, -4.0, 6.0), clavR=(0.0, 4.0, -7.0), **bears(r, (-0.06 - 0.02 * t, 4.0), (-0.08 + 0.02 * t, 5.0), 0.03))
        keys = toward(mod, sk, dict(keys, elbowL=np.array([0.8, 0.25, -0.7]), curlL=np.array([8.0]), spreadL=np.array([12.0])), 'L', 'palmL', shoulder(mod, sk, keys, 'L') + [0.56, -0.48, -0.40 + 0.10 * t],
                      share=0.90, palm=(0.05, -0.75, 0.62), fingers=(0.70, -0.60, -0.25))
        keys = toward(mod, sk, dict(keys, elbowR=np.array([-0.8, 0.25, -0.7]), curlR=np.array([12.0]), spreadR=np.array([10.0])), 'R', 'palmR', shoulder(mod, sk, keys, 'R') + [-0.58, -0.42, -0.30 - 0.12 * t],
                      share=0.91, palm=(-0.05, -0.75, 0.62), fingers=(-0.70, -0.60, -0.25))
        c.key(f, ease=ease, **keys)
    c.key(h1 + 8, ease='out', **dict(keys, jaw=np.array([12.0, 0.0, 0.0]), hips=keys['hips'] + [0.0, 0.02, 0.02], hangL=keys['hangL'] + [-0.05, -0.06, 0.12], hangR=keys['hangR'] + [0.06, -0.08, 0.10],
                                     head=keys['head'] + [5.0, -5.0, 0.0], **bears(r, (0.0, 1.0), (0.01, 1.0))))
    c.key(h1 + 18, ease='smooth', **bow(r, (0.0, -0.02, 0.0), 8.0, 5.0, 0.0, 2.0, 8.0, shell=(-2.0, 0.0, 0.0), jaw=(3.0, 0.0, 0.0), hangL=r['hangL'] + [0.04, 0.0, 0.03], hangR=r['hangR'] + [0.02, 0.0, 0.05],
                                        **bears(r, (0.025, -1.0), (0.02, -1.0))))
    c.key(n, ease='smooth', **r)
    c.key(0, morph_flames=b['morph_flames'], morph_maw=(0.0,)).key(36, ease='smooth', morph_flames=(0.45,)).key(h0, ease='in', morph_flames=(1.20,)).key(h1, morph_flames=(1.0,)).key(
        n, ease='smooth', morph_flames=b['morph_flames'])
    c.key(h0 - 5, morph_maw=(0.0,)).key(h0, morph_maw=(1.0,)).key(h1 + 4, morph_maw=(1.0,)).key(h1 + 14, morph_maw=(0.0,))

    def voice(f, ch):
        """The breath in his ribs, and the voice: it lifts the beard and the lip's hair out before it and shakes them."""
        ch.add('morph_breath', (1.5 * smooth((f - 12) / 20.0) * smooth((h1 + 4 - f) / 12.0),))
        k = smooth((f - h0 + 2) / 4.0) * smooth((h1 + 10 - f) / 10.0)
        if k <= 0.0:
            return
        for name, lift, late in (('brdC', 15.0, 0.0), ('brdL', 13.0, 0.6), ('brdR', 14.0, 1.1), ('lipL', 11.0, 0.3), ('lipR', 12.0, 0.9)):
            bones = len(ch.v(name)) // 3
            side = {'L': 1.0, 'R': -1.0}.get(name[-1], 0.0)
            wave = [(-(lift + 4.0 * np.sin(1.1 * f - 1.0 * j + late)) * k, 0.0, side * (3.0 + 2.5 * np.sin(0.9 * f - 0.8 * j + late)) * k) for j in range(bones)]
            ch.add(name, np.ravel(wave))
        ch.add('head', (0.0, 0.0, 0.9 * k * np.sin(1.3 * f))).add('jaw', (1.6 * k * np.sin(1.7 * f), 0.0, 0.0))
    c.layer(voice)
    c.mark(hit0=h0, hit1=h1)
    return live(c, mod, sk, n, 3.1, free='')


def clips(sk, mod):
    return [hand(sk, mod), palm(sk, mod), ribbons(sk, mod), bellow(sk, mod)]
