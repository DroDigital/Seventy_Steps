"""
The gnorri's single blows (docs/creature_models/gnorri.md, Phase 16b; data/foeMovesLesser.ts), each on its move's frames, what strikes held
inside the game's hit sphere on every frame the simulation opens it (check.py). "Finny", and builders: the cut of a forearm's fan, a block
set down with both hands, and the surge of a thing that has a sea's weight behind it. The fan is a blade that stands on the outer edge of
the forearm, so the arm that cuts is held bent before the breast, elbow high, as a scythe is held, and the whole trunk swings it. All of the
staging is invented to fit (the sheet lists it).
"""

from __future__ import annotations

from math import sin

import numpy as np

from gnorri_clips import MOVES
from gnorri_dress import Dress
from gnorri_poses import alive, body, both, bump, point, rest, smooth, tremble
from gnorri_rig import SIGN
from gnorri_steps import carried, off_ground, plan
from keykit import Clip

SCYTHE = dict(elbowR=(-1.0, 0.28, 0.10), curlR=(34.0,), thumbR=(20.0,), wristR=(16.0, 0.0, 0.0), finR=(1.14,), rayR=(-4.0, 0.0, 5.0))


def _bearing(p):
    """A place's bearing, degrees to its right of straight ahead."""
    return float(np.degrees(np.arctan2(-p[0], p[2])))


def _aimed(mod, sk, make, anchor, bearing, start):
    """The turn of the trunk, degrees to its left, at which `make(turn)` has `anchor` at `bearing`."""
    yaw = start
    for _ in range(6):
        off = _bearing(point(mod, sk, make(yaw), anchor)) - bearing
        off = (off + 180.0) % 360.0 - 180.0
        if abs(off) < 0.5:
            break
        yaw += off
    return yaw


def fin(sk, mod):
    """It coils to its right over the right foot, the forearm drawn up bent before the breast and its fan snapped wide (the tell); held; then
    the feet, the hips, the trunk and last the arm come round, the fan's edge leading at the height of a man's chest from beside it on
    its right across to its left; the turn runs on past, the other arm flung back against it, and it comes round square again heavily."""
    m = MOVES['gnorri_fin']
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('gnorri_fin', n, base=b)
    r = rest(b)

    def trunk(yaw, k, pitch=13.0, **more):
        """The body turned `yaw` (left), its weight `k` of the way from the right foot to the left."""
        look = -0.62 * yaw if yaw < 0.0 else -0.22 * yaw  # (it looks where it will cut, and then its head goes with the turn, bowed under the arm)
        return body(r, (-0.062 + 0.115 * k, -0.062 - 0.02 * bump(k), -0.03 + 0.10 * k), pitch, yaw, 4.0 - 9.0 * k, look,
                    -6.0 + 26.0 * smooth(k / 0.45), (0.44, 0.25, 0.31),
                    **{**SCYTHE, **more})

    c.key(0, **r)
    c.key(7, ease='smooth', **body(r, (-0.03, -0.045, -0.01), 9.0, -24.0, 2.0, 20.0, 0.0, hangR=(0.02, -0.46, 0.44), elbowR=(-0.9, 0.0, -0.3),
                                   finR=(0.35,), curlR=(26.0,),
                                   hangL=(0.12, -0.66, 0.30), finL=(0.3,), sail=(0.25, 0.3, 0.35, 0.35), jaw=(4.0, 0.0, 0.0)))
    wound = trunk(-86.0, 0.0, hangR=(0.03, 0.05, 0.47), elbowR=(-1.0, 0.34, -0.12), hangL=(0.02, -0.60, 0.40), curlL=(22.0,), finL=(0.2,),
                  sail=(0.0, 0.05, 0.1, 0.15), jaw=(9.0, 0.0, 0.0), clavR=(0.0, 10.0, -8.0))
    c.key(13, ease='smooth', **trunk(-70.0, 0.02, hangR=(0.02, -0.03, 0.48), hangL=(0.05, -0.62, 0.37), finL=(0.25,), sail=(0.05, 0.1, 0.15, 0.2),
                                     jaw=(7.0, 0.0, 0.0), clavR=(0.0, 7.0, -6.0)))
    c.key(18, ease='smooth', **wound)
    yaw = -30.0
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        bearing = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p
        make = lambda v, p=p: trunk(v, 0.25 + 0.65 * p, 15.0 - 3.0 * p, hangR=(-0.06, 0.05, 0.50),  # noqa: E731
                                    hangL=(0.12 + 0.34 * p, -0.62 + 0.06 * p, 0.30 - 0.50 * p),
                                    curlL=(16.0 - 14.0 * p,), finL=(0.2 + 0.4 * p,), jaw=(14.0, 0.0, 0.0), sail=(0.15 + 0.3 * p,) * 4,
                                    clavR=(0.0, 12.0 + 6.0 * p, -5.0))
        yaw = _aimed(mod, sk, make, 'finTipR', bearing, yaw)
        c.key(f, ease='in' if f == h0 else 'linear', **make(yaw))
        yaw += 18.0
    c.key(h1 + 4, ease='out', **trunk(101.0, 1.0, 13.0, hangR=(-0.02, 0.0, 0.52), hangL=(0.50, -0.50, -0.26), finR=(0.95,), curlL=(4.0,),
                                      finL=(0.75,), jaw=(9.0, 0.0, 0.0),
                                      sail=(0.55, 0.5, 0.45, 0.4)))
    c.key(h1 + 10, ease='smooth', **trunk(66.0, 0.85, 14.0, hangR=(-0.06, -0.38, 0.62), elbowR=(-0.9, 0.0, -0.4), wristR=(8.0, 0.0, 0.0),
                                          curlR=(20.0,), hangL=(0.36, -0.66, -0.02), finR=(0.7,), finL=(0.6,),
                                          sail=(0.45, 0.45, 0.45, 0.4), jaw=(5.0, 0.0, 0.0)))
    c.key(h1 + 16, ease='smooth', **body(r, (0.012, -0.03, 0.015), 6.0, 17.0, -1.0, -8.0, 2.0, hangR=r['hangR'] + [0.03, 0.03, 0.08],
                                         hangL=r['hangL'] + [0.02, 0.02, -0.03], finR=(0.5,)))
    c.key(n, ease='smooth', **r)
    pivot = lambda f: smooth((f - h0 + 1) / 6.0) * smooth((n - 5 - f) / 10.0)  # noqa: E731  (the right foot goes round on its ball after the hips)
    plan(c, mod, {'L': [(0, n, (0.0, 0.0))], 'R': [(0, n, (0.0, 0.0))]}, turned={'R': lambda f: 32.0 * pivot(f),
                                                                                 'L': lambda f: -9.0 * bump((f - 6) / 18.0)},
         raised={'R': lambda f: 26.0 * pivot(f), 'L': lambda f: 11.0 * bump((f - 6) / 18.0)})
    c.layer(alive(n, depth=0.4, breaths=1, sail=0.05, fan=0.04))
    c.layer(Dress(mod, sk, c))
    c.mark(hit0=h0, hit1=h1)
    return c


def set_down(sk, mod):
    """It stoops and closes both hands on the sides of a block that is not there, heaves it up over its head until the whole of it shakes
    with the weight (the tell); then steps, and sets it: the hands come over with the palms down and the body follows them to the ground,
    leans on them, works the stone home, and lets go."""
    m = MOVES['gnorri_set']
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    window, far = m['motion']['window'], m['motion']['distance']
    gone = carried(window, far)
    b = mod.base(sk)
    c = Clip('gnorri_set', n, base=b)
    r = rest(b)
    inward, ahead = (-1.0, 0.35, 0.0), (0.0, -0.3, 1.0)
    grip = dict(curlL=(20.0,), curlR=(20.0,), thumbL=(-10.0,), thumbR=(-10.0,))
    c.key(0, **r)
    low = both(mod, sk, body(r, (0.0, -0.17, 0.0), 32.0, 0.0, 0.0, 0.0, 6.0, finL=(0.2,), finR=(0.2,), sail=(0.6,) * 4, **grip), 'palm',
               (0.25, 0.20, 0.72), inward, ahead)
    c.key(10, ease='smooth', **low)
    c.key(13, ease='smooth', **both(mod, sk, dict(low, hips=(0.0, -0.18, -0.01)), 'palm', (0.24, 0.19, 0.72), inward, ahead))
    mid = both(mod, sk, body(r, (0.0, -0.10, -0.03), 13.0, 0.0, 0.0, 0.0, -4.0, finL=(0.6,), finR=(0.6,), sail=(0.25,) * 4, jaw=(8.0, 0.0, 0.0),
                             **grip), 'palm', (0.27, 0.84, 0.76),
               (-1.0, 0.6, 0.1), (0.0, 0.1, 1.0))
    c.key(21, ease='cr', **mid)
    high = body(r, (0.0, 0.004, -0.035), -17.0, 0.0, 0.0, 0.0, -13.0, finL=(1.1,), finR=(1.1,), sail=(0.0,) * 4, jaw=(16.0, 0.0, 0.0),
                morph_breath=(0.9,), clavL=(0.0, 0.0, 16.0), clavR=(0.0, 0.0, -16.0),
                elbowL=(0.9, 0.1, -0.2), elbowR=(-0.9, 0.1, -0.2), **grip)
    top = both(mod, sk, high, 'palm', (0.24, 1.76, 0.40), (-0.35, 1.0, 0.25))
    c.key(29, ease='smooth', **top)
    c.key(34, ease='smooth', **both(mod, sk, dict(high, hips=(0.0, 0.0, -0.045)), 'palm', (0.235, 1.79, 0.33), (-0.35, 1.0, 0.1)))
    over = body(r, (0.0, -0.05, 0.05), 10.0, 0.0, 0.0, 0.0, 2.0, finL=(0.8,), finR=(0.8,), sail=(0.3, 0.2, 0.1, 0.0), jaw=(18.0, 0.0, 0.0),
                clavL=(0.0, 0.0, 8.0), clavR=(0.0, 0.0, -8.0),
                elbowL=(0.95, 0.1, -0.1), elbowR=(-0.95, 0.1, -0.1), curlL=(2.0,), curlR=(2.0,))
    c.key(38, ease='in', **both(mod, sk, over, 'palm', (0.23, 1.30, 0.92), (0.0, -0.55, 0.85)))
    spread = dict(curlL=(-4.0,), curlR=(-4.0,), thumbL=(-24.0,), thumbR=(-24.0,), spreadL=(7.0,), spreadR=(7.0,), jaw=(14.0, 0.0, 0.0), finL=(0.45,),
                  finR=(0.45,), elbowL=(0.95, 0.35, -0.1),
                  elbowR=(-0.95, 0.35, -0.1))
    down = lambda f, k: both(mod, sk, body(r, (0.0, -0.17 - 0.06 * k, 0.09 + 0.03 * k), 44.0 + 10.0 * k, 0.0, 0.0, 0.0, -8.0 + 6.0 * k,  # noqa: E731
                                           sail=(0.7 + 0.2 * k,) * 4, **spread), 'palm',
                             (0.225, 0.052, 0.93 + far - gone(f)), (0.0, -1.0, 0.05), (0.02, 0.0, 1.0))
    c.key(41, ease='in', **down(41, 0.0))
    for f in (42, 43, 44, 45):
        c.key(f, ease='linear', **down(f, (f - 41) / 4))
    held = down(45, 1.0)
    for k, side in ((49, -0.5), (53, 0.5)):  # leaning on it, one hand and then the other
        c.key(k, ease='smooth', **dict(held, hips=np.asarray(held['hips']) + [0.018 * side, -0.012, 0.012],
                                       chest=np.asarray(held['chest']) + [2.0, 0.0, 7.0 * side],
                                       head=np.asarray(held['head']) + [0.0, 0.0, -6.0 * side]))
    c.key(62, ease='smooth', **body(r, (0.0, -0.15, 0.03), 32.0, 0.0, 0.0, 0.0, -2.0, hangL=(0.27, -0.70, 0.30), hangR=(-0.27, -0.72, 0.27),
                                    curlL=(20.0,), curlR=(24.0,), sail=(0.7, 0.6, 0.5, 0.4),
                                    finL=(0.3,), finR=(0.3,)))
    c.key(71, ease='smooth', **body(r, (0.0, -0.045, -0.005), 7.0, 0.0, 0.0, 0.0, -3.0, hangL=r['hangL'] + [0.02, 0.02, -0.05],
                                    hangR=r['hangR'] + [-0.02, 0.02, -0.04], sail=(0.25, 0.3, 0.35, 0.4)))
    c.key(n, ease='smooth', **r)
    wrists = {s: point(mod, sk, held, 'wrist' + s) for s in 'LR'}

    def lay(f, ch):
        k = smooth((f - 44.0)) * smooth((60.0 - f) / 6.0)  # (the hands stay where they were set while the body leans over them)
        if k > 0.0:
            for s, p in wrists.items():
                ch['pin' + s] = np.array([*p, k])
        shake = bump((f - 24.0) / 13.0)
        if shake > 0.0:
            tremble(ch, f, 0.006 * shake)
            ch.add('chest', (0.5 * shake * sin(1.1 * f), 0.0, 0.8 * shake * sin(0.83 * f)))
    c.layer(lay)
    plan(c, mod, {'L': [(0, 33, (0.0, 0.0)), (43, n, (0.0, far))], 'R': [(0, 46, (0.0, 0.0)), (59, n, (0.0, far))]}, gone)
    c.layer(alive(n, depth=0.4, breaths=1, sail=0.05, fan=0.05))
    c.layer(off_ground(mod, sk))
    c.layer(Dress(mod, sk, c, carry=(window, far)))
    c.mark(hit0=h0, hit1=h1)
    return c


def surge(sk, mod):
    """It fills itself and rears back, sinks on its haunches with its arms drawn behind it and its sail laid flat (the tell); then the legs
    drive and it comes in one low bound and a second, brow and shoulders before it, the right shoulder first and the left after; it lands
    past its own balance, catches itself on both palms, and has to push itself up off the ground."""
    m = MOVES['gnorri_surge']
    hit, n = m['hit'], m['frames']
    h0, h1 = hit['window']
    window, far = m['motion']['window'], m['motion']['distance']
    gone = carried(window, far)
    b = mod.base(sk)
    c = Clip('gnorri_surge', n, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(10, ease='smooth', **body(r, (0.0, -0.025, -0.05), -8.0, 0.0, 0.0, 0.0, -4.0, hangL=(0.34, -0.66, 0.02), hangR=(-0.34, -0.66, 0.0),
                                    finL=(1.0,), finR=(1.0,), sail=(0.0,) * 4,
                                    morph_breath=(0.9,), jaw=(9.0, 0.0, 0.0), curlL=(4.0,), curlR=(4.0,)))
    back = dict(elbowL=(0.6, 0.7, -0.3), elbowR=(-0.6, 0.7, -0.3), curlL=(16.0,), curlR=(16.0,), rollL=(18.0,), rollR=(18.0,))
    c.key(21, ease='smooth', **body(r, (0.0, -0.17, -0.15), 13.0, 0.0, 0.0, 0.0, 7.0, hangL=(0.31, -0.58, -0.50), hangR=(-0.31, -0.58, -0.50),
                                    finL=(0.3,), finR=(0.3,), sail=(0.75, 0.65, 0.5, 0.35),
                                    morph_breath=(1.0,), **back))
    c.key(26, ease='smooth', **body(r, (0.0, -0.20, -0.17), 18.0, 0.0, 0.0, 0.0, 9.0, hangL=(0.30, -0.53, -0.58), hangR=(-0.30, -0.53, -0.58),
                                    finL=(0.05,), finR=(0.05,), sail=(1.0, 1.0, 0.95, 0.9),
                                    morph_breath=(0.9,), jaw=(4.0, 0.0, 0.0), **back))
    trail = dict(hangL=(0.26, -0.50, -0.60), hangR=(-0.26, -0.50, -0.60), finL=(0.0,), finR=(0.0,), sail=(1.0,) * 4, jaw=(15.0, 0.0, 0.0), **back)
    c.key(30, ease='in', **body(r, (0.0, -0.09, 0.12), 21.0, 10.0, -2.0, -8.0, -12.0, morph_breath=(0.5,), **trail))
    for f, yaw, up in ((h0, 27.0, -0.10), (38, 17.0, -0.05), (41, 0.0, -0.11), (45, -18.0, -0.05), (h1, -26.0, -0.12)):
        swung = {'hang' + s: np.array(trail['hang' + s]) + [0.0, 0.02, 0.05 + 0.003 * m_ * yaw] for s, m_ in SIGN.items()}
        c.key(f, ease='cr', **body(r, (0.0, up, 0.21), 21.0, yaw, -0.24 * yaw, -0.75 * yaw, -17.0, **{**trail, **swung}))
    flat = dict(curlL=(-4.0,), curlR=(-4.0,), thumbL=(-24.0,), thumbR=(-24.0,), spreadL=(8.0,), spreadR=(8.0,), elbowL=(0.95, 0.3, -0.1),
                elbowR=(-0.95, 0.3, -0.1), finL=(0.7,), finR=(0.7,))
    fall = body(r, (0.0, -0.20, 0.13), 43.0, -9.0, 3.0, 6.0, -14.0, sail=(0.7, 0.8, 0.9, 1.0), jaw=(12.0, 0.0, 0.0), **flat)
    caught = both(mod, sk, fall, 'palm', (0.31, 0.052, 0.835), (0.0, -1.0, 0.05), (0.08, 0.0, 1.0))
    c.key(53, ease='in', **caught)
    deep = both(mod, sk, dict(fall, hips=(0.0, -0.235, 0.15), hips_rot=(20.0, -3.0, 1.0), chest=(19.0, -2.0, 0.0), sail=(0.35, 0.5, 0.7, 0.9)),
                'palm', (0.31, 0.052, 0.835), (0.0, -1.0, 0.05), (0.08, 0.0, 1.0))
    c.key(57, ease='out', **deep)
    c.key(63, ease='smooth', **dict(caught, hips=(0.0, -0.17, 0.09), hips_rot=(14.0, 2.0, 0.0), chest=(10.0, 2.0, 0.0), sail=(0.3, 0.35, 0.45, 0.6)))
    c.key(72, ease='smooth', **body(r, (0.0, -0.075, 0.0), 13.0, 3.0, 0.0, 5.0, -4.0, hangL=(0.25, -0.70, 0.27), hangR=(-0.26, -0.71, 0.23),
                                    curlL=(18.0,), curlR=(22.0,), sail=(0.25, 0.3, 0.35, 0.4)))
    c.key(n, ease='smooth', **r)
    wrists = {s: point(mod, sk, caught, 'wrist' + s) for s in 'LR'}

    def lay(f, ch):
        for s, late in (('L', 0.0), ('R', 1.3)):  # (the left palm takes the ground first, and leaves it first)
            k = smooth((f - 51.5 - late) / 1.5) * smooth((61.0 + late - f) / 5.0)
            if k > 0.0:
                ch['pin' + s] = np.array([*wrists[s], k])
        shake = bump((f - 66.0) / 14.0)  # the water shaken off as it straightens
        if shake > 0.0:
            ch.add('head', (0.0, 13.0 * shake * sin(1.15 * (f - 66.0)), 7.0 * shake * sin(1.15 * (f - 67.5))))
            ch.add('neck', (0.0, 6.0 * shake * sin(1.15 * (f - 65.0)), 0.0))
    c.layer(lay)
    plan(c, mod, {'L': [(0, 29, (0.0, 0.0)), (38, 41, (0.0, 1.95)), (51, n, (0.0, far))], 'R': [(0, 30, (0.0, 0.0)), (47, n, (0.0, far))]}, gone,
         lift=0.10, push=52.0, slack=0.04)
    c.layer(alive(n, depth=0.35, breaths=1, sail=0.04, fan=0.04))
    c.layer(off_ground(mod, sk))
    c.layer(Dress(mod, sk, c, carry=(window, far)))
    c.mark(hit0=h0, hit1=h1)
    return c


def clips(sk, mod):
    return [fin(sk, mod), set_down(sk, mod), surge(sk, mod)]
