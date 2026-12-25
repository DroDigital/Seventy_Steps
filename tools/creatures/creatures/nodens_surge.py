"""
What Nodens does by his dolphins and his shell (docs/creature_models/nodens.md, §10; Phase 21a), on the game's own frames. The right one breaks out from
under the rim beak first and rakes across, then the left as the first goes back, and then both go down from under it at once and the shell falls;
he throws an arm out after each and takes the fall in his knees. And the thunder: "a vast crenulate shell" lifted high on both their backs and
set down, the flames standing up in his hair. A dolphin that strikes leaves the shell to its fellow (`outR`, `outL`), and the shell sags on that side.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip
from nodens_blows import bears, live
from nodens_clips import MOVES, bow
from nodens_poses import bent, burning, own, rocked, shoulder, swimming, toward
from swim_poses import alive, rest, smooth
from swim_rig import SIGN
from swim_strike import Struck, struck_at
from swim_trail import Trail

BEAK = {'R': np.array([-0.86, 0.33, 1.28]), 'L': np.array([0.86, 0.33, 1.28])}  # where each one's beak is as it bears the shell, about


def strikes(r, s, out, yaw, pitch, roll=0.0, head=(0.0, 0.0), tail=(0.0, 0.0)):
    """The `s` dolphin gone from under the shell: `out` how far, turned `yaw` across him (+ toward his middle) and `pitch` (nose up +)."""
    m = SIGN[s]
    turn = own(s, 0.0, 0.0, 0.0) + np.array([-pitch, -m * yaw, 0.0]) + own(s, 0.0, 0.0, roll)
    return {'out' + s: np.asarray(out, float), 'dol' + s: r['dol' + s] + turn, 'dhead' + s: r['dhead' + s] + own(s, -head[0], 0.0, 0.0) + np.array([0.0, -m * head[1], 0.0]),
            'dtail' + s: r['dtail' + s] + bent(s, *[(tail[0] * k, m * tail[1] * k) for k in (0.5, 0.8, 1.0, 1.1, 1.5)])}


def _flings(mod, sk, keys, s, up=0.0, share=0.90):
    """His `s` arm thrown out after the one that goes: the palm down over it, the fingers the way it went."""
    m = SIGN[s]
    keys = dict(keys, **{'elbow' + s: np.array([0.9 * m, 0.1, -0.35]), 'curl' + s: np.array([5.0]), 'spread' + s: np.array([12.0])})
    return toward(mod, sk, keys, s, 'palm' + s, shoulder(mod, sk, keys, s) + [0.42 * m, -0.38 + up, 0.72], share=share, palm=(0.0, -0.93, 0.36), fingers=(0.35 * m, -0.18, 0.92))


def _home(mod, sk, clip, m, s):
    """The beak held to the sphere's own path as it rakes."""
    return Struck(mod, sk, clip, m['hit'], 'dolphin' + s, lead=6, follow=8, slack=0.85, channel='out' + s)


def surge(sk, mod):
    """The three, each leaving from where the one before it lets him go."""
    b = mod.base(sk)
    r = rest(b)
    m1, m2, m3 = (MOVES[k] for k in ('nodens_dolphins', 'nodens_dolphins_2', 'nodens_dolphins_3'))

    # the right one sinks back under the shell, coils, and is out past the rim
    n, (h0, h1) = m1['frames'], m1['hit']['window']
    a = Clip('nodens_dolphins', n, base=b)
    a.key(0, **r)
    coil = bow(r, (0.02, -0.02, -0.02), 3.0, -14.0, -4.0, 6.0, 7.0, shell=(1.0, -2.0, 4.0), hangL=r['hangL'] + [0.03, 0.04, 0.08], **strikes(r, 'R', (-0.05, -0.05, -0.26), -4.0, -7.0, tail=(10.0, 0.0), head=(-4.0, 0.0)))
    coil = toward(mod, sk, dict(coil, elbowR=np.array([-0.9, -0.3, -0.3]), curlR=np.array([32.0])), 'R', 'palmR', shoulder(mod, sk, coil, 'R') + [-0.28, -0.44, 0.22], share=0.8,
                  palm=(0.30, -0.60, 0.70), fingers=(-0.25, -0.35, 0.90))
    a.key(18, ease='smooth', **coil)
    for f, ease in ((h0, 'in'), (0.5 * (h0 + h1), 'linear'), (h1, 'linear')):
        t = (f - h0) / (h1 - h0)
        at = struck_at(mod, m1['hit'], f)
        keys = bow(r, (0.0, -0.05, -0.04), 17.0, -6.0 + 22.0 * t, -5.0 + 5.0 * t, 2.0 - 8.0 * t, -6.0, shell=(3.0, 1.0 + 3.0 * t, 8.5 - 2.0 * t), shell_at=(0.03, 0.05, 0.02),
                   hangL=r['hangL'] + [0.10, 0.10, 0.02], curlL=(12.0,), **strikes(r, 'R', at - BEAK['R'] - [0.0, 0.52, 0.02], -6.0 + 26.0 * t, 17.0 - 7.0 * t, 14.0 * t, head=(8.0 - 6.0 * t, 14.0 * t), tail=(-9.0 + 14.0 * t, -10.0 * t)))
        a.key(f, ease=ease, **_flings(mod, sk, keys, 'R'))
    # it falls back round under the rim as the other gathers itself
    off1 = bow(r, (-0.02, -0.03, -0.02), 10.0, 14.0, 4.0, -8.0, -1.0, shell=(1.0, 3.0, 1.0), hangL=r['hangL'] + [0.05, 0.05, 0.12], hangR=r['hangR'] + [0.06, 0.12, 0.24], curlR=(18.0,), curlL=(18.0,),
               **{**strikes(r, 'R', (0.02, -0.07, 0.24), 12.0, 0.0, 4.0, tail=(8.0, -4.0)), **strikes(r, 'L', (0.03, -0.03, -0.14), -3.0, -5.0, tail=(7.0, 0.0), head=(-3.0, 0.0))})
    a.key(n, ease='smooth', **off1)
    a.key(0, morph_flames=b['morph_flames']).key(h0, ease='smooth', morph_flames=(0.6,)).key(n, morph_flames=(0.45,))
    _under(a, n, 0.4, end=4)
    first = Trail(mod, sk, a, carry=(m1['motion']['window'], m1['motion']['distance']), ends='on')
    a.layer(_home(mod, sk, a, m1, 'R')).layer(first)
    a.mark(hit0=h0, hit1=h1)

    n, (h0, h1) = m2['frames'], m2['hit']['window']
    d = Clip('nodens_dolphins_2', n, base=b)
    d.key(0, **off1)
    coil = bow(r, (-0.02, -0.02, -0.02), 4.0, 16.0, 4.0, -8.0, 6.0, shell=(1.0, 2.0, -4.0), hangR=r['hangR'] + [0.0, 0.05, 0.10],
               **{**strikes(r, 'L', (0.05, -0.05, -0.27), -4.0, -8.0, tail=(11.0, 0.0), head=(-4.0, 0.0)), **strikes(r, 'R', (-0.02, 0.0, -0.03), 2.0, -2.0, tail=(-4.0, 0.0))})
    coil = toward(mod, sk, dict(coil, elbowL=np.array([0.9, -0.3, -0.3]), curlL=np.array([30.0])), 'L', 'palmL', shoulder(mod, sk, coil, 'L') + [0.30, -0.40, 0.18], share=0.8,
                  palm=(-0.30, -0.60, 0.70), fingers=(0.25, -0.35, 0.90))
    d.key(11, ease='smooth', **coil)
    for f, ease in ((h0, 'in'), (0.5 * (h0 + h1), 'linear'), (h1, 'linear')):
        t = (f - h0) / (h1 - h0)
        at = struck_at(mod, m2['hit'], f)
        keys = bow(r, (0.0, -0.06, -0.04), 21.0, 7.0 - 24.0 * t, 5.0 - 5.0 * t, -2.0 + 9.0 * t, -9.0, shell=(3.5, -1.0 - 3.0 * t, -9.0 + 2.0 * t), shell_at=(-0.03, 0.10, 0.02),
                   hangR=r['hangR'] + [-0.08, 0.12, -0.06], curlR=(12.0,), **strikes(r, 'L', at - BEAK['L'] - [0.0, 0.52, 0.02], -6.0 + 27.0 * t, 19.0 - 9.0 * t, 16.0 * t, head=(9.0 - 7.0 * t, 15.0 * t), tail=(-10.0 + 20.0 * t, -9.0 * t)))
        d.key(f, ease=ease, **_flings(mod, sk, keys, 'L', up=0.06))
    off2 = bow(r, (0.0, -0.05, -0.02), 10.0, -8.0, -2.0, 6.0, 2.0, shell=(1.5, -2.0, 1.5), shell_at=(0.0, 0.05, 0.0), hangL=r['hangL'] + [0.10, 0.14, 0.14], hangR=r['hangR'] + [-0.02, 0.10, 0.12], curlL=(16.0,), curlR=(16.0,),
               **{**strikes(r, 'L', (-0.02, -0.07, 0.22), 10.0, -1.0, 4.0, tail=(8.0, -3.0)), **strikes(r, 'R', (0.0, -0.04, 0.0), 0.0, -3.0, tail=(6.0, 0.0))})
    d.key(n, ease='smooth', **off2)
    d.key(0, morph_flames=(0.45,)).key(h0, ease='smooth', morph_flames=(0.75,)).key(n, morph_flames=(0.6,))
    _under(d, n, 1.3, begin=4, end=4)
    second = Trail(mod, sk, d, carry=(m2['motion']['window'], m2['motion']['distance']), before=first, ends='on')
    d.layer(_home(mod, sk, d, m2, 'L')).layer(second)
    d.mark(hit0=h0, hit1=h1)

    # both together: they heave it up before them, and are gone from under it
    n, (h0, h1) = m3['frames'], m3['hit']['window']
    e = Clip('nodens_dolphins_3', n, base=b)
    e.key(0, **off2)
    e.key(12, ease='smooth', **bow(r, (0.0, -0.09, 0.0), 13.0, 0.0, 0.0, 0.0, 6.0, shell=(1.0, 0.0, 0.0), hangL=r['hangL'] + [0.02, 0.0, 0.10], hangR=r['hangR'] + [0.04, 0.0, 0.10], curlR=(24.0,),
                                   **bears(r, (-0.11, 4.0), (-0.10, 3.0), -0.06), outL=(0.0, 0.0, 0.0), outR=(0.0, 0.0, 0.0)))
    high = bow(r, (0.0, 0.0, -0.03), -10.0, 3.0, 0.0, -2.0, 8.0, shell=(-11.0, 0.0, 1.0), shell_at=(0.0, 0.06, -0.02), clavL=(0.0, 0.0, 9.0), clavR=(0.0, 0.0, -8.0), **bears(r, (0.36, -13.0), (0.33, -12.0), 0.10))
    high = _spread(mod, sk, high, 0.26, (4.0, 9.0))
    e.key(31, ease='smooth', **high)
    down = bow(r, (0.0, -0.20, -0.10), 25.0, -4.0, 0.0, 2.0, -20.0, shell=(17.0, 0.0, -1.0), shell_at=(0.0, -0.01, 0.14), jaw=(5.0, 0.0, 0.0), **_gone(r, 0.0))
    e.key(h0, ease='in', **_spread(mod, sk, down, 0.18, (10.0, 6.0)))
    e.key(h1, ease='out', **_spread(mod, sk, dict(down, hips=r['hips'] + [0.0, -0.27, -0.10], shell=np.array([19.0, 0.0, 1.0]), shell_at=np.array([0.0, -0.03, 0.18]), neck=down['neck'] + [5.0, 0.0, 0.0], head=down['head'] + [6.0, 0.0, 0.0]), -0.12, (12.0, 10.0)))
    e.key(h1 + 7, ease='smooth', **_spread(mod, sk, dict(down, hips=r['hips'] + [0.0, -0.12, -0.07], shell=np.array([9.0, 0.0, 2.0]), shell_at=np.array([0.0, 0.05, 0.12]), jaw=np.zeros(3), **_gone(r, 1.0)), 0.0, (14.0, 14.0)))
    e.key(h1 + 20, ease='smooth', **bow(r, (0.0, -0.03, -0.01), 9.0, 2.0, 0.0, -2.0, -2.0, shell=(-4.0, 0.0, -1.5), hangL=r['hangL'] + [0.08, 0.05, 0.06], hangR=r['hangR'] + [-0.05, 0.05, 0.02],
                                        **bears(r, (0.05, -2.5), (0.03, -2.0))))
    e.key(n, ease='smooth', **r)
    e.key(0, morph_flames=(0.6,)).key(30, ease='smooth', morph_flames=(0.95,)).key(h1, morph_flames=(0.8,)).key(n, ease='smooth', morph_flames=b['morph_flames'])
    _under(e, n, 2.4, begin=6)
    e.layer(Trail(mod, sk, e, carry=(m3['motion']['window'], m3['motion']['distance']), before=second))
    e.mark(hit0=h0, hit1=h1)
    return [a, d, e]


def _under(c, n, seed, begin=8, end=14):
    """What goes on beneath a link of the three."""
    c.layer(swimming(n, rate=(2, 2), size=0.7, heave=0.016, begin=begin, end=end, seed=seed))
    c.layer(rocked(n, size=0.4, begin=begin, end=end, count=(1, 1), seed=seed))
    c.layer(burning(n, seed=seed))
    c.layer(alive(n, depth=0.4, begin=begin, end=end, seed=seed, free=''))


def _gone(r, back):
    """Both dolphins down and out from under the shell, which no longer lies on them (`back` 0..1: come up under it again, half-way)."""
    out = {}
    for s, m in SIGN.items():
        k = 1.0 - 0.55 * back
        lag = 0.02 if s == 'L' else 0.0
        out['dol' + s + '_at'] = np.array([0.0, -0.30 * k + 0.02 * back, 0.05 * k])
        out['out' + s] = np.array([0.16 * m * k, (0.13 + lag) * k, (0.10 - lag) * k])
        out['dol' + s] = r['dol' + s] + own(s, (9.0 - 13.0 * back), -7.0 * m * k, 9.0 * m * k)
        out['dhead' + s] = r['dhead' + s] + own(s, -7.0 * k, 0.0, 0.0)
        out['dtail' + s] = r['dtail' + s] + bent(s, *[(-8.0 + 16.0 * back) * q for q in (0.5, 0.8, 1.0, 1.2, 1.6)])
        out['dfa' + s] = own(s, 0.0, 0.0, 26.0 * m * k)  # (its fin folded up out of the ground's way)
    return out


def _spread(mod, sk, keys, up, curl):
    """Both arms out from him, the palms down on the air, the right one a little lower and further back."""
    for s, m, drop, late in (('L', 1.0, 0.0, 0.0), ('R', -1.0, -0.10, -0.12)):
        k = dict(keys, **{'elbow' + s: np.array([0.8 * m, -0.2 if up > 0 else 0.3, -0.6]), 'curl' + s: np.array([curl[0 if s == 'L' else 1]]), 'spread' + s: np.array([13.0])})
        keys = toward(mod, sk, k, s, 'palm' + s, shoulder(mod, sk, k, s) + [0.74 * m, -0.24 + up + drop, 0.20 + late], share=0.90, palm=(0.0, -0.97, 0.22), fingers=(0.86 * m, -0.05, 0.45))
    return keys


def thunder(sk, mod):
    m = MOVES['nodens_thunder']
    n, at = m['frames'], m['wave']['frame']
    b = mod.base(sk)
    r = rest(b)
    c = Clip('nodens_thunder', n, base=b)
    c.key(0, **r)
    c.key(12, ease='smooth', **bow(r, (0.0, -0.08, 0.0), 14.0, 5.0, 0.0, -2.0, 9.0, shell=(1.5, 0.0, 1.0), hangL=r['hangL'] + [0.02, -0.02, 0.08], hangR=r['hangR'] + [0.06, -0.02, 0.10], curlR=(24.0,),
                                   **bears(r, (-0.10, 3.0), (-0.08, 2.0), -0.04)))
    rising = bow(r, (0.0, 0.0, -0.02), -5.0, 3.0, 0.0, 0.0, -10.0, shell=(-4.0, 0.0, 2.5), clavL=(0.0, 0.0, 10.0), clavR=(0.0, 0.0, -8.0), **bears(r, (0.26, -8.0), (0.33, -10.0)))
    c.key(26, ease='smooth', **_spread(mod, sk, rising, 0.30, (10.0, 16.0)))
    top = bow(r, (0.0, 0.02, -0.05), -13.0, 0.0, 0.0, 0.0, -14.0, shell=(-3.0, 0.0, -1.0), shell_at=(0.0, 0.05, 0.0), clavL=(0.0, 0.0, 18.0), clavR=(0.0, 0.0, -17.0), **bears(r, (0.50, -5.0), (0.47, -4.0)))
    top = _raised(mod, sk, top)
    c.key(38, ease='smooth', **top)
    c.key(42, ease='smooth', **dict(top, hips=r['hips'] + [0.0, 0.05, -0.05], head=top['head'] + [12.0, 0.0, 0.0], **bears(r, (0.52, -2.0), (0.50, -1.0))))
    down = bow(r, (0.0, -0.24, -0.09), 26.0, 0.0, 0.0, 0.0, -16.0, shell=(3.0, 0.0, 0.0), shell_at=(0.0, -0.03, 0.02), **_gone(r, 0.0))
    down['dolL_at'], down['dolR_at'] = np.array([0.0, -0.30, 0.0]), np.array([0.0, -0.30, 0.0])
    c.key(at, ease='in', **_spread(mod, sk, down, -0.22, (6.0, 10.0)))
    deep = dict(down, hips=r['hips'] + [0.0, -0.30, -0.10], neck=down['neck'] + [6.0, 0.0, 0.0], head=down['head'] + [8.0, 2.0, 0.0], shell=np.array([1.0, 0.0, 1.0]))
    c.key(at + 4, ease='out', **_spread(mod, sk, deep, -0.32, (12.0, 14.0)))
    c.key(at + 13, ease='smooth', **_spread(mod, sk, bow(r, (0.0, -0.10, -0.05), 13.0, 0.0, 0.0, 0.0, -6.0, shell=(-1.5, 0.0, -2.0), **{**_gone(r, 1.0), **{'dol' + s + '_at': np.array([0.0, 0.04, 0.0]) for s in 'LR'}}), -0.24, (14.0, 18.0)))
    c.key(at + 26, ease='smooth', **bow(r, (0.0, -0.02, -0.01), 6.0, -3.0, 0.0, 2.0, 2.0, shell=(1.0, 0.0, 1.0), hangL=r['hangL'] + [0.05, 0.02, 0.05], hangR=r['hangR'] + [-0.03, 0.03, 0.03],
                                        **bears(r, (-0.02, 1.0), (-0.015, 0.5))))
    c.key(n, ease='smooth', **r)
    c.key(0, morph_flames=b['morph_flames']).key(38, ease='smooth', morph_flames=(1.30,)).key(at, morph_flames=(1.10,)).key(at + 8, morph_flames=(0.45,)).key(n, ease='smooth', morph_flames=b['morph_flames'])
    c.layer(lambda f, ch: ch.add('morph_breath', (1.0 * smooth((f - 14) / 20.0) * smooth((at - f) / 6.0),)))
    c.mark(loose=at)
    return live(c, mod, sk, n, 1.9, free='')


def _raised(mod, sk, keys):
    """Both hands lifted open over his head, the palms ahead, the left the higher."""
    for s, m, way in (('L', 1.0, (0.44, 0.80, 0.06)), ('R', -1.0, (-0.56, 0.70, 0.14))):
        k = dict(keys, **{'elbow' + s: np.array([1.0 * m, -0.1, 0.1]), 'curl' + s: np.array([8.0 if s == 'L' else 14.0]), 'spread' + s: np.array([13.0])})
        keys = toward(mod, sk, k, s, 'palm' + s, shoulder(mod, sk, k, s) + way, share=0.92, palm=(-0.10 * m, 0.0, 1.0), fingers=(0.35 * m, 0.93, 0.0))
    return keys


def clips(sk, mod):
    return [*surge(sk, mod), thunder(sk, mod)]
