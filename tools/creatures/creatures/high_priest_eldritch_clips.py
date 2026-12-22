"""
The High Priest's second body at its ease and under way (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22), and the list of
all its clips. It is a hill of blubber that goes as a bull seal does: a paw reaches and pads down, the breast comes down on it, the back
arches as the haunch is hauled up behind, and the weight of it runs back through the whole hide in a wave, the silk last. It stands on
its left paw; the right goes on its heel, shut on the flute, or from the phase of the lamp on holds that up while the left hauls alone.
At rest it is never still: it breathes with its whole back, a slow wave goes up it, its flanks and its throat work out of time with that
and with each other, something moves beneath the mask, and the paw it leans on kneads the floor.

Each is made for a stage of the fight (`stage` nought, or 2 for the lamp's: `@2`); idle is one motion in both, so that the change from
one to the other can be laid over it (high_priest_eldritch_fall.lamp_lit).
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import high_priest_eldritch_blows as blows
import high_priest_eldritch_fall as fall
import high_priest_eldritch_gives as gives
import high_priest_eldritch_lamp as lamp
import high_priest_eldritch_slid as slid
from high_priest_eldritch_kit import (
    HIPS, LEANT, ROBE, around, borne, bump, clip, drag, flicker, life, mixed, pose, pressed, put_away, rolling, stand, stirring, through, trunk, whole,
)
from motion import wander
from region_skin import smooth

# the blows whose paws, or what they hold, come before the breast: it gives way to them
GIVING = ('priest_mask', 'priest_veil', 'priest_silk', 'priest_fan', 'summon', 'priest_incense', 'priest_lamp', 'priest_lamp_2', 'priest_sweep')


def idle(sk, mod, stage=0):
    """Four seconds of it: its weight goes over the left paw, comes back up with a breath, goes over to the other side and is let down
    again; the mask turns after, a little late, as if it listened."""
    n = 252
    c = clip('idle', n, stage, loop=True)
    beats = (  # frame, how each length leans more, the haunch, sway, twist, the mask's way, the left heel up, what the right holds, its bell
        (0, (0, 0, 0, 0, 0, 0, 0), (0.0, 0.0, 0.0), 0.0, 0.0, (0, 0, 0), 0.0, (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)),
        (38, (1, 2, 2, 1, 1, 1, 0), (0.035, -0.020, 0.030), 4.0, 2.0, (3, -5, 2), 0.0, (0.01, -0.02, 0.01), (0.03, 0.0, -0.04)),
        (82, (2, 3, 3, 2, 0, -1, -2), (0.055, -0.030, 0.020), 6.0, 5.0, (4, -13, 5), 0.0, (0.02, -0.03, 0.0), (0.05, 0.02, 0.10)),
        (124, (-3, -4, -4, -3, -2, 0, 0), (0.015, 0.005, -0.030), 1.0, 2.0, (-5, -4, 2), 3.0, (0.0, 0.02, -0.02), (-0.02, 0.0, 0.16)),
        (170, (-1, -1, -2, -2, -2, -1, 0), (-0.045, -0.010, -0.020), -5.0, -4.0, (-2, 11, -4), 8.0, (-0.03, 0.01, 0.0), (-0.12, 0.0, 0.04)),
        (212, (1, 1, 1, 1, 1, 1, 1), (-0.030, -0.018, 0.005), -3.0, -3.0, (3, 8, -3), 3.0, (-0.02, -0.01, 0.01), (-0.06, 0.02, -0.05)),
    )
    for f, lean, hips, sway, twist, look, heel, by, bell in beats:
        c.key(f, **pose(np.add(LEANT, lean), np.add(HIPS, hips), 0.0, sway, twist, look, left=stand('L', 0.53, 0.72, yaw=10.0, pitch=heel),
                        right=borne(0.0, by, np.add((-0.15, -0.85, 0.50), bell))))

    def kneading(f, ch):
        u = f / n
        push = max(0.0, wander(u, 4, 0.9)) ** 1.4
        ch.add('curlL', (15.0 * push,))
        ch.add('spreadL', (7.0 * max(0.0, wander((u + 0.09) % 1.0, 4, 0.9)),))
        ch.add('curlR', (-5.0 * max(0.0, wander((u + 0.4) % 1.0, 3, 2.2)),))
        ch.add('maskF1', (2.0 * wander(u, 2, 1.1), 0.0, 1.6 * wander((u + 0.3) % 1.0, 3, 0.2)))
    c.layer(kneading)
    life(c, 1.0, breaths=2, seed=0.4, wave=0.85)
    return drag(c, lag=16, share=0.5)


# --- hauling itself along ---------------------------------------------------------------------------------------------------------------
STRETCHED, HUNCHED = (31, 50, 56, 50, 29, 5, -4), (14, 34, 50, 55, 41, 16, 5)  # how it leans as a paw pads down before it; as the haunch comes up behind
FLUNG, GATHERED = (36, 57, 62, 53, 27, -1, -9), (5, 26, 49, 62, 50, 20, 6)  # and at its gallop
GAITS = {  # frames and metres a round; the share of it a paw is down; where it pads down ahead; its lift; the two leans; how far the bulk surges and heaves
    'walk': dict(frames=64, stride=0.74, duty=0.62, ahead=0.95, lift=0.10, low=STRETCHED, high=HUNCHED, surge=0.045, heave=0.040, much=0.75),
    'run': dict(frames=40, stride=1.60, duty=0.40, ahead=1.06, lift=0.17, low=FLUNG, high=GATHERED, surge=0.085, heave=0.085, much=1.0),
}


def _tread(side, v, duty, x, ahead, stance, lift, yaw, heel=0.0):
    """A paw's round, `v` of the way through it: padded down `ahead`, the floor hauled `stance` back under it, peeled off its heel first,
    its lobes left hanging, and carried forward low to slap down again. `heel`: it goes on its heel, its lobes that much up."""
    if v < duty:
        t = v / duty
        off = float(smooth(0.76, 1.0, t)) if not heel else 0.0
        slap = float(smooth(0.14, 0.0, t))
        return stand(side, x, ahead - stance * t, yaw=yaw, pitch=22.0 * off - 11.0 * slap - heel)
    t = (v - duty) / (1.0 - duty)
    pace = -stance / duty * (1.0 - duty)  # (it leaves the floor and meets it going back as fast as the floor does)
    t2, t3 = t * t, t * t * t
    z = (2 * t3 - 3 * t2 + 1) * (ahead - stance) + (t3 - 2 * t2 + t) * pace + (3 * t2 - 2 * t3) * ahead + (t3 - t2) * pace
    up = lift * sin(pi * t ** 0.85)
    pitch = through(t, ((0.0, 22.0), (0.25, 36.0), (0.62, 8.0), (0.88, -15.0), (1.0, -11.0))) if not heel else -heel - through(t,
            ((0.0, 0.0), (0.35, -14.0), (0.8, 9.0), (1.0, 11.0)))
    return stand(side, x + 0.05 * sin(pi * t), z, yaw=yaw + 6.0 * sin(pi * t), pitch=pitch, up=up)


def _hauling(name, stage):
    """Its walk or its run: the paws' rounds, and what the hauling does to the hill."""
    g = GAITS[name]
    n, stride, much = g['frames'], g['stride'], g['much']
    alone = stage >= 2  # (the lamp is held up: the left hauls by itself, twice a round)
    beats = 2 if (alone or name == 'walk') else 1
    after = 0.0 if alone else (0.5 if name == 'walk' else 0.13)  # how far behind the left paw the right comes down
    c = clip(name, n, stage, loop=True, stride=stride)

    def paws(f, ch):
        u = (f / n) % 1.0
        if alone:
            v = (u * 2) % 1.0
            duty = 0.60 if name == 'walk' else 0.50
            second = (u * 2) % 2.0 >= 1.0
            ch.update(_tread('L', v, duty, 0.50 - 0.05 * second, g['ahead'] - 0.10 - 0.05 * second, stride / 2 * duty, g['lift'], 8.0))
        else:
            ch.update(_tread('L', u, g['duty'], 0.53, g['ahead'], stride * g['duty'], g['lift'], 10.0))
            ch.update(_tread('R', (u - after) % 1.0, g['duty'], 0.50, g['ahead'] - 0.14, stride * g['duty'], g['lift'] * 0.8, 26.0, heel=10.0))
            ch['elbowR'] = np.array([-0.9, 0.1, -0.5])

    def hill(f, ch):
        u = (f / n) % 1.0
        v = (u * beats) % 1.0
        less = 1.0 - 0.22 * (beats == 2) * (0.5 - 0.5 * cos(tau * (u - 0.25)))  # (no two hauls are of one strength)
        late = 0.022 * np.arange(6, -1, -1)  # the arch begins at the nape and runs back
        arch = 0.5 - 0.5 * np.cos(tau * (v - 0.02 - late))
        lean = np.asarray(g['low'], float) + (np.asarray(g['high'], float) - g['low']) * arch * less
        side = sin(tau * u) if not alone else 0.55 + 0.3 * sin(tau * 2 * (u + 0.1))
        turn = -cos(tau * u) if not alone and name == 'walk' else -0.5 * cos(tau * v)
        hips = np.asarray(HIPS) + [0.045 * side * much, -0.045 - g['heave'] * cos(tau * (v - 0.14)) * less, -g['surge'] * cos(tau * (v - 0.12)) * less]
        ch.update({k: np.asarray(w, float) for k, w in trunk(
            lean, hips, yaw=2.5 * turn, sway=6.0 * side * much, twist=7.0 * turn * much,
            look=(-6.0 * much + 4.0 * cos(tau * (v - 0.3)), -7.0 * turn * much + 2.0 * sin(tau * u + 1.0), -3.0 * side)).items()})
        whole(ch)
        rolling(ch, 1.06 - 1.12 * ((v - 0.06) % 1.0), 0.95 * much * less)
        down = cos(tau * (v - 0.16))  # its weight comes down on the breast, and is thrown up again
        ch.add('scale_belly', 0.10 * much * down)
        ch.add('scale_hump', -0.11 * much * cos(tau * (v - 0.30)))
        ch.add('scale_flankL', 0.09 * much * cos(tau * (v - 0.36)) + 0.03 * sin(tau * u + 0.7))
        ch.add('scale_flankR', 0.09 * much * cos(tau * (v - 0.44)) + 0.03 * sin(tau * u + 3.1))
        ch.add('scale_throat', 0.10 * much * cos(tau * (v - 0.24)))
        ch.add('morph_draw', 0.35 * much * (0.5 - 0.5 * cos(tau * (v - 0.10))))
        ch.add('morph_swell', 0.30 * much * (0.5 + 0.5 * cos(tau * (v - 0.22))))
        ch.add('maskF1', (9.0 * much * sin(tau * (v - 0.34)), 0.0, 4.0 * much * sin(tau * u - 0.6)))
        for k in (2, 3, 4):
            ch.add(f'maskF{k}', (3.5 * much * sin(tau * (v - 0.34 - 0.07 * k)), 0.0, 1.5 * sin(tau * u - 0.6 - 0.3 * k)))
        stirring(ch, u, 0.6, 1.0)
        flicker(ch, u, n, 1.0, 0.3)
        if alone:  # the lamp borne level before it, giving to each haul
            ch.update({k: np.asarray(w, float) for k,
                       w in borne(0.0, (0.02 * side, -0.02 + 0.035 * cos(tau * (v - 0.42)), -0.02 - 0.03 * cos(tau * (v - 0.2)))).items()})
        _trailed(ch, u, v, much, hips - np.asarray(HIPS))

    c.layer(hill)
    c.layer(paws)
    share = 0.60 if name == 'walk' else 0.50
    if alone:
        c.mark(footL=[0, n // 2])
        for k in (0, 1):
            c.plant('footL', k * n // 2 + 2, k * n // 2 + int(share * n / 2 * 0.72))
    else:
        c.mark(footL=0, footR=round(after * n))
        c.plant('footL', 4, int(g['duty'] * n * 0.72))
        c.plant('footR', round(after * n) + 2, round(after * n) + int(g['duty'] * n) - 2)
    return c


def _trailed(ch, u, v, much, haunch):
    """The robe dragged along under way: its ring comes after the haunch, its folds are stretched out behind, and each haul goes through
    them to the hem."""
    ch['at_robe'] = np.asarray(ROBE) + [0.6 * haunch[0], 0.0, -0.05 * much + 0.6 * haunch[2]]
    pressed(ch, 0.35 + 0.65 * (0.5 - 0.5 * cos(tau * (v - 0.45))))
    for k in range(slid.FOLDS):
        way = around(k)
        behind = max(0.0, -way[2])
        ripple = sin(tau * (v - 0.18 - 0.30 * behind) + 0.4 * k)
        ch.add(f'at_fold{k}', np.array([0.0, 0.022 * ripple, -0.07 * behind]) * much + way * 0.018 * much * ripple)
        ch.add(f'at_hem{k}', np.array([0.02 * sin(tau * u + k), 0.0,
                                       -0.11 * behind]) * much + way * 0.022 * much * sin(tau * (v - 0.32 - 0.30 * behind) + 0.4 * k))


def walk(sk, mod, stage=0):
    return _hauling('walk', stage)


def run(sk, mod, stage=0):
    return _hauling('run', stage)


def turn(sk, mod, stage=0):
    """Round on the spot to its left: the left paw set down round and the hill hauled after it, the breast turning first, then the haunch,
    then the silk, which sticks and is dragged. The game runs it backward for a turn to the right."""
    n, angle, duty = 48, 0.5, 0.62
    c = clip('turn', n, stage, loop=True, stride=angle)

    def round_it(f, ch):
        u = (f / n) % 1.0
        half = angle * duty / 2
        if u < duty:
            t = u / duty
            ang, up, pitch = half - 2 * half * t, 0.0, 20.0 * float(smooth(0.78, 1.0, t)) - 9.0 * float(smooth(0.12, 0.0, t))
        else:
            t = (u - duty) / (1.0 - duty)
            ang, up, pitch = -half + 2 * half * float(smooth(0.0, 1.0, t)), 0.11 * sin(pi * t), through(t,
                    ((0.0, 20.0), (0.3, 30.0), (0.85, -12.0), (1.0, -9.0)))
        x, z = 0.53 * cos(ang) + 0.72 * sin(ang), -0.53 * sin(ang) + 0.72 * cos(ang)
        ch.update(stand('L', x, z, yaw=10.0 + np.degrees(ang), pitch=pitch, up=up))
        a = tau * u
        bears = sin(a - 0.15)  # on the left paw while it is down; back on its haunch as that is lifted
        ch.update({k: np.asarray(w, float) for k, w in trunk(
            mixed(LEANT, HUNCHED, 0.35 - 0.35 * bears), np.add(HIPS, (0.035 * bears, -0.015 - 0.02 * bears, -0.02 * cos(a))), yaw=4.0 + 3.0 * sin(a - 0.5),
            sway=5.0 * bears, twist=8.0 + 4.0 * sin(a - 0.2), look=(2.0 - 2.0 * bears, 9.0 + 3.0 * sin(a + 0.4), 2.0 * bears)).items()})
        ch.update({k: np.asarray(w, float) for k, w in borne(0.0, (0.05 + 0.02 * sin(a - 0.8), 0.015 * sin(a - 1.2), 0.0)).items()})
        whole(ch)
        rolling(ch, 1.06 - 1.12 * u, 0.6)
        ch.add('scale_flankL', 0.09 * sin(a - 0.6))
        ch.add('scale_flankR', -0.08 * sin(a - 1.1))
        ch.add('scale_belly', 0.06 * sin(a - 0.3))
        ch.add('scale_hump', -0.06 * sin(a - 1.0))
        ch.add('robe', (0.0, -7.0 + 6.0 * sin(a - 1.4), 0.0))
        pressed(ch, 0.5 + 0.3 * bears)
        for k in range(slid.FOLDS):
            ch.add(f'at_hem{k}', around(k) * 0.02 * sin(a - 1.8 + 0.7 * k))
        stirring(ch, u, 0.7, 2.0)
        flicker(ch, u, n, 1.0, 1.7)
    c.layer(round_it)
    return c.mark(footL=0)


# --- struck -----------------------------------------------------------------------------------------------------------------------------
def _flinch(side, lean, hips, sway, twist, look, dent, way, paw):
    """A blow taken by a thing with no bones: the flesh gives where it is struck, the rest of the hill rocks away from it, and what was
    pressed in comes back past itself and runs out round the hide. Laid over whatever plays."""
    def make(sk, mod):
        n = 26
        c = clip(f'hurt_{side}', n)
        rest = pose()
        c.key(0, **rest)
        c.key(4, ease='out', **pose(np.add(LEANT, lean), np.add(HIPS, hips), 0.0, sway, twist, look, right=borne(0.0, paw)))
        c.key(12, ease='smooth', **pose(np.add(LEANT, np.multiply(lean, -0.3)), np.add(HIPS, np.multiply(hips, -0.25)), 0.0, -0.3 * sway, -0.35 * twist,
                                        np.multiply(look, -0.4), right=borne(0.0, np.multiply(paw, -0.3))))
        c.key(n, ease='smooth', **rest)

        def flesh(f, ch):
            whole(ch)
            hit, back = bump(f, 0, 3, 11), bump(f, 6, 12, n)
            for bone, share in dent.items():
                ch.add('scale_' + bone, share * (0.75 * back - hit))
            ch.add('morph_draw', 0.7 * hit)
            ch.add('morph_swell', 0.35 * back)
            rolling(ch, float(np.interp(f, (0, n), way)), 0.9 * bump(f, 0, 8, n))
            ch.add('maskF1', (0.35 * look[0] * back - 0.3 * look[0] * hit, 0.0, 0.6 * (hit - back) * look[2]))
            for k in range(slid.FOLDS):
                ch.add(f'at_fold{k}', around(k) * 0.03 * bump(f, 2, 9, n) + np.multiply(hips, (0.5, 0.0, 0.5)) * bump(f, 3, 9, n))
        return c.layer(flesh)
    return make


hurt_front = _flinch('front', (-7, -8, -7, -5, -3, -2, -2), (0.0, -0.02, -0.06), 0.0, 3.0, (-9, 4, 2), {'throat': 0.24, 'belly': 0.20}, (1.05, 0.05),
                     (-0.02, 0.03, -0.05))
hurt_back = _flinch('back', (6, 7, 6, 4, 2, 0, -2), (0.0, -0.03, 0.05), 0.0, -3.0, (8, -4, -2), {'hump': 0.28}, (0.1, 1.05), (0.0, -0.04, 0.05))
hurt_left = _flinch('left', (1, 1, 1, 0, -1, -1, -1), (-0.055, -0.02, 0.0), -8.0, -7.0, (-3, -12, -7), {'flankL': 0.30, 'belly': 0.10}, (0.2, 1.0),
                    (-0.05, -0.02, 0.0))
hurt_right = _flinch('right', (1, 1, 1, 0, -1, -1, -1), (0.055, -0.02, 0.0), 8.0, 7.0, (-3, 12, 7), {'flankR': 0.30, 'belly': 0.10}, (0.2, 1.0),
                     (0.04, -0.03, -0.02))


def _breathes_as(c, after, mod):
    """A clip whose last frames bring the flesh bones to the size the clip after it begins with (tests/highPriestBodies.test.ts)."""
    first = after.at(0)

    def breath_taken(f, ch):
        on = float(smooth(c.frames - 20, c.frames, f))
        for name in mod.FLESH:
            size = 'scale_' + name
            ch[size] = ch.v(size, (1.0,)) * (1.0 - on) + first.v(size, (1.0,)) * on
    return c.layer(breath_taken)


def clips(sk, mod):
    """Every clip of its own: its life in both stages of the fight, the blows of each, and how it comes and goes."""
    out = [make(sk, mod, stage) for stage in (0, 2) for make in (idle, walk, run, turn)]
    out += [make(sk, mod) for make in (hurt_front, hurt_back, hurt_left, hurt_right)]
    out += fall.clips(sk, mod) + blows.clips(sk, mod) + lamp.clips(sk, mod)
    named = {c.name: c for c in out}
    _breathes_as(named['priest_slip'], named['idle'], mod)
    out = [c.layer(put_away) for c in out]
    return [gives.before(c, mod, sk) if c.name.split('@')[0] in GIVING else c for c in out]
