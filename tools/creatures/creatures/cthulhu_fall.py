"""
What is done to Cthulhu, and what he does but once (docs/creature_models/cthulhu.md): struck from each side, knocked off his feet, come out
through the door he was shut behind, brought to two thirds of his life and to one, burst by the *Alert*'s bows, and killed.

He comes as the tale has him, "slobberingly into sight": a claw laid on the edge of the stones, feelers feeling over it, the other claw, and
then the bulk hauled up between them, till it stands and looks. At two thirds a shudder goes down his back, the wings come unstuck from it
and open, and he leans over what comes out from between his feet. At one third the court founders and he goes down with it to the breast,
his claws dragging last. Under the ship's bows his head splits "like a mephitic bladder" and hangs open, and comes together again.
"""

from __future__ import annotations

from math import cos, exp, sin, tau

import numpy as np

import cthulhu_burst as petals
import cthulhu_fold as fold
import cthulhu_life as life
import cthulhu_limbs as parts
import cthulhu_pose as pose
from cthulhu_blows import air, keyed, lids
from cthulhu_clips import KNEES
from cthulhu_keys import MIRROR, MOVES, Feet, begun, claws, held, ramp, smooth, trunk, wing


def rung(t, pace, over):
    """A blow's shock in flesh, `t` frames after it: once this way, and back, and less."""
    return sin(tau * t / pace) * exp(-t / over) if t > 0 else 0.0


# --- struck ---

def struck(name, away, bend, turn, lean, side):
    """A wound to a body so large: the skin jumps where it was struck, the heaps on that side go in and come out again, the head comes round."""
    n = 30
    c = begun(name, n, 0)
    keyed(c, [(7, 'smooth', trunk(0, away, bend, turn, lean, (0.6 * bend, 0.8 * turn, 0.0), (0.8 * bend, 1.4 * turn, 0.0))), (17, 'smooth', trunk(0, -0.4 * np.asarray(away), -0.4 * bend, -0.3 * turn, -0.4 * lean)),
              (5, 'smooth', lids(0.85)), (13, 'smooth', lids(0.6)), (24, 'smooth', lids(pose.LIDS))])

    def layer(f, ch):
        fade = 1.0 - ramp(f, 16, n)
        for b in life.HEAPS:
            near = 1.0 if not side else 0.5 + 0.5 * side * (1.0 if b.endswith('L') else -1.0 if b.endswith('R') else 0.0)
            ch.add(b + '_off', 0.55 * fade * (0.3 + 0.7 * near) * rung(f, 13.0, 9.0) * np.array([-0.8 * side, 0.3, 0.0 if side else -np.sign(bend)]))
        ch.add('feel', (7.0 * fade * rung(f, 17.0, 12.0), 5.0 * fade * side * rung(f, 15.0, 12.0)))
        for s in 'LR':
            ch.add('curl' + s, (16.0 * fade * bump01(f, 8.0),))
            ch.add(f'wing{s}_cup', (0.0, 6.0 * fade * rung(f, 14.0, 10.0)))
    c.layer(layer)
    return Feet(c).planted()


def bump01(f, at):
    return float(smooth(f / at) * exp(-max(0.0, f - at) / 8.0))


def hurts():
    """From before him, behind, his left and his right (a flinch is laid over whatever he does, in every phase: models/modelPlayer.ts)."""
    return [struck('hurt_front', (0.0, -0.25, -0.55), -5.0, 0.0, 0.0, 0), struck('hurt_back', (0.0, -0.25, 0.50), 6.0, 0.0, 0.0, 0),
            struck('hurt_left', (-0.55, -0.20, 0.0), 1.5, 5.0, -4.0, 1), struck('hurt_right', (0.55, -0.20, 0.0), 1.5, -5.0, 4.0, -1)]


def stagger(stage):
    """Knocked off his balance: he goes back on his heels, his head thrown up and round, and comes down on a claw."""
    n = MOVES['stagger']['frames']
    c = begun('stagger', n, stage)
    low = {**claws('L', 11.0, 11.0, pitch=10.0, yaw=16.0, curl=2.0)}
    keyed(c, [
        (9, 'smooth', {**trunk(stage, (-0.9, -0.8, -1.5), -9.0, 8.0, 6.0, (-8.0, 7.0, 0.0), (-12.0, 12.0, 6.0)), **air('L', stage, 13.0, 13.0, 4.0, (0.60, -0.20, 0.75), (-0.20, -0.90, 0.0), -8.0, 6.0),
                       **air('R', stage, 14.5, 13.5, 1.0, (0.70, -0.35, 0.60), (-0.45, -0.70, 0.40), -6.0, 5.0)}),
        (21, 'smooth', {**trunk(stage, (0.4, -4.4, 1.2), 34.0, -4.0, -4.0, (-4.0, -4.0, 0.0), (-6.0, -6.0, -3.0)), **low, **air('R', stage, 11.5, 9.0, 8.0, (0.30, -0.80, 0.50), (-0.60, -0.60, 0.40), 6.0)}),
        (25, 'smooth', {**trunk(stage, (0.4, -4.2, 1.1), 33.0, -3.0, -4.0, (-4.0, -3.0, 0.0), (-6.0, -5.0, -2.0)), **low}),
        (6, 'smooth', lids(0.8)), (20, 'smooth', lids(0.5)), (10, 'smooth', {'feel': (20.0, 14.0)}), (22, 'smooth', {'feel': (-10.0, -6.0)}),
        (9, 'smooth', wing(pose.WINGS[stage], fold.OPEN, 0.25, at=(-0.4, 0.4, 0.0))), (22, 'smooth', wing(pose.WINGS[stage], cup=(5.0, 5.0))),
    ])
    Feet(c).planted()
    life.quake(c, 20, 0.7, over=10.0)
    c.mark(snd_heave=[2], snd_paw=[20])
    return life.lay(c, 0.0, 0.0, 0.6, 0.0, blink=False)


# --- come ---

UNDER = 46.0  # metres he starts below the stones


def arrive():
    """He comes up through the door (cutscenesBoss.ts `cthulhu`): the frames of his scene from its first."""
    n = 480
    c = begun('arrive', n, 0)
    edge = lambda s, high, pitch=24.0, x=10.4, z=13.2: claws(s, x, z, pitch=pitch, yaw=14.0, curl=6.0, spread=4.0, high=high)  # noqa: E731
    over = lambda s, y, z=12.4: held(s, (9.4, y, z), (0.05, 0.92, -0.10), (0.0, -0.10, 0.99), 14.0, 5.0)  # noqa: E731  (a claw coming up over the edge, its palm to it)
    at = lambda y, z, bend, turn, lean, neck, head: {**trunk(0, (0.0, 0.0, z), bend, turn, lean, neck, head), 'hips': (-0.10 * turn, y, z)}  # noqa: E731
    sunk = {k: np.asarray(c.base[k], float) - [0.0, UNDER, 0.0] for k in ('hips', 'handL', 'handR')}  # (as he is carried, all of it that far under the stones: what a clip begins from)
    keyed(c, [
        (0, 'smooth', sunk), (24, 'smooth', {**at(-UNDER, -4.0, 20.0, 0.0, 0.0, (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)), **over('L', -17.0), **over('R', -20.0, 8.0)}),
        (70, 'linear', {**at(-39.0, -3.4, 24.0, 0.0, 0.0, (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)), **over('L', -15.0), **over('R', -19.5, 8.0)}),
        (112, 'smooth', over('R', -17.2, 7.4)), (128, 'smooth', over('R', -13.2, 8.8)), (138, 'smooth', over('R', -11.4, 10.0)), (114, 'linear', over('L', -4.0)), (134, 'smooth', over('L', 7.6)), (150, 'in', edge('L', 0.0)), (156, 'smooth', edge('L', 0.0, 16.0)),
        (138, 'smooth', at(-25.4, -2.6, 26.0, 8.0, 4.0, (0.0, 0.0, 0.0), (0.0, 0.0, 0.0))),
        (152, 'smooth', over('R', -9.0)), (178, 'smooth', over('R', 8.4)), (196, 'in', edge('R', 0.0)), (202, 'smooth', edge('R', 0.0, 16.0)),
        (180, 'smooth', at(-22.5, -2.4, 30.0, 6.0, 5.0, (-6.0, 0.0, 0.0), (-8.0, 0.0, 0.0))),
        (212, 'smooth', at(-20.8, -1.6, 36.0, -4.0, -4.0, (-6.0, 0.0, 0.0), (-8.0, 0.0, 0.0))),
        (250, 'smooth', at(-12.4, 0.0, 46.0, 7.0, 6.0, (-8.0, 4.0, 0.0), (-12.0, 6.0, 0.0))),
        (270, 'smooth', at(-11.6, -0.6, 48.0, 5.0, 4.0, (-8.0, 2.0, 0.0), (-12.0, 3.0, 0.0))),
        (310, 'smooth', at(-4.0, -0.6, 52.0, -7.0, -5.0, (-6.0, -4.0, 0.0), (-10.0, -6.0, 0.0))),
        (333, 'smooth', at(-4.2, 0.4, 45.0, -5.0, -3.0, (-6.0, -3.0, 0.0), (-10.0, -5.0, 0.0))),
        (372, 'smooth', at(-0.4, -0.6, 8.0, 2.0, 1.0, (-6.0, 2.0, 0.0), (-10.0, 3.0, 0.0))),
        (402, 'smooth', at(0.5, -0.8, -7.0, 0.0, 0.0, (-8.0, 0.0, 0.0), (-10.0, 0.0, 0.0))),
        (432, 'smooth', at(0.3, -0.4, -5.0, 0.0, 0.0, (-4.0, 0.0, 0.0), (-2.0, 0.0, 0.0))),
        (24, 'smooth', KNEES), (335, 'smooth', KNEES), (380, 'smooth', {k: c.base[k] for k in KNEES}),
        (300, 'smooth', edge('L', 0.0, 12.0)), (326, 'smooth', edge('R', 0.0, 12.0)),
        (365, 'smooth', {**air('L', 0, 13.0, 9.0, 6.0, (0.35, -0.80, 0.45), (-0.80, -0.50, 0.0), 10.0), **air('R', 0, 13.0, 9.0, 6.0, (0.35, -0.80, 0.45), (-0.80, -0.50, 0.0), 10.0)}),
        (407, 'smooth', {**air('L', 0, 14.0, 11.5, 5.0, (0.45, -0.72, 0.52), (-0.70, -0.60, 0.30), -8.0, 6.0), **air('R', 0, 14.0, 11.5, 5.0, (0.45, -0.72, 0.52), (-0.70, -0.60, 0.30), -8.0, 6.0)}),
        (24, 'smooth', lids(1.0)), (232, 'linear', lids(1.0)), (247, 'smooth', lids(0.5)), (270, 'smooth', lids(0.4)), (381, 'smooth', lids(0.3)), (404, 'smooth', lids(-0.05)), (432, 'smooth', lids(0.05)),
        (24, 'smooth', {'feel': (0.0, 0.0), 'feel_out': (0.10,), 'feel_curl': (1.4,)}), (0, 'linear', {'feel_low': (UNDER,)}), (196, 'linear', {'feel_low': (UNDER,)}), (214, 'smooth', {'feel_low': (7.0,)}), (256, 'smooth', {'feel_low': (0.0,)}),
        (150, 'smooth', {'feel_throw': (0.0,)}), (192, 'smooth', {'feel_throw': (1.0,), 'feel_curl': (1.8,)}), (222, 'smooth', {'feel_throw': (1.0,)}), (262, 'smooth', {'feel_throw': (0.0,)}), (242, 'smooth', {'feel': (20.0, 0.0), 'feel_out': (0.20,), 'feel_curl': (1.2,)}),
        (350, 'smooth', {'feel': (0.0, 0.0), 'feel_out': (0.08,), 'feel_curl': (1.0,)}), (412, 'smooth', {'feel': (10.0, 0.0), 'feel_out': (0.24,), 'feel_curl': (1.6,)}),
    ])
    # the feelers come up over the edge before the face does, reaching straight up from under it, and then lie along the stones and feel about
    for f, tilt in ((150, (60, 80, 84)), (190, (76, 84, 40)), (212, (52, 24, -14)), (232, (16, -8, -20)), (262, (-10, -14, -12))):
        c.key(f, 'smooth', feel_tilt=tilt, feel_yaw=(0.0, 0.0, 0.0))
    groping = {a: 176.0 + 30.0 * ((0.618 * i) % 1.0) for i, a in enumerate(parts.NAMES)}

    def layer(f, ch):
        for i, a in enumerate(parts.NAMES):
            k = ramp(f, groping[a], groping[a] + 30.0) * (1.0 - ramp(f, 242, 300))
            ch.add(a, (18.0 * k * sin(tau * f / 71.0 + 1.9 * i), 26.0 * k * sin(tau * f / 83.0 + 1.3 * i), 0.5 * k * sin(tau * f / 57.0 + i)))
        up = smooth((float(ch.v('hips')[1]) + 16.0) / 14.0)  # (his feet are under him, and find the stones as he comes)
        for s in 'LR':
            m = MIRROR[s][0]
            deep = min(0.0, float(ch.v('hips')[1]) + 3.0 * ramp(f, 0, 24)) * (1.0 - up)
            ch['foot' + s] = ch.v('foot' + s) + [0.0, deep, 0.0]
            ch['foot' + s + '_rot'] = np.array([16.0 * (1.0 - up) * ramp(f, 0, 24), 0.0, 0.0])
            ch.add(f'wing{s}_cup', (0.0, 4.0 * ramp(f, 280, 306) * (1.0 - ramp(f, 416, 460)) * sin(tau * f / 60.0 + 0.4 * m)))
    c.layer(layer)
    for at_, size in ((150, 0.5), (196, 0.6), (310, 0.5)):
        life.quake(c, at_, size)
    # (`rises`: he comes up out of the ground of himself; `whole`: all of it is the act's, once this many frames are gone: modelPlayer.ts)
    c.mark(rises=[0], whole=[24], snd_slop=[104, 164, 216, 278, 344], snd_paw=[150, 196], snd_drag=[204, 300], snd_heave=[240, 372])
    life.lay(c, 0.7, 0.6, 1.0, 0.3, blink=False)
    return c


# --- two thirds of his life, and one ---

CALLED = 176  # the frame the two are let go from between his feet (data/entities/greatOldOnes.ts `calls`)


def phase():
    """Two thirds gone: he draws himself in, a shudder goes down his back; the wings part from it with the flesh that held them, stand up
    folded, and are opened finger by finger while he rises to his height; and he leans over, and two of his own come out from under him."""
    n = 228
    c = begun('phase', n, 0)
    keyed(c, [
        (30, 'smooth', KNEES), (80, 'smooth', KNEES), (122, 'smooth', {k: c.base[k] for k in KNEES}),
        (34, 'smooth', {**trunk(0, (0.0, -4.4, -1.6), 42.0, 0.0, 0.0, (2.0, 0.0, 0.0), (6.0, 0.0, 0.0)), **claws('L', 10.4, 12.4, pitch=11.0, yaw=14.0, curl=3.0), **claws('R', 10.4, 12.4, pitch=11.0, yaw=14.0, curl=3.0)}),
        (64, 'smooth', {**trunk(0, (0.0, -5.0, -2.2), 48.0, 0.0, 0.0, (4.0, 0.0, 0.0), (8.0, 0.0, 0.0)), **claws('L', 10.4, 12.4, pitch=10.0, yaw=14.0, curl=5.0), **claws('R', 10.4, 12.4, pitch=10.0, yaw=14.0, curl=5.0)}),
        (122, 'smooth', {**trunk(0, (0.0, 0.7, -1.2), -9.0, 0.0, 0.0, (-8.0, 0.0, 0.0), (-14.0, 0.0, 0.0)), **air('L', 0, 14.0, 12.9, 3.4, (0.50, -0.70, 0.50), (-0.65, -0.60, 0.40), -8.0, 7.0), **air('R', 0, 14.0, 12.9, 3.4, (0.50, -0.70, 0.50), (-0.65, -0.60, 0.40), -8.0, 7.0)}),
        (144, 'smooth', trunk(0, (0.0, 0.6, -1.0), -8.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-10.0, 0.0, 0.0))),
        (174, 'smooth', {**trunk(0, (0.0, -1.6, 0.4), 20.0, 0.0, 0.0, (6.0, 0.0, 0.0), (12.0, 0.0, 0.0)), **air('L', 0, 14.2, 10.0, 5.6, (0.40, -0.80, 0.45), (-0.75, -0.55, 0.20), 2.0, 5.0), **air('R', 0, 14.2, 10.0, 5.6, (0.40, -0.80, 0.45), (-0.75, -0.55, 0.20), 2.0, 5.0)}),
        (196, 'smooth', trunk(0, (0.0, -1.8, 0.4), 21.0, 0.0, 0.0, (6.0, 0.0, 0.0), (13.0, 0.0, 0.0))),
        (30, 'smooth', lids(0.7)), (70, 'smooth', lids(0.9)), (112, 'smooth', lids(0.0)), (150, 'smooth', lids(0.02)), (196, 'smooth', lids(0.2)),
        (34, 'smooth', {'feel': (-6.0, 0.0), 'feel_out': (0.02,), 'feel_curl': (1.6,)}), (120, 'smooth', {'feel': (12.0, 0.0), 'feel_out': (0.34,), 'feel_curl': (1.7,)}), (180, 'smooth', {'feel': (4.0, 0.0), 'feel_out': (0.10,), 'feel_curl': (1.0,)}),
    ])
    # the wings: stuck, torn loose and drawn up folded; let out finger by finger; full; and carried half open after
    loose = {'at': (5.0, 8.0, -4.6), 'pole': (0.60, -0.60, -0.55), 'turn': (0.0, 34.0, 4.0), 'fan': (1.0, 64.0, 11.0), 'bend': (6.0, 9.0), 'cup': (0.0, 0.0)}
    c.key(0, **wing(fold.FOLDED)).key(52, 'smooth', **wing(fold.FOLDED, at=(-0.2, -0.3, 0.2))).key(82, 'smooth', **wing(loose)).key(92, 'smooth', **wing(loose, fold.OPEN, 0.16, fan=(0.05, 0.0, 0.0)))
    c.key(122, 'smooth', **wing(fold.OPEN, at=(-0.8, 0.6, -1.4), cup=(-6.0, -4.0))).key(136, 'smooth', **wing(fold.OPEN, at=(-0.9, 0.2, -1.0), cup=(2.0, 3.0))).key(152, 'smooth', **wing(fold.OPEN, at=(-0.9, 0.2, -1.0)))
    c.key(212, 'smooth', **wing(fold.HALF)).key(n, 'smooth', **wing(fold.HALF))
    for s, late in (('L', 0.0), ('R', 5.0)):  # (each its own time)
        for name in [k for k in c.keys if k.startswith('wing' + s)]:
            c.keys[name] = [(f + (late if 40 < f < 200 else 0.0), v, e) for f, v, e in c.keys[name]]

    def layer(f, ch):
        strain = ramp(f, 26, 60) * (1.0 - ramp(f, 84, 104))
        for i, b in enumerate(('chest', 'spine2', 'spine1', 'hips_rot')):  # down his back
            ch.add(b, (0.9 * strain * sin(tau * f / 7.0 - 1.1 * i), 0.0, 1.5 * strain * sin(tau * f / 6.0 - 1.1 * i)))
        for i, b in enumerate(('mantle2', 'flankL', 'flankR', 'rump', 'sag')):
            ch.add(b + '_off', 0.30 * strain * np.array([sin(tau * f / 6.0 - 1.1 * i), 0.4 * sin(tau * f / 5.0 - 0.9 * i), 0.0]))
        for s in 'LR':
            ch.add(f'wing{s}_cup', (0.0, 6.0 * ramp(f, 60, 74) * (1.0 - ramp(f, 96, 118)) * sin(tau * f / 8.0)))
        ch['morph_swell'] = np.array([0.5 * ramp(f, 92, 122) * (1.0 - ramp(f, 140, 176))])
    c.layer(layer)
    feet = Feet(c)
    feet.step('R', 92, 118, (1.6, 0.0), 1.5, 8.0).step('L', 100, 128, (1.6, 0.4), 1.5, 8.0)  # (set wider, for what is to come out between them)
    feet.step('R', 198, 214, (0.0, 0.0), 0.7).step('L', 206, 224, (0.0, 0.0), 0.7).planted()
    life.quake(c, 118, 0.4)
    life.quake(c, 128, 0.4)
    c.mark(whole=[40], swap=[150], snd_strain=[28], snd_peel=[60, 72], snd_wings=[96], snd_fill=[120], snd_slop=[CALLED - 6])
    return life.lay(c, 0.4, 0.5, 0.9, 0.0, blink=False)


def founder():
    """One third left: the stones go from under him. He drops, catches at them, and goes down through them to the breast, his claws dragging last
    through what they had hold of; and heaves himself up on them again, his wings held up off the water."""
    n = 198
    c = begun('phase@2', n, 1, plain=True)
    after = pose.base(2)
    low = lambda y, z, bend, turn, lean, neck, head: {**trunk(0, (0.0, 0.0, z), bend, turn, lean, neck, head), 'hips': (0.10 * turn, y, z)}  # noqa: E731
    turning = [k for k in after if not k.startswith(('wing', 'scale_'))]
    c.key(0, **{k: c.base[k] for k in turning}).key(n, **{k: after[k] for k in turning})
    grip = lambda s, x, z, high=0.0, pitch=22.0: claws(s, x, z, pitch=pitch, yaw=14.0, curl=10.0, spread=6.0, high=high)  # noqa: E731
    keyed(c, [
        (16, 'smooth', {**low(-1.2, -0.4, 6.0, 8.0, 7.0, (-6.0, 6.0, 0.0), (-8.0, 10.0, 4.0)), **air('L', 1, 15.0, 15.0, 5.0, (0.75, 0.10, 0.62), (0.0, -0.98, 0.10), -8.0, 7.0), **air('R', 1, 13.5, 11.0, 6.5, (0.45, -0.55, 0.70), (-0.20, -0.80, -0.50), -4.0, 6.0)}),
        (40, 'in', {**low(-6.6, 0.4, 24.0, -6.0, -8.0, (-6.0, -4.0, 0.0), (-10.0, -8.0, -4.0)), **grip('R', 11.6, 14.8)}),
        (54, 'smooth', {**low(-7.0, 0.5, 26.0, -6.0, -8.0, (-6.0, -4.0, 0.0), (-10.0, -8.0, -4.0)), **grip('L', 12.0, 16.4)}),
        (74, 'smooth', low(-7.8, 0.4, 28.0, 3.0, 3.0, (-6.0, 2.0, 0.0), (-10.0, 4.0, 0.0))),
        (112, 'in', {**low(-15.6, 0.2, 26.0, 2.0, 2.0, (-8.0, 0.0, 0.0), (-16.0, 0.0, 0.0)), **grip('L', 11.4, 13.4, -0.5), **grip('R', 11.0, 12.6, -0.5)}),
        (124, 'out', {**low(-17.4, 0.1, 30.0, 0.0, 0.0, (-8.0, 0.0, 0.0), (-16.0, 0.0, 0.0)), **grip('L', 10.8, 11.6, -0.7), **grip('R', 10.6, 11.2, -0.7)}),
        (70, 'smooth', {**grip('L', 12.0, 16.4), **grip('R', 11.6, 14.8)}),
        (160, 'smooth', {**low(-pose.SUNK + 0.8, 0.0, 6.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-10.0, 0.0, 0.0)), **claws('L', 10.4, 11.0, pitch=13.0, yaw=10.0, curl=4.0), **claws('R', 10.4, 11.0, pitch=13.0, yaw=10.0, curl=4.0)}),
        (14, 'smooth', lids(-0.05)), (112, 'smooth', lids(0.1)), (126, 'smooth', lids(0.9)), (150, 'smooth', lids(0.0)), (172, 'smooth', lids(0.05)),
        (16, 'smooth', {'feel': (22.0, 12.0), 'feel_out': (0.24,)}), (46, 'smooth', {'feel': (-8.0, -10.0), 'feel_out': (0.12,)}), (112, 'smooth', {'feel': (4.0, 0.0), 'feel_out': (0.50,)}), (150, 'smooth', {'feel': (4.0, 0.0), 'feel_out': (0.30,)}),
    ])
    c.key(0, **wing(fold.HALF)).key(18, 'smooth', **wing(fold.HALF, fold.OPEN, 0.7, at=(-0.4, 1.2, 0.0), cup=(-6.0, -4.0))).key(46, 'smooth', **wing(fold.HALF, fold.OPEN, 0.3, cup=(6.0, 5.0)))
    c.key(76, 'smooth', **wing(fold.HALF, fold.OPEN, 0.5, at=(-0.4, 0.8, 0.0))).key(114, 'smooth', **wing(fold.HALF, fold.OPEN, 0.8, at=(-0.9, 1.6, 0.0), cup=(-12.0, -8.0))).key(130, 'smooth', **wing(fold.SUNKEN, fold.OPEN, 0.4, at=(-0.4, 0.4, 0.0), cup=(6.0, 5.0)))
    c.key(168, 'smooth', **wing(fold.SUNKEN, at=(0.0, 0.3, 0.0))).key(n, 'smooth', **wing(fold.SUNKEN))
    feet = {s: np.asarray(c.base['foot' + s], float) for s in 'LR'}

    def layer(f, ch):
        for s, late in (('L', 6.0), ('R', 0.0)):  # (the ground his feet have goes down with him, a foot first and then the other)
            ch['foot' + s] = feet[s] + (np.asarray(after['foot' + s], float) - feet[s]) * ramp(f, 14.0 + late, 118.0 + late)
        shake = ramp(f, 4, 14) * (1.0 - ramp(f, 96, 120))
        ch.add('hips', (0.10 * shake * sin(tau * f / 7.0), 0.0, 0.08 * shake * cos(tau * f / 9.0)))
    c.layer(layer)
    for at_, size in ((40, 0.8), (54, 0.4), (118, 1.0)):
        life.quake(c, at_, size, up=0.5)
    c.mark(whole=[40], swap=[126], snd_founder=[6], snd_paw=[40, 54], snd_drag=[80, 96], snd_water=[112], snd_heave=[134])
    return life.lay(c, 0.4, 0.6, 1.1, 0.0, blink=False)


BURST = 150  # frames the ship's ram bursts him for (data/tuning.ts `CTHULHU.burst`)


# --- the ship, and the end ---

def burst():
    """The *Alert*'s bows (signatures/cthulhu.ts `burst`): his head goes back before them and splits, and what was in it goes up; the pieces hang
    out round the hole; and then they stir, and creep in again, and close, one over another, till he is whole."""
    n = BURST
    c = begun('burst', n, 2, plain=True)
    keyed(c, [
        (5, 'out', {**trunk(2, (0.0, -6.0, -2.4), -16.0, 3.0, -4.0, (-10.0, 0.0, 0.0), (-20.0, 0.0, 5.0)), **held('L', (14.5, 8.5, 5.0), (0.70, 0.35, 0.62), (0.05, -0.90, 0.43), -14.0, 8.0), **held('R', (15.0, 7.8, 4.0), (0.75, 0.20, 0.62), (0.05, -0.95, 0.30), -14.0, 8.0)}),
        (24, 'smooth', {**trunk(2, (0.4, -10.0, -1.8), 8.0, 8.0, -6.0, (0.0, 0.0, 0.0), (4.0, 0.0, 4.0)), **held('L', (14.0, 5.0, 6.5), (0.62, -0.25, 0.74), (0.0, -0.95, -0.30), 4.0, 5.0), **held('R', (14.0, 4.6, 5.5), (0.62, -0.30, 0.72), (0.0, -0.95, -0.30), 4.0, 5.0)}),
        (56, 'smooth', {**trunk(2, (0.5, -12.0, 0.4), 30.0, 9.0, -8.0, (8.0, 0.0, 0.0), (8.0, 0.0, 3.0)), **claws('L', 13.0, 11.0, pitch=8.0, yaw=26.0, curl=4.0), **claws('R', 13.0, 10.0, pitch=8.0, yaw=26.0, curl=4.0)}),
        (84, 'smooth', trunk(2, (0.3, -11.0, 0.4), 26.0, 5.0, -5.0, (6.0, 0.0, 0.0), (4.0, 0.0, 2.0))),
        (126, 'smooth', {**trunk(2, (0.0, -2.0, 0.0), 2.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-10.0, 0.0, 0.0)), **claws('L', 10.4, 11.2, pitch=12.0, yaw=10.0, curl=3.0), **claws('R', 10.4, 11.2, pitch=12.0, yaw=10.0, curl=3.0)}),
        (4, 'out', lids(1.0)), (106, 'linear', lids(1.0)), (128, 'smooth', lids(0.0)),
        (6, 'out', {'feel': (44.0, 0.0), 'feel_out': (0.80,), 'feel_curl': (0.4,)}), (30, 'smooth', {'feel': (-6.0, 0.0), 'feel_out': (0.12,), 'feel_curl': (0.3,)}), (100, 'smooth', {'feel': (0.0, 0.0), 'feel_out': (0.10,), 'feel_curl': (0.4,)}), (130, 'smooth', {'feel': (6.0, 0.0), 'feel_out': (0.18,), 'feel_curl': (1.5,)}),
        (8, 'out', wing(fold.SUNKEN, fold.OPEN, 0.6, at=(-0.8, 0.8, 0.0), cup=(8.0, 8.0))), (50, 'smooth', wing(fold.SUNKEN, at=(0.0, -1.4, 0.4), cup=(5.0, 5.0))), (130, 'smooth', wing(fold.SUNKEN)),
    ])
    c.key(0, morph_split=(0.0,)).key(3, 'in', morph_split=(0.0,)).key(9, 'out', morph_split=(1.0,)).key(62, 'smooth', morph_split=(1.0,)).key(118, 'smooth', morph_split=(0.0,)).key(n, 'smooth', morph_split=(0.0,))

    def layer(f, ch):
        ch['burst'] = np.zeros(1)
        for i in range(petals.COUNT):  # (flung back, and hung there; stirring; and in again, one after another)
            opened = float(np.interp(f - 2.0 - 0.4 * (i % 3), (0.0, 3.0, 7.0, 14.0, 30.0), (0.0, 0.7, 1.18, 0.92, 1.0)))
            back = 66.0 + 5.0 * ((3 * i) % petals.COUNT)
            closed = ramp(f, back, back + 34.0)
            k = opened * (1.0 - closed) + 0.07 * ramp(f, 40, 62) * (1.0 - closed) * sin(tau * f / 17.0 + 2.1 * i)
            size = smooth((f - 2.0) / 3.0) * (1.0 - ramp(f, back + 22.0, back + 40.0))
            ch[f'petal{i}'] = np.array([112.0 * k, 46.0 * k + 40.0 * closed * (1.0 - ramp(f, back + 20.0, back + 38.0))])
            ch[f'scale_petal{i}a'] = ch[f'scale_petal{i}b'] = np.array([pose.LEAST + (1.0 - pose.LEAST) * size])
    c.layer(layer)
    life.quake(c, 1, 1.2, 17.0, 30.0)
    c.mark(snd_burst=[2], snd_seethe=[20], snd_creep=[62, 86, 108])
    return life.lay(c, 0.2, 0.3, 0.5, 0.0, blink=False)


def death():
    """Killed, and only sunk: he goes back, his arms out to either side of him over the stones that are going down, and is drawn under looking at who did it."""
    n = MOVES['death']['frames']
    c = begun('death', n, 2, plain=True)
    c.key(0, **{k: c.base[k] for k in c.base if not k.startswith(('scale_', 'petal'))})
    keyed(c, [
        (14, 'smooth', {**trunk(2, (0.0, 4.0, -1.6), -12.0, 6.0, 5.0, (-10.0, 4.0, 0.0), (-16.0, 6.0, 4.0)), **held('L', (14.0, 9.5, 5.5), (0.62, 0.30, 0.72), (0.0, -0.92, 0.38), -10.0, 7.0), **held('R', (13.0, 7.0, 6.0), (0.55, -0.20, 0.80), (0.0, -0.97, -0.24), -6.0, 6.0)}),
        (40, 'smooth', {**trunk(2, (0.0, -10.0, 1.0), 26.0, -7.0, -6.0, (2.0, -4.0, 0.0), (4.0, -6.0, -3.0)), **claws('L', 14.0, 13.5, pitch=6.0, yaw=26.0, curl=0.0, spread=5.0), **claws('R', 13.4, 13.0, pitch=6.0, yaw=26.0, curl=0.0, spread=5.0)}),
        (n, 'smooth', {**trunk(2, (0.0, -22.0, 1.6), 44.0, -4.0, -8.0, (-4.0, -2.0, 0.0), (-14.0, -3.0, -3.0)), **claws('L', 14.6, 13.0, pitch=2.0, yaw=30.0, curl=-6.0, spread=7.0), **claws('R', 14.2, 12.4, pitch=2.0, yaw=30.0, curl=-6.0, spread=7.0)}),
        (12, 'smooth', lids(0.0)), (40, 'smooth', lids(0.45)), (n, 'smooth', lids(0.6)),
        (14, 'smooth', {'feel': (26.0, 6.0), 'feel_out': (0.34,)}), (44, 'smooth', {'feel': (-8.0, -4.0), 'feel_out': (0.24,)}), (n, 'smooth', {'feel': (0.0, 0.0), 'feel_out': (0.60,), 'feel_curl': (0.3,)}),
        (14, 'smooth', wing(fold.SUNKEN, fold.OPEN, 0.5, at=(-0.6, 0.6, 0.0))), (n, 'smooth', wing(fold.SUNKEN, fold.OPEN, 0.7, at=(0.0, -3.4, 0.6), cup=(6.0, 6.0))),
    ])
    life.quake(c, 40, 0.8)
    c.mark(snd_heave=[2], snd_paw=[40], snd_drag=[54])
    return life.lay(c, 0.4, 0.4, 0.6, 0.0, blink=False)


def clips():
    return hurts() + [stagger(stage) for stage in (0, 1, 2)] + [arrive(), phase(), founder(), burst(), death()]

