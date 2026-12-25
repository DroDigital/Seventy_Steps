"""
Ghatanothoa's blows (docs/creature_models/ghatanothoa.md; data/bossMovesDeep.ts), each on its move's frames, what strikes held inside the
game's hit sphere on every frame the simulation opens it (check.py). Its lids draw back from its three eyes one after another; the sixteen
tentacles lash out in turn round it, from behind by its right; it heaves the front of its mass up and lets it down; it drops its bulk
where it stands; it bears down till the rock runs. From half its life the four arms it has sunk through the floor are hauled up and rammed
down (what comes up under you is data/creatureFx.ts `RISEN_ARMS`), its trunk lifts and sounds, and it breaks the stones about it.

A body of its size is let fall, not thrown (docs/BOSS_WEIGHT.md): 4 m in 36 frames, 1.1 m in 19. After each it sags: the game mixes its
`stoop` in from the frame a blow is spent (systems/hurt.ts), over the ends of these. The tale gives it no blow; all of this is ours.
"""

from __future__ import annotations

from math import cos, exp, sin, tau

import numpy as np
from scipy.interpolate import PchipInterpolator

import ghatanothoa_limbs as parts
import ghatanothoa_pose as pose
import hose
from ghatanothoa_clips import CHAIN, MOVES, alive, begun, ends, home, sag, swollen
from ghatanothoa_trunk import mixed, run
from hose_keys import UP, put, ramp, smooth

COIL, REAR = 'coil', 'rear'
UP_ROUND = (COIL, 'thrust', 'aside', 'wound')  # how the trunk goes up about its brow, out of the way of all under it
DOWN_ROUND = ('wound', 'loosed', 'peeled', 'swept', 'slipped', COIL)  # and comes back before it


# --- what the whole heap does: channels of their own, laid on by `gestures` ---

GESTURES = ('up', 'rear', 'sag', 'press')


def gestures(c, stage):
    """Four movements of the whole heap, each keyed as one number: `up` (metres it is lifted on its skirt, drawn in as it goes), `rear` (0..1, its
    front heaved up by four metres), `sag` (0..1, let down into the slump it recovers in) and `press` (0..1, spread and leaning on the ground)."""
    for g in GESTURES:
        c.base.setdefault(g, np.zeros(1))

    def layer(f, ch):
        up, rear, down, press = (float(np.ravel(ch.get(g, 0.0))[0]) for g in GESTURES)
        if up:
            for m, lift, wide, tall in (('body', 0.62, -0.030, 0.0), ('mass0', 0.20, -0.045, 0.10), ('mass1', 0.12, -0.040, 0.06), ('mass2', 0.06, -0.030, 0.05), ('crown', 0.0, -0.02, 0.04)):
                ch.add(m, (0.0, lift * up, 0.0))
                swollen(ch, m, (1 + wide * up, 1 + tall * up, 1 + wide * up))
        if rear:
            for m, lift, back, tip in (('body', 1.35, -0.45, -11.0), ('mass0', 0.0, 0.0, -6.0), ('mass1', 0.35, 0.0, -5.0), ('mass2', 0.25, 0.0, -4.0), ('crown', 0.1, 0.0, -3.0)):
                ch.add(m, (0.0, lift * rear, back * rear))
                ch.add(m + '_rot', (tip * rear, 0.0, 0.0))
            ch.add('face', (0.0, 0.25 * rear, -0.15 * rear))
            ch.add('face_rot', (9.0 * rear, 0.0, 0.0))  # (it looks down over its own front)
        if press:
            for m, drop, wide, tall in (('body', 0.0, 0.05, 0.0), ('mass0', -0.30, 0.09, -0.08), ('mass1', -0.35, 0.04, -0.04), ('mass2', -0.15, 0.0, 0.0), ('crown', 0.0, 0.0, 0.0)):
                ch.add(m, (0.0, drop * press, 0.0))
                swollen(ch, m, (1 + wide * press, 1 + tall * press, 1 + wide * press))
            for s in 'LR':
                for k, far in enumerate((0.45, 0.10, 0.45, 0.10)):
                    ch.add(f'swell{s}{k}', far * press)
            for a in parts.NAMES:
                ch.add(a + '_root', parts.polar(parts.bearing(a), 0.24 * press, -0.12 * press))
        if down:
            sag(ch, down, stage)
    return c.layer(layer)


def keyed(c, keys):
    """The clip's keys, `keys` [(frame, ease, {channel: how far from as it is carried})] (a scale's: times); it starts and ends as carried,
    but where a key says otherwise."""
    names = {n for _, _, k in keys for n in k}
    still = lambda n: np.asarray(c.base.get(n, np.ones(3) if n.startswith('scale_') else 0.0), float)  # noqa: E731
    for f in (0, c.frames):
        own = {n for at, _, k in keys if at == f for n in k}
        c.key(f, 'smooth', **{n: still(n) for n in names - own})
    for f, ease, k in keys:
        c.key(f, ease, **{n: still(n) * np.asarray(v, float) if n.startswith('scale_') else still(n) + np.asarray(v, float) for n, v in k.items()})
    return c


def lid_keys(c, keys, lows=None):
    """The lids' keys, all three eyes [(frame, ease, (left, middle, right))], and the lower ones' (`lows`: a share of them, unless given)."""
    for f, ease, v in keys:
        c.key(f, ease, lids=np.asarray(v, float), **({} if lows else {'lows': 0.5 * np.asarray(v, float)}))
    for f, ease, v in lows or ():
        c.key(f, ease, lows=np.asarray(v, float))
    for f in (0, c.frames):
        if all(at != f for at, _, _ in keys):
            c.key(f, 'smooth', lids=pose.LIDS, lows=pose.LOWS)
    return c


def trunk_keys(c, keys, stage):
    """The trunk's shapes [(frame, ease, shape or name, ...)], from and to how it is carried."""
    for f in (0, c.frames):
        if all(at != f for at, _, _ in keys):
            c.key(f, 'smooth', trunk=mixed((REAR if stage else COIL, 1.0)))
    for f, ease, shape in keys:
        c.key(f, ease, trunk=mixed((shape, 1.0)) if isinstance(shape, str) else shape)
    return c


def trunk_out_of_the_way(c, till, back):
    """The trunk swung up about its brow by frame `till`, and from frame `back` on let down again to where it is carried."""
    for f, shape in run((UP_ROUND, 0, till)) + run((DOWN_ROUND, back, c.frames)):
        c.key(f, 'linear', trunk=shape)
    return c


def quake(c, at, size, over=26.0, pace=11.0):
    """A blow run up through the heap from the ground at frame `at`: each mass thrown and coming back a little after the one under it."""
    def layer(f, ch):
        for i, m in enumerate(CHAIN + ('face',)):
            t = f - at - 1.6 * i
            if t <= 0:
                continue
            q = size * exp(-t / over) * smooth(t / 3.0) * (1.0 - ramp(f, c.frames - 14, c.frames))
            ch.add(m, (0.0, 0.16 * q * sin(tau * t / pace), 0.0))
            ch.add(m + '_rot', (1.5 * q * sin(tau * t / (1.25 * pace)), 0.0, 1.1 * q * sin(tau * t / (1.6 * pace))))
        for s in 'LR':
            for k in range(4):
                t = f - at - 2.0 * (k % 2)
                if t > 0:
                    ch.add(f'swell{s}{k}', 0.34 * size * exp(-t / over) * smooth(t / 3.0) * (1.0 - ramp(f, c.frames - 14, c.frames)) * cos(tau * t / (1.3 * pace)))
    return c.layer(layer)


# --- the skirt's part in them ---

HAUL = 20.0  # frames an arm takes to be hauled up out of the floor, or to be driven down through it


def hauled(name, k):
    """One of the front four `k` of the way (0..1) up out of the floor: drawn up along its own hole in a loop, till only its end is in it."""
    h = home(name, 1)
    return {**h, 'at': h['at'] + (0.95 - h['at']) * k}


_THROWS = {}


def let_go(name, stage):
    """The throw that lies as a tentacle does when it leaves its place: curled on the ground, or arched over its hole."""
    if (name, stage) not in _THROWS:
        _THROWS[name, stage] = pose.as_thrown(name, hauled(name, 1.0) if stage and name in parts.ROOTS else home(name, stage))
    return _THROWS[name, stage]


TRAIL = np.array([2.0, 0.0, -3.5])  # frames its middle is behind its root, and its end behind its middle


def cast(name, stage, go, line, back, end, after=None):
    """A tentacle's part in a blow: let go of its place at frame `go`, taken through `line` [(frame, (degrees to its left of ahead at its root, its
    middle and its end), (degrees up), how much longer than it is)], its end always last, and from `back` laid home again by `end`. One of
    the front four in the second phase is hauled up out of the floor first, and driven down through it after; `after`: the phase it goes home
    in, if that is not the one it left. A function of the frame that sets its channels."""
    after = stage if after is None else after
    was_in, goes_in = (bool(k and name in parts.ROOTS) for k in (stage, after))
    keys = [(go + (HAUL - 2.0 if was_in else 3.0), *let_go(name, stage), 1.0)] + list(line) + ([(end - HAUL + 2.0, *let_go(name, after), 1.0)] if goes_in else [])
    at = PchipInterpolator([k[0] for k in keys], np.array([np.concatenate([k[1], k[2], [k[3]]]) for k in keys], float))
    first, last = keys[0][0], keys[-1][0]
    h = home(name, after)
    turned, faced = float(line[-1][1][2]), float(np.degrees(np.arctan2(h['to'][0], h['to'][2])))

    def setting(f, ch):
        if f <= go:
            return
        if f >= end:
            put(ch, name, **h)
            return
        when = np.clip(f + TRAIL, first, last)
        yaw, tilt = (np.array([at(when[i])[i + k] for i in range(3)]) for k in (0, 3))
        if f < back and was_in:
            put(ch, name, **hauled(name, ramp(f, go, go + HAUL)))
            free = ramp(f, go + HAUL - 4.0, go + HAUL + 2.0)
            ch[name + '_sink'] = np.array([pose.DEEP * (1.0 - ramp(f, go + HAUL + 2.0, go + HAUL + 8.0))])
        elif f < back:
            free = ramp(f, go, go + 5.0)
        elif goes_in:
            put(ch, name, **hauled(name, 1.0 - ramp(f, end - HAUL, end)))
            free = 1.0 - ramp(f, end - HAUL - 2.0, end - HAUL + 4.0)
            ch[name + '_sink'] = np.array([pose.DEEP * ramp(f, end - HAUL - 8.0, end - HAUL - 2.0)])
        else:  # (drawn in along the ground from where it fell)
            w = ramp(f, back, end)
            g = np.radians(turned + (faced - turned) * w)
            put(ch, name, **{**h, 'to': np.array([sin(g), 0.0, cos(g)]), 'curl': h['curl'] * smooth((w - 0.3) / 0.7)})
            free = 1.0 - ramp(f, back - 1.0, back + 10.0)
        ch[name + '_free'], ch[name + '_yaw'], ch[name + '_tilt'] = np.array([free]), yaw, tilt
        ch[name + '_long'] = np.array([1.0 + (float(at(np.clip(f, first, last))[6]) - 1.0) * (1.0 - ramp(f, back, min(end, back + 24.0)))])
    return setting


def stretch(ch, a, k, out=0.7, curl=0.15):
    """A tentacle on the ground straightened out from the heap `k` of the way, pressing."""
    b = parts.bearing(a)
    ch[a] = ch.v(a) + parts.polar(b, out * k)
    ch[a + '_curl'] = np.asarray(ch[a + '_curl'], float) * (1.0 - (1.0 - curl) * k)
    ch[a + '_to'] = hose.unit(ch.v(a + '_to') * (1.0 - k) + parts.polar(b, 1.0) * k)


# --- the blows ---

def stare(stage):
    """`ghatan_stare`: it leaves off everything. The lids sink; then they draw back from its eyes, its left, its right and the middle one last, past
    their rims, and the bars widen, and nothing of it moves while it looks. They come down again as if they were tired."""
    c = begun('ghatan_stare', MOVES['ghatan_stare']['frames'], stage)
    keyed(c, [
        (12, 'smooth', {'sag': 0.10, 'face_rot': (3.0, 0.0, 0.0), 'gaze': (-6.0, 0.0)}),
        (38, 'smooth', {'up': 0.55, 'sag': 0.0, 'face': (0.0, 0.22, 0.42), 'face_rot': (2.0, 0.0, 0.0), 'gaze': (-2.0, 0.0)}),
        (70, 'smooth', {'up': 0.62, 'sag': 0.0, 'face': (0.0, 0.24, 0.46), 'face_rot': (2.0, 0.0, 0.0), 'gaze': (-2.0, 0.0)}),
        (93, 'smooth', {'up': 0.0, 'sag': 0.30, 'face': (0.0, 0.0, 0.05), 'face_rot': (4.0, 0.0, 0.0), 'gaze': (-8.0, 0.0)}),
    ])
    wide = -0.62
    lid_keys(c, [(12, 'smooth', (0.62, 0.70, 0.62)), (15, 'smooth', (0.60, 0.72, 0.64)), (24, 'out', (wide, 0.72, 0.60)), (32, 'out', (wide - 0.05, 0.64, wide)), (40, 'out', (wide - 0.06, wide, wide - 0.05)),
                 (70, 'smooth', (wide - 0.06, wide - 0.08, wide - 0.06)), (80, 'smooth', (0.30, -0.30, 0.10)), (88, 'smooth', (0.72, 0.62, 0.70)), (96, 'smooth', (0.55, 0.66, 0.50))])
    for i, s in enumerate(pose.EYES):  # (the bar goes from a slit to a slab)
        at = (24, 40, 32)[i]
        c.key(0, 'smooth', **{f'scale_bar{s}': (1.0, 1.0, 1.0)})
        c.key(at - 8, 'smooth', **{f'scale_bar{s}': (1.0, 1.0, 1.0)})
        c.key(at + 8, 'out', **{f'scale_bar{s}': (1.06, 2.5, 1.0)})
        c.key(70, 'smooth', **{f'scale_bar{s}': (1.08, 2.9, 1.0)})
        c.key(88, 'smooth', **{f'scale_bar{s}': (1.0, 1.0, 1.0)})
        c.key(c.frames, 'smooth', **{f'scale_bar{s}': (1.0, 1.0, 1.0)})
    if stage:  # the trunk drawn back out of its own sight
        keyed(c, [(36, 'smooth', {'trunk_sway': (13.0, -10.0), 'trunk_end': (24.0, -8.0)}), (70, 'smooth', {'trunk_sway': (13.5, -10.5), 'trunk_end': (25.0, -8.0)}),
                  (90, 'smooth', {'trunk_sway': (-2.0, 2.0), 'trunk_end': (-10.0, 3.0)})])
    else:
        trunk_keys(c, [(36, 'smooth', mixed((COIL, 0.90), ('out', 0.10))), (70, 'smooth', mixed((COIL, 0.90), ('out', 0.10))), (92, 'smooth', COIL)], stage)
        keyed(c, [(36, 'smooth', {'trunk_end': (-16.0, -6.0)}), (70, 'smooth', {'trunk_end': (-16.0, -6.0)}), (90, 'smooth', {'trunk_end': (0.0, 2.0)})])

    def layer(f, ch):  # the skirt takes hold, and holds
        k = ramp(f, 8, 38) * (1.0 - ramp(f, 72, 98))
        for a in parts.NAMES:
            if not (stage and a in parts.ROOTS):
                ch[a + '_curl'] = np.asarray(ch[a + '_curl'], float) * [1.0 + 0.3 * k, 1.0 + 0.22 * k]
    c.layer(layer)
    gestures(c, stage)
    c.mark(snd_lid=[22, 30, 38, 86])
    still = lambda f: 1.0 - ramp(f, 20, 36) * (1.0 - ramp(f, 70, 84))  # noqa: E731 (not even its breath)
    return ends(alive(c, 0.3, 0.35, eyes=0.0, stir=0.15 * still(0)))


LASH = (72, 96)  # the frames the wave goes round in


def lash_at(name):
    """The frame of the wave at which it goes by a tentacle's own bearing: from behind, by its right, its front and its left, to behind again."""
    return LASH[0] + (LASH[1] - LASH[0]) * (180.0 + parts.bearing(name)) / 360.0


def tentacles(stage):
    """`ghatan_tentacles`: the skirt lets go of the ground all round it and is drawn in and rolled up against the heap, which swells and turns away
    to its right; then it comes round, and one after another they are flung out, half as long again as they were, across the ground. Its trunk
    is swung aside first, out of their way, and wound about its brow (what is rolled up behind it could not come down before it)."""
    n = MOVES['ghatan_tentacles']['frames']
    c = begun('ghatan_tentacles', n, stage)
    keyed(c, [
        (16, 'smooth', {'sag': 0.22, 'up': 0.0, 'body_rot': (0.0, -3.0, 0.0), 'mass1_rot': (0.0, -2.0, 0.0), 'mass2_rot': (0.0, -2.0, 0.0), 'face_rot': (3.0, 3.0, 0.0)}),
        (48, 'smooth', {'sag': 0.0, 'up': 0.95, 'body_rot': (0.0, -15.0, 0.0), 'mass1_rot': (0.0, -6.0, 0.0), 'mass2_rot': (0.0, -5.0, 0.0), 'face_rot': (-3.0, 15.0, 0.0)}),
        (66, 'smooth', {'sag': 0.0, 'up': 1.05, 'body_rot': (0.0, -18.0, 0.0), 'mass1_rot': (0.0, -8.0, 0.0), 'mass2_rot': (0.0, -6.0, 0.0), 'face_rot': (-3.0, 19.0, 0.0)}),
        (84, 'cr', {'sag': 0.30, 'up': 0.10, 'body_rot': (3.0, 2.0, 0.0), 'mass1_rot': (1.0, -2.0, 0.0), 'mass2_rot': (1.0, -3.0, 0.0), 'face_rot': (0.0, -1.0, 0.0)}),
        (97, 'cr', {'sag': 0.42, 'up': 0.0, 'body_rot': (1.0, 14.0, 0.0), 'mass1_rot': (0.0, 5.0, 0.0), 'mass2_rot': (0.0, 5.0, 0.0), 'face_rot': (0.0, -8.0, 0.0)}),
        (112, 'smooth', {'sag': 0.42, 'up': 0.0, 'body_rot': (0.0, 7.0, 0.0), 'mass1_rot': (0.0, 1.0, 0.0), 'mass2_rot': (0.0, 0.0, 0.0), 'face_rot': (1.0, -3.0, 0.0)}),
    ])
    lid_keys(c, [(20, 'smooth', (0.40, 0.46, 0.40)), (60, 'smooth', (0.02, 0.06, 0.02)), (82, 'smooth', (-0.10, -0.06, -0.10)), (104, 'smooth', (0.30, 0.36, 0.30))])
    if stage:
        keyed(c, [(48, 'smooth', {'trunk_sway': (6.0, -22.0), 'trunk_end': (18.0, -26.0)}), (66, 'smooth', {'trunk_sway': (7.0, -28.0), 'trunk_end': (22.0, -34.0)}),
                  (86, 'cr', {'trunk_sway': (-6.0, 8.0), 'trunk_end': (-6.0, -14.0)}), (100, 'cr', {'trunk_sway': (-8.0, 26.0), 'trunk_end': (-14.0, 30.0)}),
                  (118, 'smooth', {'trunk_sway': (-3.0, 8.0), 'trunk_end': (-4.0, -6.0)})])
    else:
        trunk_out_of_the_way(c, 52, 82)

    def lash(i, a):
        """Reared up and rolled back over itself; flung out across the ground from its right to its left; dead, and down."""
        b, t = parts.bearing(a), lash_at(a)
        far = lambda r, m, e: (b + r, b + m, b + e)  # noqa: E731
        return cast(a, stage, 1.0 + 5.0 * parts.number(a) if stage and a in parts.ROOTS else 6.0 + 1.5 * (i % 5), [
            (42.0, far(-8, -20, -44), (22, 38, 126), 1.0), (t - 13.0, far(-11, -28, -56), (26, 45, 146), 1.0), (t - 6.0, far(-22, -34, -58), (16, 14, 62), 1.14),
            (t, far(2, -2, -10), (-4, -7, 4), 1.37), (t + 9.0, far(11, 20, 28), (-15, -14, -6), 1.30), (t + 17.0, far(12, 23, 34), (-18, -15, -8), 1.20)], t + 17.0, min(n - 1.0, t + 45.0))
    lashes = [lash(i, a) for i, a in enumerate(parts.NAMES)]

    def layer(f, ch):
        for each in lashes:
            each(f, ch)
    c.layer(layer)
    gestures(c, stage)
    quake(c, 90, 0.5)
    c.mark(snd_suck=[10, 22], snd_lash=[74, 82, 90], snd_slap=[88, 98])
    return ends(alive(c, 0.6, 0.35, eyes=0.3, stir=0.2))


def crush(stage):
    """`ghatan_crush`: the front of it is heaved up off the ground, by four metres, its forward tentacles dragged up with it like a curtain; it
    hangs there, its trunk wound about its brow; then it is let go, and comes down on what was in front of it and spreads."""
    n = MOVES['ghatan_crush']['frames']
    c = begun('ghatan_crush', n, stage)
    keyed(c, [
        (10, 'smooth', {'sag': 0.30, 'rear': 0.0, 'press': 0.0, 'body': (0.0, 0.0, -0.25)}),
        (28, 'smooth', {'sag': 0.0, 'rear': 0.52, 'press': 0.0, 'body': (0.0, 0.0, -0.40)}),
        (46, 'smooth', {'sag': 0.0, 'rear': 1.0, 'press': 0.0, 'body': (0.0, 0.0, -0.20)}),
        (49, 'smooth', {'sag': 0.0, 'rear': 1.02, 'press': 0.0, 'body': (0.0, 0.0, -0.05)}),
        (84, 'in', {'sag': 0.10, 'rear': -0.10, 'press': 0.0, 'body': (0.0, -0.05, 2.45)}),
        (95, 'out', {'sag': 0.34, 'rear': -0.16, 'press': 0.45, 'body': (0.0, -0.05, 2.62)}),
        (108, 'smooth', {'sag': 0.62, 'rear': -0.06, 'press': 0.20, 'body': (0.0, 0.0, 2.10)}),
        (120, 'smooth', {'sag': 0.50, 'rear': 0.0, 'press': 0.05, 'body': (0.0, 0.0, 1.00)}),
    ])
    lid_keys(c, [(12, 'smooth', (0.40, 0.46, 0.40)), (44, 'smooth', (-0.18, -0.12, -0.18)), (70, 'smooth', (-0.10, -0.05, -0.10)), (82, 'in', (0.85, 0.88, 0.85)), (92, 'smooth', (0.92, 0.94, 0.92)), (112, 'smooth', (0.40, 0.55, 0.44))])
    keyed(c, [(46, 'smooth', {'gaze': (-9.0, 0.0)}), (84, 'smooth', {'gaze': (4.0, 0.0)})])
    if stage:
        trunk_keys(c, [(46, 'smooth', REAR), (56, 'smooth', REAR), (100, 'smooth', 'arch'), (116, 'smooth', mixed(('arch', 0.8), (REAR, 0.2)))], stage)
        keyed(c, [(46, 'smooth', {'trunk_sway': (22.0, 0.0), 'trunk_end': (20.0, 6.0)}), (58, 'smooth', {'trunk_sway': (23.0, 0.0), 'trunk_end': (24.0, 6.0)}), (92, 'smooth', {'trunk_sway': (4.0, 0.0), 'trunk_end': (14.0, 0.0)}),
                  (108, 'smooth', {'trunk_sway': (-3.0, 0.0), 'trunk_end': (-8.0, 0.0)}), (120, 'smooth', {'trunk_sway': (0.0, 0.0), 'trunk_end': (3.0, 0.0)})])
    else:
        trunk_out_of_the_way(c, 52, 84)

    def dragged(a):
        """One of the forward six: drawn up with the front of the heap, hanging from it; swung up before it as it hangs there; laid out flat as it comes down."""
        b, k = parts.bearing(a), parts.number(a)
        far = lambda r, m, e: (r * b, m * b, e * b)  # noqa: E731
        return cast(a, stage, 3.0 if stage and a in parts.ROOTS else 7.0 + 3.0 * k, [
            (32.0 + k, far(1, 1.1, 1.2), (16, -30, -70), 1.0), (50.0 + k, far(1, 1.2, 1.3), (34, 14, -44), 1.0), (68.0 + k, far(1, 1.2, 1.3), (36, 24, -26), 1.02),
            (85.0 + k, far(1, 1.1, 1.2), (-12, -2, 12), 1.16), (95.0 + k, far(1, 1.2, 1.35), (-24, -12, 0), 1.16), (104.0 + k, far(1, 1.2, 1.35), (-24, -12, 0), 1.08)], 102.0 + k, n - 1.0)
    fronts = [dragged(a) for a in parts.NAMES if parts.number(a) <= 2]

    def layer(f, ch):
        for each in fronts:
            each(f, ch)
        for a in parts.NAMES:  # (those behind bear, pushing back as it goes over them)
            if parts.number(a) > 4:
                stretch(ch, a, 0.6 * ramp(f, 8, 40) * (1.0 - ramp(f, 100, 130)), 0.5, 0.4)
    c.layer(layer)
    gestures(c, stage)
    quake(c, 85, 1.0, 22.0, 12.0)
    c.mark(snd_suck=[14, 26], snd_grind=[18], snd_crush=[84])
    return ends(alive(c, 0.2, 0.4, eyes=0.2, stir=0.15))


def tremor(stage):
    """`ghatan_tremor`: it is lifted on its whole skirt, a little more than a metre, and dropped where it stands. The ground goes out from under it
    in a ring; so do the ends of its tentacles."""
    n = MOVES['ghatan_tremor']['frames']
    c = begun('ghatan_tremor', n, stage)
    keyed(c, [
        (19, 'smooth', {'up': 1.10, 'sag': 0.0, 'press': 0.0, 'body_rot': (-2.0, 0.0, 2.0)}),
        (38, 'in', {'up': 0.0, 'sag': 0.12, 'press': 0.10, 'body_rot': (1.0, 0.0, 0.0)}),
        (50, 'out', {'up': 0.0, 'sag': 0.26, 'press': 0.42, 'body_rot': (0.0, 0.0, 0.0)}),
        (58, 'smooth', {'up': 0.0, 'sag': 0.40, 'press': 0.12, 'body_rot': (0.0, 0.0, 0.0)}),
        (66, 'smooth', {'up': 0.0, 'sag': 0.46, 'press': 0.0, 'body_rot': (0.0, 0.0, 0.0)}),
    ])
    lid_keys(c, [(16, 'smooth', (0.05, 0.10, 0.05)), (36, 'smooth', (0.70, 0.74, 0.70)), (46, 'smooth', (0.92, 0.92, 0.92)), (62, 'smooth', (0.40, 0.52, 0.44))])
    trunk_keys(c, [(20, 'smooth', mixed((COIL, 0.94), ('out', 0.06))), (40, 'smooth', mixed((COIL, 0.88), ('out', 0.12))), (60, 'smooth', COIL)], stage)
    keyed(c, [(20, 'smooth', {'trunk_end': (-8.0, 0.0)}), (38, 'in', {'trunk_end': (18.0, 0.0)}), (46, 'cr', {'trunk_end': (-14.0, 4.0)}), (56, 'cr', {'trunk_end': (6.0, -2.0)})])

    def layer(f, ch):  # the blow runs out along each tentacle from the heap and lifts its end
        for i, a in enumerate(parts.NAMES):
            t = f - 39.0 - 0.7 * (i % 3)
            k = ramp(f, 4, 20) * (1.0 - ramp(f, 34, 42))
            h = np.asarray(ch[a + '_curl'], float)
            ch[a + '_curl'] = h * [1.0 + 0.2 * k, 1.0 + 0.25 * k]
            if 0.0 < t < 34.0:
                w = smooth(t / 6.0) * (1.0 - smooth((t - 10.0) / 22.0))
                ch[a + '_curl'] = h * (1.0 - 0.75 * smooth(t / 5.0) * (1.0 - smooth((t - 14.0) / 20.0)))
                ch.add(a, (0.0, 0.34 * w * (0.7 + 0.3 * sin(1.7 * i)), 0.0))
                stretch(ch, a, 0.55 * smooth(t / 6.0) * (1.0 - smooth((t - 14.0) / 20.0)), 0.6, 1.0)
    c.layer(layer)
    gestures(c, stage)
    quake(c, 38, 1.0, 20.0, 11.0)
    c.mark(snd_suck=[8], snd_crush=[38])
    return ends(alive(c, 0.5, 0.35, eyes=0.2, stir=0.1))


def lava(stage):
    """`ghatan_lava`: it fills itself, and bears down: the skirt goes out straight all round it and takes hold, the heap settles on the rock and
    leans on it, shuddering, till the rock runs."""
    n = MOVES['ghatan_lava']['frames']
    c = begun('ghatan_lava', n, stage)
    keyed(c, [
        (18, 'smooth', {'up': 0.80, 'press': 0.0, 'sag': 0.0, 'scale_mass2': (1.06, 1.05, 1.06), 'scale_crown': (1.05, 1.06, 1.05)}),
        (24, 'smooth', {'up': 0.80, 'press': 0.05, 'sag': 0.0, 'scale_mass2': (1.07, 1.06, 1.07), 'scale_crown': (1.06, 1.07, 1.06)}),
        (46, 'in', {'up': 0.0, 'press': 1.0, 'sag': 0.42, 'scale_mass2': (1.0, 0.98, 1.0), 'scale_crown': (0.98, 0.96, 0.98)}),
        (58, 'out', {'up': 0.0, 'press': 1.15, 'sag': 0.52, 'scale_mass2': (1.0, 0.97, 1.0), 'scale_crown': (0.98, 0.95, 0.98)}),
        (78, 'smooth', {'up': 0.0, 'press': 0.25, 'sag': 0.50, 'scale_mass2': (1.0, 1.0, 1.0), 'scale_crown': (1.0, 1.0, 1.0)}),
    ])
    lid_keys(c, [(18, 'smooth', (0.10, 0.16, 0.10)), (40, 'smooth', (0.74, 0.80, 0.74)), (58, 'smooth', (0.90, 0.92, 0.90)), (78, 'smooth', (0.45, 0.55, 0.42))])
    if stage:
        keyed(c, [(20, 'smooth', {'trunk_sway': (10.0, 0.0), 'trunk_end': (16.0, 0.0)}), (46, 'smooth', {'trunk_sway': (-12.0, 0.0), 'trunk_end': (-26.0, 0.0)}), (60, 'smooth', {'trunk_sway': (-13.0, 0.0), 'trunk_end': (-24.0, 0.0)}),
                  (80, 'smooth', {'trunk_sway': (-4.0, 0.0), 'trunk_end': (-6.0, 0.0)})])
    else:
        keyed(c, [(20, 'smooth', {'trunk_end': (10.0, 0.0)}), (46, 'smooth', {'trunk_end': (-10.0, -4.0)}), (60, 'smooth', {'trunk_end': (-12.0, -4.0)}), (80, 'smooth', {'trunk_end': (0.0, 0.0)})])

    def layer(f, ch):
        k = ramp(f, 14, 44) * (1.0 - ramp(f, 66, 94))
        shake = ramp(f, 28, 46) * (1.0 - ramp(f, 58, 70))
        for i, m in enumerate(CHAIN):
            ch.add(m + '_rot', (0.0, 0.0, 0.55 * shake * sin(tau * f / 5.0 - 0.7 * i)))
            ch.add(m, (0.03 * shake * sin(tau * f / 4.0 - 0.9 * i), 0.0, 0.0))
        for i, a in enumerate(parts.NAMES):
            if stage and a in parts.ROOTS:
                ch[a + '_at'] = ch[a + '_at'] - 0.07 * k  # (driven deeper)
            else:
                stretch(ch, a, k, 0.8, 0.10)
                ch[a + '_to'] = hose.unit(ch.v(a + '_to') + [0.03 * shake * sin(tau * f / 4.5 + i), 0.0, 0.03 * shake * cos(tau * f / 4.5 + 2 * i)])
    c.layer(layer)
    gestures(c, stage)
    c.mark(snd_grind=[24], snd_breath=[2], snd_crush=[46])
    return ends(alive(c, 0.7, 0.35, eyes=0.1, stir=0.1))


def rise():
    """`ghatan_rise`: the four arms that have gone down through the floor are hauled up out of it by half and rammed down again to the root, the
    front of the heap bowed over them and thrusting; so what comes up elsewhere is theirs."""
    n = MOVES['ghatan_rise']['frames']
    c = begun('ghatan_rise', n, 1, plain=True)
    keyed(c, [
        (15, 'smooth', {'rear': 0.36, 'sag': 0.0, 'press': 0.0, 'body': (0.0, 0.0, -0.25)}),
        (20, 'smooth', {'rear': 0.38, 'sag': 0.0, 'press': 0.0, 'body': (0.0, 0.0, -0.25)}),
        (40, 'in', {'rear': -0.42, 'sag': 0.18, 'press': 0.22, 'body': (0.0, 0.0, 0.55)}),
        (52, 'out', {'rear': -0.50, 'sag': 0.28, 'press': 0.25, 'body': (0.0, 0.0, 0.65)}),
        (68, 'smooth', {'rear': -0.40, 'sag': 0.30, 'press': 0.15, 'body': (0.0, 0.0, 0.50)}),
    ])
    lid_keys(c, [(15, 'smooth', (0.05, 0.10, 0.05)), (38, 'smooth', (0.60, 0.66, 0.60)), (54, 'smooth', (0.70, 0.74, 0.70)), (74, 'smooth', (0.40, 0.50, 0.40))])
    keyed(c, [(16, 'smooth', {'trunk_sway': (12.0, 0.0), 'trunk_end': (14.0, 0.0)}), (40, 'smooth', {'trunk_sway': (-14.0, 0.0), 'trunk_end': (-12.0, 0.0)}), (54, 'smooth', {'trunk_sway': (-15.0, 3.0), 'trunk_end': (-16.0, 4.0)}),
              (72, 'smooth', {'trunk_sway': (-6.0, 0.0), 'trunk_end': (-4.0, 0.0)})])

    def layer(f, ch):
        for i, a in enumerate(parts.ROOTS):  # not together: each a beat after the one before
            t = f - (0.0, 3.0, 1.5, 4.5)[i]
            pulled = smooth(t / 15.0) * (1.0 - smooth((t - 18.0) / 18.0))
            driven = smooth((t - 18.0) / 18.0) * (1.0 - smooth((t - 58.0) / 28.0))
            pump = driven * smooth((t - 38.0) / 6.0) * sin(tau * (t - 38.0) / 13.0)
            ch[a + '_at'] = ch[a + '_at'] + 0.30 * pulled - 0.10 * driven + 0.030 * pump
            ch[a + '_bow'] = hose.unit(np.asarray(ch[a + '_bow'], float) + 0.5 * pulled * UP)
        for a in parts.NAMES:
            if a not in parts.ROOTS:
                stretch(ch, a, 0.5 * ramp(f, 16, 40) * (1.0 - ramp(f, 62, 86)), 0.3, 0.45)
    c.layer(layer)
    gestures(c, 1)
    quake(c, 40, 0.45, 18.0, 10.0)
    c.mark(snd_suck=[4], snd_crush=[39])
    return ends(alive(c, 0.4, 0.35, eyes=0.2, stir=0.2))


def roar():
    """`ghatan_roar`: the reared trunk is drawn back and down on itself as the whole heap fills; then it is thrown up straight over it, its mouth
    turned open, and sounds, shaking to the root."""
    n = MOVES['ghatan_roar']['frames']
    c = begun('ghatan_roar', n, 1, plain=True)
    keyed(c, [
        (18, 'smooth', {'up': 0.85, 'sag': 0.0, 'rear': 0.0, 'scale_mass1': (1.05, 1.02, 1.05), 'scale_mass2': (1.10, 1.06, 1.10), 'scale_crown': (1.09, 1.08, 1.09), 'face_rot': (-3.0, 0.0, 0.0)}),
        (26, 'cr', {'up': 0.35, 'sag': 0.0, 'rear': 0.22, 'scale_mass1': (0.99, 1.0, 0.99), 'scale_mass2': (0.98, 1.0, 0.98), 'scale_crown': (0.98, 0.99, 0.98), 'face_rot': (3.0, 0.0, 0.0)}),
        (50, 'smooth', {'up': 0.0, 'sag': 0.22, 'rear': 0.12, 'scale_mass1': (0.96, 0.99, 0.96), 'scale_mass2': (0.94, 0.96, 0.94), 'scale_crown': (0.95, 0.94, 0.95), 'face_rot': (2.0, 0.0, 0.0)}),
        (68, 'smooth', {'up': 0.0, 'sag': 0.34, 'rear': 0.0, 'scale_mass1': (1.0, 1.0, 1.0), 'scale_mass2': (1.0, 1.0, 1.0), 'scale_crown': (1.0, 1.0, 1.0), 'face_rot': (3.0, 0.0, 0.0)}),
    ])
    lid_keys(c, [(18, 'smooth', (0.45, 0.50, 0.45)), (28, 'smooth', (-0.30, -0.25, -0.30)), (48, 'smooth', (-0.25, -0.20, -0.25)), (68, 'smooth', (0.55, 0.62, 0.55))])
    trunk_keys(c, [(8, 'smooth', REAR), (31, 'smooth', 'roar'), (48, 'smooth', 'roar'), (74, 'smooth', REAR)], 1)
    keyed(c, [(9, 'smooth', {'trunk_sway': (9.0, 3.0), 'trunk_end': (-10.0, 0.0)}), (32, 'smooth', {'trunk_sway': (1.0, -2.0), 'trunk_end': (5.0, 0.0)}), (48, 'smooth', {'trunk_sway': (-3.0, 3.0), 'trunk_end': (-4.0, 0.0)}),
              (70, 'smooth', {'trunk_sway': (-7.0, 0.0), 'trunk_end': (-12.0, 0.0)})])
    for f, ease, k in ((0, 'smooth', 1.0), (15, 'smooth', 0.74), (25, 'out', 1.36), (48, 'smooth', 1.30), (62, 'smooth', 0.92), (n, 'smooth', 1.0)):
        c.key(f, ease, scale_lip=(k, k, k))

    def layer(f, ch):
        k = ramp(f, 19, 29) * (1.0 - ramp(f, 46, 60))
        ch.add('trunk_wave', (4.2 * k * sin(tau * f / 6.0), 3.2 * k * sin(tau * f / 7.5), 0.0))
        ch['scale_lip'] = np.asarray(ch['scale_lip'], float) * (1.0 + 0.05 * k * sin(tau * f / 4.0))
        ch.add('trunk_end', (0.0, 5.0 * k * sin(tau * (f - 22.0) / 26.0)))
        for i, m in enumerate(CHAIN + ('face',)):
            ch.add(m + '_rot', (0.0, 0.0, 0.6 * k * sin(tau * f / 5.0 - 0.8 * i)))
        for i, a in enumerate(parts.NAMES):
            if a not in parts.ROOTS:
                ch[a + '_curl'] = np.asarray(ch[a + '_curl'], float) * (1.0 + 0.45 * k)
    c.layer(layer)
    gestures(c, 1)
    c.mark(snd_breath=[1], snd_roar=[22])
    return ends(alive(c, 0.9, 0.3, eyes=0.1, stir=0.0))


def vents():
    """`ghatan_vents`: a short heave and a slam, all of it at once, the trunk flung back; and the stones about it break."""
    n = MOVES['ghatan_vents']['frames']
    c = begun('ghatan_vents', n, 1, plain=True)
    keyed(c, [
        (13, 'smooth', {'up': 0.62, 'rear': 0.08, 'sag': 0.0, 'press': 0.0, 'body_rot': (0.0, 0.0, -2.0)}),
        (15, 'smooth', {'up': 0.63, 'rear': 0.08, 'sag': 0.0, 'press': 0.0, 'body_rot': (0.0, 0.0, -2.0)}),
        (30, 'in', {'up': 0.0, 'rear': 0.0, 'sag': 0.12, 'press': 0.15, 'body_rot': (0.0, 0.0, 0.5)}),
        (41, 'out', {'up': 0.0, 'rear': -0.05, 'sag': 0.24, 'press': 0.42, 'body_rot': (0.0, 0.0, 1.0)}),
        (50, 'smooth', {'up': 0.0, 'rear': 0.0, 'sag': 0.32, 'press': 0.20, 'body_rot': (0.0, 0.0, 0.0)}),
        (58, 'smooth', {'up': 0.0, 'rear': 0.0, 'sag': 0.40, 'press': 0.05, 'body_rot': (0.0, 0.0, 0.0)}),
    ])
    lid_keys(c, [(14, 'smooth', (-0.10, -0.05, -0.10)), (29, 'smooth', (0.60, 0.66, 0.60)), (38, 'smooth', (0.85, 0.88, 0.85)), (58, 'smooth', (0.40, 0.48, 0.40))])
    keyed(c, [(15, 'smooth', {'trunk_sway': (16.0, 8.0), 'trunk_end': (18.0, 0.0)}), (30, 'in', {'trunk_sway': (-10.0, 0.0), 'trunk_end': (12.0, 0.0)}), (38, 'cr', {'trunk_sway': (-6.0, -4.0), 'trunk_end': (-28.0, 0.0)}),
              (52, 'smooth', {'trunk_sway': (0.0, 0.0), 'trunk_end': (6.0, 0.0)})])

    def layer(f, ch):
        k = ramp(f, 12, 30) * (1.0 - ramp(f, 44, 70))
        for i, a in enumerate(parts.NAMES):
            if a in parts.ROOTS:
                ch[a + '_at'] = ch[a + '_at'] - 0.06 * k
            else:
                stretch(ch, a, k, 0.6, 0.3)
    c.layer(layer)
    gestures(c, 1)
    quake(c, 30, 0.9, 18.0, 10.0)
    c.mark(snd_crush=[30], snd_grind=[4])
    return ends(alive(c, 0.1, 0.35, eyes=0.2, stir=0.2))


def clips():
    out = [make(stage) for make in (stare, tentacles, crush, lava) for stage in (0, 1)] + [tremor(0), rise(), roar(), vents()]
    for c in out:  # (the frames each is open on: the game's hit window)
        hit = MOVES[c.name.split('@')[0]].get('hit')
        if hit:
            c.mark(hit0=hit['window'][0], hit1=hit['window'][1])
    return out
