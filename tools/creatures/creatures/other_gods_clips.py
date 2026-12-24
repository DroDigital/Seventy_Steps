"""
The Other Gods dancing (docs/creature_models/other_gods.md): what one of them does when it does nothing, how it comes on, how it turns, and
what a wound does to it, which is little: it is put out of its step, and finds it again. "Slowly, awkwardly, and absurdly": a foot is held up a
beat too long and put down late; the next is hurried, twice, on the one place; one is swung round behind it where no dancer would put it; and
the head goes round after everything else has done. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from other_gods_dance import HOME, Act, _round, bump, held, ring, smooth


def idle():
    n = 372
    a = Act('idle', n, loop=True, over=0.10, sway=0.5)  # (it dances where it stands: the game has a standing body in one place, and a blow must meet it where it is seen)
    a.step('R', 22, 80, (-0.10, 0.20, -14.0), high=0.52, held=0.8, out=0.16, twirl=0.6)  # held up a beat too long, and down late
    a.step('L', 104, 126, (0.10, -0.02, 10.0), high=0.20, out=0.02, stamp=0.4)  # the next hurried, twice
    a.step('L', 138, 162, (0.10, 0.0, 12.0), high=0.26, out=0.05, stamp=0.7)
    a.step('R', 196, 250, (0.02, -0.10, 6.0), high=0.40, held=0.45, out=0.34)  # and one swung round behind it
    a.step('L', 282, 312, HOME['L'], high=0.30, out=0.12)
    a.step('R', 332, 362, HOME['R'], high=0.24, out=0.06, stamp=0.3)

    def stirs(f, ch):
        u = f / n
        round_ = held(f, 236, 262, 300, 334)  # (the head goes round once more)
        go = tau * (f - 236) / 98.0
        ch.add('t5', (9.0 * round_ * sin(go), 13.0 * round_ * sin(go + 1.5), 0.0))
        ch.add('snout', (8.0 * round_ * sin(go - 0.5), 12.0 * round_ * sin(go + 1.0), 4.0 * round_ * sin(go)))
        ch.add('t3', (2.5 * sin(tau * u + 0.7), 4.0 * sin(tau * u + 2.0), 0.0))
        for k, arm in enumerate(('R', 'L', 'RR', 'LL')):  # (no two of them held alike, or for long)
            ch['lift' + arm] = np.array([(6.0, 5.0, 6.0, 6.0)[k] * sin(tau * u * (1, 2, 1, 2)[k] + (0.4, 2.4, 3.9, 5.2)[k]), 4.0 * sin(tau * u * (2, 1, 1, 1)[k] + 1.7 * k)])
        ch.add('hips_rot', (1.0 * sin(2 * tau * u + 0.6), 1.5 * sin(tau * u + 1.1), 0.0))
        ch.add('feel', (7.0 * sin(tau * u), 9.0 * sin(tau * u + 1.0), 6.0 + 6.0 * sin(2 * tau * u + 2.0)))
    a.layer(stirs)
    a.mark(snd_breath=[60, 246], snd_drag=[214])
    return a


def _going(name, n, stride, down, high, lean, pump, bob, over, hops):
    """A loop over the ground: a waddle, one foot (its right) always a little late and lifted too high, the other hurried after it."""
    a = Act(name, n, loop=True, stride=stride, over=over, breaths=1)
    for s, land, late in (('R', 0.40, 0.03), ('L', 0.88, -0.03)):
        on, off = land * n, (land - (1.0 - down) - late) * n
        reach = 0.5 * stride * down
        x, _, yaw = HOME[s]
        a.step(s, round(off), round(on), (x * 1.5, stride * on / n + reach - 0.06, yaw * 0.7), high=high * (1.2 if s == 'R' else 0.85), out=0.16, held=0.35 if s == 'R' else 0.0, stamp=0.35, peel=7, point=12.0)

    def goes(f, ch):
        u = f / n
        beat = tau * (u - 0.40)
        ch.add('hips', (0.0, bob * (0.5 - 0.5 * np.cos(2 * beat)) * hops - 0.03, 0.0))
        ch.add('hips_rot', (lean + 1.6 * sin(2 * beat + 0.4), 0.0, 0.0))
        ch.add('t2', (0.5 * lean + 1.8 * sin(2 * beat - 0.5), 0.0, 0.0))
        ch.add('t3', (-0.7 * lean + 2.5 * sin(2 * beat - 1.2), 0.0, 0.0))
        ch.add('t5', (-0.6 * lean + 3.2 * sin(2 * beat - 2.2), 5.0 * sin(beat - 2.0), 0.0))
        ch.add('snout', (4.0 * sin(2 * beat - 2.9), 6.0 * sin(beat - 2.7), 0.0))
        ch.add('tip', (5.0 * sin(2 * beat - 3.6), 5.0 * sin(beat - 3.3), 0.0))
        for arm, late in (('R', 0.0), ('L', np.pi), ('RR', np.pi + 0.2), ('LL', 0.5)):  # (each goes with the foot across from it, and late)
            ch['lift' + arm] = np.array([5.0 + 5.0 * sin(2 * beat - late), -pump * 0.3 + pump * sin(beat - 0.9 + late)])
        ch.add('feel', (-1.4 * lean + 6.0 * sin(2 * beat - 2.6), 5.0 * sin(beat - 2.2), 3.0))
    a.layer(goes)
    a.mark(snd_drag=[int(0.62 * n)])
    return a


def turn():
    n, round_ = 84, 42.0
    a = Act('turn', n, loop=True, stride=float(np.radians(round_)), turns=round_, breaths=1)
    a.step('L', 6, 36, (0.10, 0.10, round_ * 0.66 + 4.0), high=0.26, out=0.10, stamp=0.3, peel=7)
    a.step('R', 46, 78, (-0.05, 0.10, round_ * 1.16 - 6.0), high=0.32, out=0.14, stamp=0.3, held=0.3, peel=7)
    for e in a.steps['L'] + a.steps['R']:  # (where a sole comes down is said on the ground it began on: carried round with the turn)
        s = 'L' if e in a.steps['L'] else 'R'
        share = (0.66 if s == 'L' else 1.16) * round_
        e['to'] = _round(s, (e['to'][0], e['to'][1], HOME[s][2]), share)

    def goes(f, ch):
        beat = tau * f / n
        ch.add('t2', (0.0, 5.0 * sin(beat), 0.0))
        ch.add('t5', (3.0 * sin(2 * beat), -7.0 + 6.0 * sin(beat - 1.4), 0.0))
        ch.add('snout', (0.0, -6.0 + 7.0 * sin(beat - 2.0), 0.0))
        for arm, late in (('R', 0.0), ('L', 2.4), ('RR', 4.0), ('LL', 1.1)):
            ch['lift' + arm] = np.array([12.0 + 6.0 * sin(beat - late), 9.0 * sin(beat + late)])
    a.layer(goes)
    return a


# --- put out of its step ---

UP = {'t1': (1, 0.5), 't2': (2, 0.9), 't3': (4, 1.2), 't4': (6, 1.5), 't5': (9, 1.7), 'snout': (12, 1.9), 'tip': (15, 2.2)}  # how late a shove goes through each joint, and how much of it


def shoved(ch, f, at, way, turned, hard, over):
    """What a blow taken at frame `at` does to it: the hips driven the way of it, and a wave of it gone up through the trunk to the end of the snout,
    each joint later and further than the last. `way` (across, ahead), `turned` how it is spun, `over` the frame it is over by."""
    let = 1.0 - smooth(over - 11, over, f)
    x, z = way
    t = f - at
    hit = ring(t, 34.0, 11.0) * let
    ch.add('hips', (0.34 * hard * x * hit, -0.10 * hard * ring(t, 24.0, 9.0) * let, 0.34 * hard * z * hit))
    ch.add('hips_rot', (-9.0 * hard * z * hit, 6.0 * hard * turned * hit, 9.0 * hard * x * hit))
    for b, (late, share) in UP.items():
        k = ring(t - 0.55 * late, 30.0, 11.0) * share * hard * let
        ch.add(b, (-8.0 * z * k, 5.0 * turned * k, 8.0 * x * k))
    ch.add('feel', (-26.0 * z * ring(t - 5, 22.0, 9.0) * hard * let, 26.0 * x * ring(t - 5, 22.0, 9.0) * hard * let, 30.0 * bump(t, 0.0, 22.0) * hard * let))
    for b, k in (('t1', 0.05), ('t2', 0.06)):  # (it gives where it is struck, as a sack does)
        s = k * hard * ring(t, 18.0, 8.0) * let
        ch['swell_' + b] = np.array([1.0 + s, 1.0 - 0.6 * s, 1.0 + s])


HURT = {  # from where the wound comes: which way it is driven, how it is spun, the foot it saves itself on, and where that is set down
    'front': ((0.15, -1.0), 0.4, 'R', (-0.16, -0.24, -14.0)), 'back': ((-0.1, 1.0), -0.4, 'L', (0.10, 0.34, 8.0)),
    'left': ((-1.0, -0.1), 1.0, 'R', (-0.32, 0.10, -16.0)), 'right': ((1.0, -0.1), -1.0, 'L', (0.32, -0.02, 14.0))}


def hurt(side):
    way, turned, foot, to = HURT[side]
    a = Act('hurt_' + side, 46, over=0.36)
    a.step(foot, 6, 17, to, high=0.24, stamp=0.6, peel=5, point=8.0)
    a.step(foot, 27, 40, high=0.14, peel=5, point=8.0)
    a.layer(lambda f, ch: shoved(ch, f, 0, way, turned, 1.0, 46))
    a.mark(snd_slap=[16])
    return a


def stagger():
    a = Act('stagger', 34, over=0.40)
    a.step('L', 5, 15, (0.14, -0.38, 12.0), high=0.30, stamp=0.8, peel=4, point=8.0)
    a.step('L', 20, 31, high=0.16, peel=4, point=8.0)

    def reels(f, ch):
        shoved(ch, f, 0, (0.35, -1.0), 0.8, 1.45, 34)
        for arm in ('R', 'L', 'RR', 'LL'):  # (all four arms go up)
            ch['lift' + arm] = np.array([58.0, 26.0]) * held(f, 0, 7, 12, 25)
            ch['tone' + arm] = np.array([4.2 + 11.0 * held(f, 0, 4, 9, 19)])
    a.layer(reels)
    a.mark(snd_slap=[14])
    return a


def acts():
    walk = _going('walk', 100, 1.95, 0.64, 0.34, 2.5, 12.0, 0.03, 0.50, 0.6)
    run = _going('run', 76, 3.05, 0.54, 0.46, 8.0, 19.0, 0.11, 0.42, 1.0)
    return [idle(), walk, run, turn(), stagger(), *(hurt(s) for s in HURT)]
