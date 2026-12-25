"""
Yig's blows (docs/creature_models/yig.md; data/bossMovesDeep.ts `yig_*`; the Phase 15 review, §46): each keyed so that what strikes is
inside the game's hit sphere on every frame the simulation opens it (check.py). The fangs: a short S-bend at the skull, drawn back, then
the head snapped down into guard height, the jaw wide and the claws flung out, the coils staying loaded. The strike: the
whole neck compressed through the wait, then the moving jaw leading, the tail feeding through behind. The venom: the head reared, the
lip lifted, one viper spat from the mouth. The coils: the outer turn and the tail let out, raised, and swept from his right round to his
left over the ground, the coil braced and turned under him a little, the head held clear; then back along the path it left
(`yig_coils_2`); then the neck dropped into the gap and the fangs down the middle (`yig_coils_3`), the head left low. The summon: the
rattle lifted high and shaken, the coil opened at the ground. The slither: the broad front of the coil drawn up and thrust ahead as a
ram, the head folded back, the tail lying still behind. The rattle: the dry warning, then the jaw open on the forked tongue and two fine jets from the mouth.
Invented to fit.
"""

from __future__ import annotations

from math import atan2, cos, degrees, radians, sin

import numpy as np

from biped_blow import centre
from keykit import Clip

from yig_clips import GAME, MOVES, bend, bulge, buzz, drawn, lay, lowered, opened, reach, rest

WHIP_FROM = 7  # the coil's joint the outer turn is let out from (the front of the turn): what follows it sweeps
LIFT = [40.0, 30.0, 20.0, 15.0, 10.0, 5.0, 0.0, -10.0]  # each swept bone's rise, degrees, out to the rattle


def _whip_bones(mod):
    return [*mod.CNAMES[WHIP_FROM:], *mod.TNAMES, 'rattle']


def _whip(mod, sk, keys, bearing, share=1.0, curl=4.0):
    """The outer turn and the tail laid out from the front of the coil toward `bearing` (degrees to his right, his own), raised, each
    bone trailing `curl` more; `share` of the way from where they lie at rest."""
    bones = _whip_bones(mod)
    pts, at = [], np.asarray(mod.COIL[WHIP_FROM], float)
    rest_pts = [*mod.COIL[WHIP_FROM + 1:], *mod.TAILS[1:], mod.RATTLE[1]]
    for i, name in enumerate(bones):
        length = float(np.linalg.norm(sk.tail[name] - sk.head[sk.index(name)]))
        b, e = radians(bearing + curl * i), radians(LIFT[i])
        straight = at + length * np.array([-sin(b) * cos(e), sin(e), cos(b) * cos(e)])
        pts.append(np.asarray(rest_pts[i], float) + (straight - np.asarray(rest_pts[i], float)) * share)
        at = pts[-1]
    return lay(mod, sk, keys, bones, pts)


def _yaw(keys, deg):
    return dict(keys, root_rot=np.array([0.0, deg, 0.0]))


def _strike(c, mod, sk, r, name, anchor, aim, jaw, claw, extra=None, clear=1.0):
    """Every frame of the blow's window, the bend that puts `anchor` at the hit sphere's centre: the last frame's keys."""
    hit = MOVES[name]['hit']
    h0, h1 = hit['window']
    x = None
    for f in range(h0, h1 + 1):
        keys, x = reach(mod, sk, r, anchor, centre(hit, f) - np.asarray(mod.SHIFT), aim, jaw, claw, x0=x, clear=clear, extra=extra)  # (in his own frame: yig.SHIFT)
        c.key(f, ease='in' if f == h0 else 'linear', **keys)
    return keys


def yig_fangs(sk, mod):
    m = MOVES['yig_fangs']
    f, (h0, h1) = m['frames'], m['hit']['window']
    r = rest(mod)
    c = Clip('yig_fangs', f, base=mod.base(sk))
    c.key(0, **r)
    c.key(h0 - 11, ease='smooth', **bend(r, -8.0, 30.0, -24.0, aim=-10.0, jaw=16.0))  # the short S-bend, drawn back
    c.key(h0 - 3, ease='smooth', **bend(r, -10.0, 36.0, -30.0, aim=-14.0, jaw=34.0, claw=50.0))
    last = _strike(c, mod, sk, r, 'yig_fangs', 'fang', 50.0, 58.0, 95.0)
    c.key(h1 + 10, ease='out', **dict(last, jaw=np.array([12.0, 0.0, 0.0]), **lowered()))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def yig_strike(sk, mod):
    m = MOVES['yig_strike']
    f, (h0, h1) = m['frames'], m['hit']['window']
    r = rest(mod)
    c = Clip('yig_strike', f, base=mod.base(sk))
    packed = dict(bend(r, -14.0, 60.0, 26.0, aim=-6.0, jaw=8.0), hips=np.array([0.0, -0.12, -0.08]))  # the neck compressed
    c.key(0, **r)
    c.key(22, ease='smooth', **packed)
    c.key(h0 - 4, ease='smooth', **dict(packed, hips=np.array([0.0, -0.16, -0.12]), jaw=np.array([22.0, 0.0, 0.0])))
    last = _strike(c, mod, sk, r, 'yig_strike', 'chin', 30.0, 52.0, 95.0)
    c.key(h1 + 14, ease='out', **dict(last, jaw=np.array([10.0, 0.0, 0.0]), **lowered()))
    c.key(f, ease='smooth', **r)

    def feed(fr, ch):  # the tail fed through behind the lunge
        s = float(np.clip((fr - 30) / 10, 0, 1) * np.clip((64 - fr) / 14, 0, 1))
        for i, n in enumerate(mod.TNAMES):
            ch.add(n, (0.0, s * 14.0 * sin(fr * 0.35 - i), 0.0))
    c.layer(feed)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def yig_venom(sk, mod):
    m = MOVES['yig_venom']
    f, at = m['frames'], m['volley']['frame']
    r = rest(mod)
    c = Clip('yig_venom', f, base=mod.base(sk))
    leaves = np.array([0.0, GAME['aim'], GAME['radius'] + 0.3]) - np.asarray(mod.SHIFT)  # (where the game looses the bolt, in his own frame: check.py, yig.SHIFT)
    c.key(0, **r)
    c.key(at - 14, ease='smooth', **bend(r, -6.0, 10.0, -16.0, aim=-18.0, jaw=8.0))  # reared, the lip lifting
    c.key(at - 5, ease='smooth', **bend(r, -8.0, 14.0, -20.0, aim=-20.0, jaw=16.0))
    spat, _ = reach(mod, sk, r, 'mouth', leaves, aim=18.0, jaw=34.0)
    c.key(at, ease='in', **spat)
    c.key(at + 12, ease='out', **dict(spat, jaw=np.array([18.0, 0.0, 0.0])))
    c.key(f, ease='smooth', **r)
    c.mark(loose=at, cry=at - 6)
    return c


def _sweep(c, mod, sk, r, name, yaw_of, after=0):
    """The sweep of a coils blow: on each frame of its window the outer turn laid toward the hit sphere's bearing, as the coil turns
    `yaw_of(f)` under him; and `after` frames past it."""
    hit = MOVES[name]['hit']
    h0, h1 = hit['window']
    keys = None
    at = np.asarray(mod.COIL[WHIP_FROM], float)
    for f in range(h0, h1 + 1 + after):
        to = centre(hit, min(f, h1)) - np.asarray(mod.SHIFT) - at  # (the hit sphere in his own frame, yig.SHIFT, from where the tail leaves the coil)
        bearing = degrees(atan2(-to[0], to[2]))
        keys = _yaw(_whip(mod, sk, dict(r, **opened_trunk(r)), bearing + yaw_of(f)), yaw_of(f))
        c.key(f, ease='linear', **keys)
    return keys


def opened_trunk(r):
    """The trunk drawn back and up, the head held clear of what sweeps, the claws lifted out of its path."""
    return dict(bend(r, -6.0, 4.0, -8.0, aim=-6.0, jaw=10.0), **drawn())


def yig_coils(sk, mod):
    m = MOVES['yig_coils']
    f, (h0, h1) = m['frames'], m['hit']['window']
    r = rest(mod)
    c = Clip('yig_coils', f, base=mod.base(sk))
    c.key(0, **r)
    for fr in range(14, h0, 3):  # the outer turn let out behind him on his right, and raised
        s = (fr - 14) / (h0 - 14)
        c.key(fr, ease='linear', **_whip(mod, sk, dict(bend(r, -6.0 * s, 4.0 * s, -8.0 * s, aim=-6.0 * s, jaw=10.0 * s), **drawn(s)),
                                         117.0 + 3.0 * s, s, 35.0 - 31.0 * s))
    yaw = lambda fr: 45.0 * float(np.clip((fr - h0) / (h1 - h0), 0, 1)) + 45.0 * float(np.clip((fr - h1) / (f - h1), 0, 1))  # noqa: E731
    _sweep(c, mod, sk, r, 'yig_coils', yaw)
    for fr in range(h1 + 2, f + 1, 2):  # carried on round behind him on his left: loaded for the way back
        s = (fr - h1) / (f - h1)
        c.key(fr, ease='linear', **_yaw(_whip(mod, sk, dict(r, **opened_trunk(r)), -15.0 - 15.0 * s), yaw(fr)))
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def _coils_2_yaw(fr, h0, h1):
    return 90.0 - 70.0 * float(np.clip((fr - h0) / (h1 - h0), 0, 1))


def yig_coils_2(sk, mod):
    m = MOVES['yig_coils_2']
    f, (h0, h1) = m['frames'], m['hit']['window']
    r = rest(mod)
    c = Clip('yig_coils_2', f, base=mod.base(sk))
    start = _yaw(_whip(mod, sk, dict(r, **opened_trunk(r)), -30.0), 90.0)  # (where yig_coils left it)
    c.key(0, **start)
    c.key(h0 - 6, ease='smooth', **_yaw(_whip(mod, sk, dict(r, **opened_trunk(r)), -32.0), 90.0))
    _sweep(c, mod, sk, r, 'yig_coils_2', lambda fr: _coils_2_yaw(fr, h0, h1))
    for fr in range(h1 + 2, f + 1, 2):
        s = (fr - h1) / (f - h1)
        c.key(fr, ease='linear', **_yaw(_whip(mod, sk, dict(r, **opened_trunk(r)), 80.0 + 10.0 * s), 20.0 - 20.0 * s))
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c


def yig_coils_3(sk, mod):
    m = MOVES['yig_coils_3']
    f, (h0, h1) = m['frames'], m['hit']['window']
    r = rest(mod)
    c = Clip('yig_coils_3', f, base=mod.base(sk))
    loaded = _whip(mod, sk, dict(r, **opened_trunk(r)), 90.0)  # (where yig_coils_2 left it)
    whip = {n: loaded[n] for n in _whip_bones(mod)}
    c.key(0, **loaded)
    c.key(h0 - 8, ease='smooth', **dict(bend(r, -8.0, 30.0, -20.0, aim=-12.0, jaw=26.0), **whip, **drawn()))
    last = _strike(c, mod, sk, r, 'yig_coils_3', 'fang', 55.0, 60.0, 0.0, extra=dict(whip, **drawn()))
    c.key(h1 + 22, ease='out', **dict(last, jaw=np.array([10.0, 0.0, 0.0]), **lowered(),
                                      **{n: whip[n] * 0.3 for n in whip}))  # the head left low
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c


def summon(sk, mod):
    m = MOVES['summon']
    f, at = m['frames'], m['effect']['window'][0]
    r = rest(mod)
    c = Clip('summon', f, base=mod.base(sk))
    tail = [*mod.TNAMES, 'rattle']
    raised = lay(mod, sk, r, tail, [(-0.8, 0.75, -1.45), (-0.82, 1.1, -1.55), (-0.84, 1.4, -1.58),
                                                         (-0.85, 1.85, -1.55)])
    raised = {n: raised[n] for n in tail}
    called = dict(opened(mod, sk, bend(r, -4.0, 2.0, -10.0, aim=-8.0, jaw=6.0)), **raised)
    c.key(0, **r)
    c.key(at - 12, ease='smooth', **called)
    c.key(at + 16, ease='smooth', **dict(called, jaw=np.array([12.0, 0.0, 0.0])))
    c.key(f, ease='smooth', **r)

    def rattle(fr, ch):
        buzz(ch, fr, float(np.clip((fr - at + 14) / 8, 0, 1) * np.clip((at + 34 - fr) / 10, 0, 1)))
    c.layer(rattle)
    c.mark(cast=at, cry=at - 4)
    return c


def yig_slither(sk, mod):
    m = MOVES['yig_slither']
    f, (h0, h1) = m['frames'], m['hit']['window']
    r = rest(mod)
    c = Clip('yig_slither', f, base=mod.base(sk))
    front = mod.CNAMES[4:9]
    lift = [(0.0, 0.08, 0.1), (0.0, 0.22, 0.3), (0.0, 0.3, 0.45), (0.0, 0.2, 0.3), (0.0, 0.0, 0.0)]
    folded = bend(r, -6.0, 26.0, 14.0, aim=24.0, jaw=4.0)  # the head folded back: the front of the body the ram
    ram = bulge(mod, sk, dict(r, **folded), front[0], [np.add(mod.COIL[5 + i], d) for i, d in enumerate(lift)])
    gather = bulge(mod, sk, dict(r, **bend(r, -8.0, 32.0, 18.0, aim=26.0)), front[0],
                   [np.add(mod.COIL[5 + i], np.multiply(d, 0.4)) for i, d in enumerate(lift)])
    c.key(0, **r)
    c.key(h0 - 14, ease='smooth', **gather)
    c.key(h0, ease='in', **ram)
    c.key(h1, ease='linear', **ram)
    c.key(h1 + 16, ease='out', **dict(r, **folded))
    c.key(f, ease='smooth', **r)

    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def yig_rattle(sk, mod):
    m = MOVES['yig_rattle']
    f, at = m['frames'], m['cloud']['frame']
    r = rest(mod)
    c = Clip('yig_rattle', f, base=mod.base(sk))
    tail = [*mod.TNAMES, 'rattle']
    raised = lay(mod, sk, r, tail, [(-0.78, 0.65, -1.38), (-0.84, 0.98, -1.5), (-0.86, 1.25, -1.52), (-0.86, 1.62, -1.5)])
    raised = {n: raised[n] for n in tail}
    jets = dict(bend(r, 6.0, 14.0, 4.0, aim=8.0, jaw=30.0), **raised, scale_tongue2=np.array([1.0, 1.0, 2.4]),
                tongue1=np.array([-8.0, 0.0, 0.0]))  # the jaw open on the forked tongue
    c.key(0, **r)
    c.key(12, ease='smooth', **dict(r, **raised))
    c.key(at - 8, ease='smooth', **dict(r, **raised, head=np.array([-4.0, 0.0, 0.0])))
    c.key(at - 2, ease='smooth', **jets)
    c.key(at + 14, ease='linear', **jets)
    c.key(at + 26, ease='smooth', **dict(r, **raised, jaw=np.array([6.0, 0.0, 0.0])))
    c.key(f, ease='smooth', **r)

    def rattle(fr, ch):
        buzz(ch, fr, float(np.clip((fr - 8) / 6, 0, 1) * np.clip((at + 30 - fr) / 10, 0, 1)))
    c.layer(rattle)
    c.mark(cast=at, cry=at - 30)
    return c


def made():
    return (yig_fangs, yig_strike, yig_venom, yig_coils, yig_coils_2, yig_coils_3, summon, yig_slither, yig_rattle)
