"""
What Zkauba's costume does when he is done with it (docs/creature_models/zkauba.md, Phase 19a): `phase`, the first body's half of the unmasking (the
husk's: it plays beside the second body and lies where it fell; zkauba_change.py, beat by beat); `death`, where he is felled before the wax is off him,
goes back into the tall dark of his clock and leaves the clothes to fall before it; and `arrive`, a man with his back to you, who is nearer each time
the light goes.
"""

from __future__ import annotations

import numpy as np

import zkauba_change as change
import zkauba_life as life
import zkauba_rig as rig_
from motion import wander
from zkauba_blows import ARM_L, ARM_R, BEHIND, BODY, FEET, KEY, MOVES, clip
from zkauba_hold import Feet, eased, puts, shivers, twitch
from zkauba_kit import bump, drops, goes, held, path, smooth, stands, trail, turned
from zkauba_life import sided

B = life.rest()


def lying(h, point, palm):
    return turned(rig_.FRAMES[h], h, point, palm)


def heap(c, a, b, at=(0.0, 0.0), ahead=1.0):
    """The clothes with nobody in them, from `a` when nothing holds them up to `b` when they are down: the coat folds at the waist and goes down on its
    own skirts, the sleeves after it, the trousers into the shoes. `at`: where, on the ground; `ahead`: which way the breast of it falls."""
    n = b - a
    x, z = at
    c.key(a, 'smooth', limp=(0.0,), size_coat=(1.0, 1.0, 1.0), size_legL=(1.0, 1.0, 1.0), size_legR=(1.0, 1.0, 1.0))
    c.key(a + 0.35 * n, 'in', hips=(x, -0.150, z), hips_rot=(-3, 4, 0), spine=(9 * ahead, 3, 4), chest=(16 * ahead, 5, 6), neck=(14, 0, 4), head=(20, 0, 0))
    c.key(a + 0.80 * n, 'linear', hips=(x + 0.02, -0.690, z - 0.17), hips_rot=(-7 * ahead, 9, 3), spine=(30 * ahead, 5, 5), chest=(40 * ahead, 9, 7), limp=(0.55,), size_coat=(1.03, 0.98, 0.80), size_legL=(1.0, 0.42, 1.0), size_legR=(1.0, 0.40, 1.0))
    c.key(b, 'linear', hips=(x + 0.03, -0.815, z - 0.25), hips_rot=(-4 * ahead, 11, 2), spine=(44 * ahead, 6, 4), chest=(44 * ahead, 11, 5), neck=(20, 0, 6), limp=(0.95,), size_coat=(1.07, 0.95, 0.50), size_legL=(1.05, 0.22, 1.05), size_legR=(1.05, 0.20, 1.05))
    c.key(b + 12, 'out', hips=(x + 0.03, -0.880, z - 0.27), hips_rot=(-4 * ahead, 11, 2), spine=(47 * ahead, 6, 4), chest=(46 * ahead, 11, 5), limp=(1.0,), size_coat=(1.08, 0.94, 0.42))
    for s, sign, late in (('L', 1.0, 0.0), ('R', -1.0, 3.0)):
        c.key(a + 0.55 * n + late, 'in', **{'hand' + s: (x + sign * 0.42, 0.52, z + 0.10), 'point' + s: (sign * 0.5, -0.8, 0.3), 'tie' + s: (0.0,), 'elbow' + s: (sign * 0.7, 0.4, -0.5)})
        c.key(b + 2 + late, 'linear', **{'hand' + s: (x + sign * (0.56 if s == 'L' else 0.50), 0.060, z + (0.30 if s == 'L' else 0.02)), 'point' + s: (sign * 0.9, -0.10, 0.4), 'palm' + s: (0.0, -1.0, 0.0), 'elbow' + s: (sign * 0.5, 0.5, -0.7), 'clav' + s: (0, 0, -sign * 6)})
    for s, sign in (('L', 1.0), ('R', -1.0)):
        c.key(a, 'smooth', **{'knee' + s: B['knee' + s]})
        c.key(a + 0.5 * n, 'smooth', **{'knee' + s: sided(s, 0.35, 0.75, 0.65)})
        c.key(b, 'smooth', **{'knee' + s: sided(s, 0.45, 1.0, 0.10)})  # (up, as he sits down into nothing: the way his feet are is the way he faces still)
    return c


def phase(mod):
    """The husk's half of it."""
    n = change.FRAMES
    c = clip('phase', n)
    for k in (*BODY, *ARM_R, *ARM_L):
        c.key(0, 'smooth', **{k: B[k]})
    m, seams, other = change.MITTEN, change.SEAMS, change.OTHER
    # he stops dead; the buzz rises; the wax goes sideways, and he does not look as if he knew
    c.key(change.HUSH, 'out', hips=(0.0, -0.022, 0.0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(2, 0, 0), head=(-2, 0, 0))
    c.key(change.WAX[0] + 4, 'smooth', head=(-1, 0, 0), mask=(0, 0, 0), mask_at=(0, 0, 0), hat=(0, 0, 0), hat_at=(0, 0, 0))
    c.key(change.WAX[1], 'in', mask=(3, 9, -21), mask_at=(-0.034, -0.030, 0.010))
    c.key(change.WAX[1] + 5, 'out', mask=(3, 8, -18), mask_at=(-0.032, -0.033, 0.010), head=(3, 0, 7))
    # the left sleeve is held out from him
    c.key(12, 'smooth', handL=B['handL'], pointL=B['pointL'], palmL=B['palmL'], tieL=(1.0,), clavL=B['clavL'])
    c.key(28, 'smooth', handL=change.SLEEVE(28), pointL=change.ALONG, palmL=(-0.30, -0.93, -0.28), elbowL=(0.70, -0.55, -0.45), tieL=(0.0,), clavL=(0, 0, 9))
    c.key(seams, 'smooth', handL=change.SLEEVE(seams), pointL=change.ALONG, palmL=(-0.30, -0.93, -0.28), tieL=(0.0,))
    c.key(seams + 10, 'smooth', handL=(0.345, 0.900, 0.260), pointL=(0.2, -0.9, 0.4), tieL=(0.0,))
    c.key(change.STANDS[0], 'smooth', handL=(0.375, 0.775, 0.080), pointL=(0.1, -1.0, 0.1), palmL=(-0.9, 0, -0.4), clavL=(0, 0, 2))
    c.key(0, 'smooth', tieR=(1.0,))
    c.key(other, 'smooth', clavR=(0, 0, 2), handR=B['handR'], tieR=(0.0,))
    c.key(other + 13, 'smooth', handR=(-0.380, 0.780, 0.090), pointR=(-0.1, -1.0, 0.1), palmR=(0.9, 0, -0.4), clavR=(0, 0, -2))
    # what is folded under the coat comes against it, and through it
    c.key(change.RIBS[0], 'smooth', chest=(2, 0, 0), hips=(0.0, -0.028, 0.0), spine=(1, 0, 0))
    c.key(54, 'smooth', chest=(-3, 9, 5), spine=(-1, 3, 3), head=(6, -4, 9))
    c.key(63, 'smooth', chest=(-3, -9, -5), spine=(-1, -3, -3), head=(5, 5, 5))
    c.key(seams - 1, 'smooth', chest=(9, 0, 0), spine=(5, 0, 0), head=(9, 0, 4), hips=(0.0, -0.050, 0.010))
    c.key(seams + 3, 'out', chest=(-13, 0, 0), spine=(-6, 0, 0), head=(-6, 0, 2), hips=(0.0, -0.020, -0.020))
    c.key(other, 'smooth', chest=(-2, 0, 0), spine=(-1, 0, 0), head=(0, 0, 0), hips=(0.0, -0.025, 0.0))
    # he goes, and it is pulled after him, comes back, and stands
    c.key(change.OUT[0] + 8, 'smooth', chest=(13, 0, 2), spine=(8, 0, 0), hips=(0.0, -0.040, 0.055), hips_rot=(4, 0, 0))
    c.key(change.STANDS[0] + 5, 'out', chest=(-6, 3, -2), spine=(-3, 0, 0), hips=(0.0, -0.030, -0.030), hips_rot=(-2, 0, 0))
    c.key(change.FALLS[0], 'smooth', chest=(3, -2, 2), spine=(1, 0, 0), hips=(0.004, -0.034, 0.004), hips_rot=(0, 0, 0))
    heap(c, *change.FALLS, at=(0.0, -0.06))
    Feet(c, B, life.META).step('L', 9, 18, FEET['L'] + np.array([-0.012, 0.0, -0.020]), yaw=6.0, lift=0.04)
    puts(c, 'R', KEY, change.KEY_TIP, change.KEY_WAY, (1.0, 0.1, 0.0), lambda f: 0.0, lambda f: smooth(3, 18, f) * (1.0 - smooth(other, other + 8, f)))

    last = c.at(other - 1e-3)  # (where the right mitten is when it is let go of)
    held_at, held_so = last.v('handR'), turned(rig_.FRAMES['R'], 'R', last.v('pointR'), last.v('palmR'))

    def goes_on(f, ch):
        buzz = smooth(6, 40, f) * (1.0 - smooth(seams, seams + 4, f))
        s = shivers(f, 6, seams, 2.7)
        ch.add('chest', (0.9 * s, 0.0, 0.5 * s)).add('hat_at', (0.0, 0.004 * abs(s), 0.0)).add('mufL', (4.0 * s, 0.0, 0.0)).add('mufR', (-4.0 * s, 0.0, 0.0))
        ch['sway'] = np.array([1.2 * smooth(0, 10, f) + 3.2 * buzz + 2.0 * bump(f, seams, seams + 20), f / 46.0])
        for h, sign, beats in (('L', 1.0, ((52, 9, 0.7), (69, 7, 1.0), (seams + 3, 6, 1.1))), ('R', -1.0, ((60, 9, 0.8), (70, 6, 0.9), (seams + 4, 7, 1.1)))):
            much = twitch(f, *beats)
            ch.add('rib' + h + '_at', (sign * 0.115 * much, 0.018 * much, 0.050 * much))
        ch['size_clawL'] = np.array([life.HID if f <= m else 1e-3])
        ch['size_clawR'] = np.array([life.HID if f <= other else 1e-3])
        ch['size_key'] = np.array([1.0 if f <= other else 1e-3])
        ch['size_skull'] = np.array([1.0 if f <= change.SNOUT[0] + 4 else 1e-3])
        flat = turned(rig_.FRAMES['L'], 'L', change.ALONG, (-0.30, -0.93, -0.28))
        ch['handL_w'] = drops(f, m, m + 25, change.SLEEVE(m), (0.470, 0.032, 0.430), flat, lying('L', (0.55, 0.0, 0.83), (0.0, -1.0, 0.0)))
        ch['handR_w'] = drops(f, other, other + 26, held_at, (-0.560, 0.032, 0.300), held_so, lying('R', (-0.30, 0.0, 0.95), (0.0, 1.0, 0.0)))
        # the mask is pushed off from under, and the hat goes back off what is no longer a head
        push = smooth(*change.SNOUT, f) * (1.0 - smooth(change.MASK[0], change.MASK[0] + 1, f))
        ch.add('mask_at', (-0.012 * push, 0.050 * push, 0.085 * push)).add('mask', (-34.0 * push, 0.0, -6.0 * push))
        ch.add('hat', (-20.0 * smooth(change.SNOUT[0] + 4, change.HAT[0], f), 0.0, 0.0)).add('hat_at', (0.0, 0.045 * push, -0.035 * push))
        ch['mask_w'] = drops(f, change.MASK[0], change.MASK[1], (-0.060, 1.665, 0.215), (-0.660, 0.062, 0.480), (-34, 8, -24), (-88, 28, 0))
        ch['hat_w'] = drops(f, change.HAT[0], change.HAT[1], (0.0, 1.735, -0.045), (0.300, 0.016, -0.470), (-20, 0, 0), (6, 148, -4))

    c.layer(goes_on)
    return c


def death(mod):
    """Felled before the wax is off him: he goes back into his clock, and it is only the clothes that fall."""
    n = 80
    c = clip('death', n)
    for k in (*BODY, *ARM_R, *ARM_L):
        c.key(0, 'smooth', **{k: B[k]})
    for f in (0, 33):
        c.key(f, 'smooth', tieL=(1.0,), tieR=(1.0,))
    c.key(6, 'out', hips=(0.02, -0.075, -0.070), hips_rot=(0, 8, 0), spine=(-7, 5, 3), chest=(-14, 9, 5), neck=(5, 0, 0), head=(13, -11, 9))
    c.key(8, 'out', handR=(-0.340, 1.140, 0.250), clavR=(0, 0, -9), handL=(0.420, 1.010, 0.180), pointL=(0.6, -0.4, 0.7), clavL=(0, 0, 12))
    c.key(17, 'smooth', hips=(-0.02, -0.120, -0.200), hips_rot=(0, -5, 0), spine=(9, -3, -2), chest=(15, -6, -3), neck=(4, 0, 0), head=(6, 8, -8))
    c.key(26, 'smooth', hips=(0.0, -0.045, -0.400), spine=(-2, 0, 0), chest=(-6, 0, 0), head=(-7, 0, 5), handR=(-0.240, 1.120, 0.130), handL=(0.300, 1.050, 0.130), pointL=(-0.2, 0.2, 0.95), palmL=(-0.4, -0.9, 0))
    c.key(33, 'smooth', hips=(0.0, -0.030, -0.420), chest=(3, 0, 1), spine=(1, 0, 0), head=(2, 0, 3))
    heap(c, 34, 66, at=(0.0, -0.42))
    f_ = Feet(c, B, life.META)
    f_.step('R', 3, 11, FEET['R'] + [-0.04, 0.0, -0.20], yaw=-20.0).step('L', 10, 19, FEET['L'] + [0.02, 0.0, -0.42], yaw=8.0).step('R', 18, 27, FEET['R'] + [0.0, 0.0, -0.40], yaw=-9.0)
    f_.step('R', 44, 63, FEET['R'] + [-0.03, 0.0, -0.24], yaw=-22.0, lift=0.0).step('L', 48, 66, FEET['L'] + [0.05, 0.0, -0.28], yaw=16.0, lift=0.0)  # (and the shoes slide out from under what sits down in them)

    def goes_on(f, ch):
        door = 118.0 * (smooth(13, 25, f) - smooth(50, 72, f)) - 5.0 * bump(f, 72, 77)
        stands(ch, f, BEHIND + [0.0, 0.0, -0.06], 0.0, opens=(3, 13), door=max(0.0, door), turned=goes(f, 0.0))
        gone = f > 34
        for k in ('size_clawL', 'size_clawR'):
            ch[k] = np.array([1e-3 if gone else life.HID])
        ch['size_key'] = ch['size_skull'] = np.array([1e-3 if gone else 1.0])
        ch['sway'] = np.array([1.2 * smooth(0, 8, f) + 3.0 * bump(f, 2, 40), f / 40.0])
        for s, at, to, way in (('R', 36, (-0.36, 0.032, -0.02), (-0.5, 0.0, 0.86)), ('L', 38, (0.40, 0.032, -0.10), (0.7, 0.0, 0.7))):
            ch[f'hand{s}_w'] = drops(f, at, at + 24, (-0.24 if s == 'R' else 0.30, 1.05, -0.16), to, lying(s, (0.1, -0.7, 0.7), (0.0, -0.7, -0.7)), lying(s, way, (0.0, -1.0, 0.0)))
        ch['mask_w'] = drops(f, 38, 68, (0.0, 1.62, -0.28), (0.10, 0.062, 0.16), (10, 0, -6), (-88, -24, 0))
        ch['hat_w'] = drops(f, 40, 71, (0.0, 1.62, -0.40), (-0.42, 0.016, -0.52), (8, 0, 0), (6, 110, 4))
        ch.add('mask', (0.0, 0.0, -9.0 * smooth(6, 20, f)))
        life.stirs(ch, f / 60.0, smooth(0, 6, f) * (1.0 - smooth(20, 34, f)), 2, 1.0)
    c.layer(goes_on)
    return c.mark(gone=34, shut=72)


# -- how he is met ----------------------------------------------------------------------------------------------------------------------------------

BACK = 1.30  # how much further off he stands at first
FIRST, SECOND = (83, 90), (203, 212)  # the frames the two flashes hide (data/cutscenesDeep.ts: 1.4 to 1.6 and 3.4 to 3.65 seconds, the clip begun at 0.1)
NAMED = 324


def arrive(mod):
    """A man with his back to you, before the tall clocks. The light goes, and he is turned round; it goes again, and he is nearer. The wax has slipped a
    little, and he puts it straight, with a hand that does not close. Then the key is held up for you to see."""
    n = 480
    c = clip('arrive', n)
    for k in (*BODY, *ARM_R, *ARM_L):
        c.key(0, 'smooth', **{k: B[k]})
        c.key(n, 'smooth', **{k: B[k]})
    c.key(0, 'linear', root_rot=(0, 0, 0), root=(0, 0, 0), mask=(0, 0, 0), mask_at=(0, 0, 0))
    c.key(6, 'linear', root_rot=(0, 180, 0), root=(0, 0, -BACK))
    c.key(FIRST[0], 'linear', root_rot=(0, 180, 0), root=(0, 0, -BACK))
    c.key(FIRST[1], 'linear', root_rot=(0, 360, 0), root=(0, 0, -BACK))
    c.key(SECOND[0], 'linear', root=(0, 0, -BACK))
    c.key(SECOND[1], 'linear', root=(0, 0, 0))
    c.key(n, 'linear', root_rot=(0, 360, 0), root=(0, 0, 0))
    # his back: a shoulder that changes places with the other
    c.key(26, 'smooth', clavL=(0, 0, 10), clavR=(0, 0, 6), chest=(3, 0, 5), head=(-2, 0, -3))
    c.key(44, 'smooth', clavL=(0, 0, 10), clavR=(0, 0, 6), chest=(3, 0, 5), head=(-3, 5, -3))
    c.key(56, 'smooth', clavL=(0, 0, -5), clavR=(0, 0, -11), chest=(3, 0, -5), head=(-4, 10, 4))
    c.key(80, 'smooth', clavL=(0, 0, -5), clavR=(0, 0, -11), chest=(3, 0, -4), head=(-4, 14, 5))
    c.key(FIRST[1], 'linear', chest=(5, 0, -4), head=(-3, 0, 6), clavL=(0, 0, 4), clavR=(0, 0, 0))
    c.key(130, 'smooth', chest=(4, 0, -2), head=(-4, 0, 8))
    c.key(150, 'smooth', head=(-5, 0, -10), neck=(3, 0, -4))
    c.key(SECOND[0], 'smooth', head=(-5, 0, -11), chest=(4, 0, -1))
    # nearer, and the wax has slipped
    c.key(SECOND[0], 'linear', mask=(0, 0, 0), mask_at=(0, 0, 0))
    c.key(SECOND[1], 'linear', mask=(2, 5, -12), mask_at=(-0.018, -0.018, 0.006), head=(-6, 0, 3), hips=(0.0, -0.034, 0.020), chest=(8, 0, 2))
    c.key(236, 'smooth', head=(-7, 0, 5), handL=B['handL'], pointL=B['pointL'], palmL=B['palmL'], elbowL=B['elbowL'], clavL=B['clavL'], mask=(2, 5, -12))
    c.key(258, 'smooth', handL=(0.150, 1.420, 0.250), pointL=(-0.55, 0.80, -0.05), palmL=(-0.35, -0.10, -0.93), elbowL=(0.85, -0.45, 0.10), clavL=(0, -4, 8), mittL=(16, 0, 0), head=(-4, 5, 4), mask=(2, 5, -12), mask_at=(-0.018, -0.018, 0.006))
    c.key(270, 'smooth', handL=(0.118, 1.432, 0.238), mask=(1, 2, 3), mask_at=(0.004, 0.002, 0.002), head=(-4, 9, -5))
    c.key(277, 'smooth', handL=(0.122, 1.420, 0.242), mask=(0, 0, 0), mask_at=(0, 0, 0), head=(-5, 5, -2))
    c.key(306, 'smooth', handL=B['handL'], pointL=B['pointL'], palmL=B['palmL'], elbowL=B['elbowL'], clavL=B['clavL'], mittL=(0, 0, 0), head=(-5, -2, -1))
    c.key(NAMED - 26, 'smooth', chest=(4, 0, 1), hips=(0.0, -0.030, 0.0))
    c.key(NAMED, 'smooth', chest=(0, -4, 2), hips=(0.0, -0.022, 0.010), head=(-8, 3, 7), clavR=(0, 4, -8))
    c.key(420, 'smooth', chest=(1, -3, 2), head=(-7, 2, 8), clavR=(0, 4, -7), hips=(0.0, -0.024, 0.008))
    tip = path((NAMED - 26, (-0.20, 1.24, 0.52)), (NAMED, (-0.335, 1.660, 0.430), 'smooth'), (360, (-0.335, 1.672, 0.420), 'smooth'), (420, (-0.340, 1.655, 0.430), 'smooth'), (456, (-0.19, 1.25, 0.53), 'smooth'))
    way = path((NAMED - 26, (0.1, 0.5, 0.86)), (NAMED, (0.16, 0.97, 0.18), 'smooth'), (420, (0.12, 0.98, 0.16), 'smooth'), (456, (0.1, 0.45, 0.88), 'smooth'))
    puts(c, 'R', KEY, tip, way, (0.8, 0.0, -0.6), path((NAMED - 26, 0), (NAMED + 8, 0, 'smooth'), (NAMED + 40, 64, 'smooth'), (400, 40, 'smooth'), (440, 0, 'smooth')), lambda f: held(f, NAMED - 24, NAMED - 4, 424, 456))

    def goes_on(f, ch):
        e = eased(f, n, 12.0)
        life.breathes(ch, f / 150.0, 3, e, 0.4)
        life.stirs(ch, f / 150.0, 0.9 * e, 2, 0.7)
        ch['sway'] = np.array([2.0 * e, f / 150.0])
        ch.add('head', (0.0, 0.0, 1.2 * e * wander(f / 240.0, 3, 0.9)))
    c.layer(goes_on)
    trail(c, carried=False)
    return c.mark(snd_clock=4, snd_buzz=[48, SECOND[1] + 4], snd_wax=262, snd_key=NAMED + 16)


def husk(mod, whole):
    """The heap at the end of the change, held: what `phase` ends as (tools/creatures/seams.py). The game never plays it: by then he is the other."""
    from motion import channels
    end = channels(mod, whole, whole.frames)
    n = MOVES['stagger']['frames']
    c = clip('stagger@1', n)
    for f in (0, n):
        c.key(f, 'linear', **{k: np.array(v, float) for k, v in end.items()})
    return c


def clips(sk, mod):
    whole = phase(mod)
    return [death(mod), arrive(mod), whole, husk(mod, whole)]
