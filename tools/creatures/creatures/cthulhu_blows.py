"""
Cthulhu's eleven blows (docs/creature_models/cthulhu.md, Moves), each for every phase of his fight that has it. All of them begin slowly and
none can be stopped: a body of forty metres takes two seconds to lift a hand (docs/BOSS_WEIGHT.md). Each that strikes brings his head down
with it and leaves him in the idol's crouch, his claws on the stones and his face over them, where a blade reaches it.

- `feelers`: gathered up to his right, then lashed across before him to his left one after another, as he comes down on his claws.
- `claw`, `claw_2`: the left let fall from over his head; and the right dragged across the stones before he has drawn it back.
- `seize`: both held wide, and closed; what they have is lifted toward what is under the feelers.
- `call`: his head goes back, the mantle fills, every feeler stands out from it; and it is let go.
- `surge`: both claws hauled back through the water, and flung forward with all of him after them.
- `fall`: he rears, and is let go.
- `wings`: they are lifted behind him and brought down and forward, once.
- `rise`: his claws driven into the stones, and what is under them told to come up.
- `drown`, `drown_burst`: sunk to the breast he hauls the sea round to him with both arms, and breaks it.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import cthulhu_fold as fold
import cthulhu_life as life
import cthulhu_pose as pose
from cthulhu_clips import KNEES, crouch
from cthulhu_keys import MIRROR, MOVES, Feet, begun, claws, held, hung, ramp, trunk, wing


def keyed(c, keys):
    """The clip's keys [(frame, ease, {channel: value})]; what is keyed begins and ends as he is carried but where a key says otherwise."""
    names = {n for _, _, k in keys for n in k}
    for f in (0, c.frames):
        own = {n for at, _, k in keys if at == f for n in k} | {n for n in names if any(k[0] == f for k in c.keys.get(n, ()))}
        c.key(f, 'smooth', **{n: c.base[n] for n in names - own if n in c.base})
    for f, ease, k in keys:
        c.key(f, ease, **k)
    return c


def dropped(c, f0, f1, top, down, via=None, gain=0.6):
    """Let go from `top` at `f0` to `down` at `f1`, by way of `via` ((how far down, a pose)): one fall that gathers speed over the first `gain` of
    its time and keeps it. Keyed halfway it stopped there, and came down the rest at 200 m/s (docs/BOSS_WEIGHT.md allows his size 47)."""
    for f in range(f0, f1 + 1):
        t = (f - f0) / (f1 - f0)
        u = (t * t if t < gain else 2.0 * gain * t - gain * gain) / (gain * (2.0 - gain))
        at = {}
        for name, end in down.items():
            a, b = np.asarray(top[name], float), np.asarray(end, float)
            at[name] = a + (b - a) * u
            if via and name in via[1]:
                bow = (np.asarray(via[1][name], float) - a - (b - a) * via[0]) / (via[0] * (1.0 - via[0]))
                at[name] = at[name] + bow * u * (1.0 - u)
        c.key(f, 'linear' if f > f0 else 'smooth', **at)
    return c


def spent(c, f0, f1=None):
    """Down in the crouch from `f0` to `f1`, and let up again by the clip's end (under the crouch's own loop: cthulhu_clips.py `stoop`)."""
    low = crouch(c.stage, 0.5)
    return keyed(c, [(f0, 'smooth', low), (f1 or c.frames - 22, 'smooth', low)])


def high(stage, y):
    """A height in the air, his shoulders where they are in a phase: sunk to the breast they are less than half as high."""
    return 1.0 + 0.53 * y if stage == 2 else y


def air(s, stage, x, y, z, way, palm, curl=0.0, spread=0.0, thumb=0.0):
    return held(s, (x, high(stage, y), z), way, palm, curl, spread, thumb)


def lids(at):
    """All six lids that far shut (0: wide)."""
    return {'lids': (at,)}


# --- the blows ---

def feelers(stage):
    n = MOVES['cthulhu_feelers']['frames']
    c = begun('cthulhu_feelers', n, stage)
    up = 1.0 if stage == 2 else 0.0  # (sunk, his face goes by over his planted claws, not through them)
    left, right = (lambda x, y, z: air('L', stage, x, y, z, (0.35, -0.80, 0.45), (-0.55, -0.45, 0.70), 8.0)), (lambda x, y, z: air('R', stage, x, y, z, (0.55, -0.55, 0.60), (-0.45, -0.50, 0.75), 14.0, 4.0))
    keyed(c, [
        (34, 'smooth', {**trunk(stage, (-0.6, -0.5, -0.8), -3.0, -15.0, -3.0, (-6.0, -10.0, 0.0), (-8.0, -14.0, -4.0)), **left(10.5, 10.5, 7.0), **right(13.0, 11.5, 2.0)}),
        (68, 'smooth', {**trunk(stage, (-0.9, -0.9, -1.0), -5.0, -23.0, -4.0, (-9.0, -15.0, 0.0), (-12.0, -19.0, -7.0)), **left(10.0, 12.6, 8.0), **right(14.0, 12.5, 1.0)}),
        (76, 'smooth', {**trunk(stage, (-0.9, -1.0, -0.9), -4.0, -24.0, -4.0, (-9.0, -15.0, 0.0), (-11.0, -20.0, -7.0))}),
        (98, 'smooth', {**claws('L', 11.0, 14.0, pitch=8.0, yaw=16.0, curl=1.0), **claws('R', 11.5, 12.5, pitch=8.0, yaw=20.0, curl=1.0)}),
        (102, 'cr', trunk(stage, (-0.4, -5.0 + 14.0 * up, 1.2), 44.0 - 24.0 * up, -19.0, -2.0, (-5.0 - 16.0 * up, -8.0, 0.0), (-10.0 - 12.0 * up, -13.0, -3.0))),
        (115, 'cr', {**KNEES, **trunk(stage, (0.5, -5.2 + 14.0 * up, 0.6), 53.0 - 30.0 * up, 19.0, 3.0, (-5.0 - 16.0 * up, 9.0, 0.0), (-10.0 - 12.0 * up, 15.0, 4.0))}),
    ])
    spent(c, 134)
    keyed(c, [(0, 'smooth', {'feel': (0.0, 0.0), 'feel_curl': (1.0,), 'feel_throw': (0.0,)}), (40, 'smooth', {'feel': (14.0, -16.0), 'feel_curl': (1.7,)}), (76, 'smooth', {'feel': (24.0, -34.0), 'feel_curl': (2.3,)}),
              (100, 'smooth', {'feel': (0.0, 0.0), 'feel_curl': (0.6,)}), (n, 'smooth', {'feel': (0.0, 0.0), 'feel_curl': (1.0,)}),
              (82, 'smooth', {'feel_throw': (0.0,)}), (99, 'smooth', {'feel_throw': (1.0,)}), (120, 'smooth', {'feel_throw': (1.0,)}), (140, 'smooth', {'feel_throw': (0.0,)})])
    for f, yaw, tilt in ((82, (-60, -78, -92), (6, 20, 40)), (96, (-72, -88, -96), (-10, 2, 18)), (102, (-52, -74, -92), (-22, -14, 2)), (108, (4, -22, -52), (-26, -20, -10)), (115, (60, 48, 30), (-28, -22, -14)), (124, (74, 84, 92), (-32, -24, -14)), (140, (70, 80, 90), (-36, -28, -16))):
        c.key(f, 'cr', feel_yaw=yaw, feel_tilt=tilt)
    c.key(0, feel_lie=(0.0, 0.0)).key(66, 'smooth', feel_lie=(0.0, -40.0)).key(92, 'smooth', feel_lie=(1.0, -82.0)).key(101, 'cr', feel_lie=(1.0, -80.0)).key(108, 'cr', feel_lie=(1.0, -8.0))
    c.key(115, 'cr', feel_lie=(1.0, 74.0)).key(122, 'smooth', feel_lie=(1.0, 84.0)).key(n - 2, 'smooth', feel_lie=(0.0, 60.0)).key(n, feel_lie=(0.0, 0.0))
    keyed(c, [(60, 'smooth', lids(0.02)), (100, 'smooth', lids(0.05)), (124, 'smooth', lids(0.30))])
    Feet(c).planted()
    life.quake(c, 97, 0.7)
    c.mark(snd_heave=[6], snd_lash=[98, 104, 110], snd_paw=[97])
    return life.lay(c, 0.6, 0.5, 0.8, 0.0, blink=False)


REST = {'at': (15.0, 15.0, 5.0), 'way': (0.62, -0.45, 0.62), 'palm': (-0.30, -0.70, 0.62)}  # the right drawn back out to its side, before it rakes


def claw(stage):
    n = MOVES['cthulhu_claw']['frames']
    c = begun('cthulhu_claw', n, stage)
    back = air('R', stage, *REST['at'], REST['way'], REST['palm'], -6.0, 5.0, -10.0)
    top = {**trunk(stage, (0.9, 0.3, -1.5), -10.0, 18.0, -7.5, (-4.0, -10.0, 0.0), (-2.0, -12.0, 3.0)), **air('L', stage, 9.3, 33.8, 1.2, (0.08, 0.95, 0.30), (0.0, -0.30, 0.95), 4.0, 6.0)}
    down = {**trunk(stage, (-0.3, -5.4, 3.4), 47.0, -17.0, 4.0, (-6.0, 6.0, 0.0), (-10.0, 8.0, 0.0)), **claws('L', 2.4, 19.2, pitch=-4.0, yaw=-6.0, curl=-20.0, spread=5.0, thumb=-40.0)}
    wide = 12.4 if stage == 2 else 11.0  # (sunk, his face comes down beside it)
    keyed(c, [
        (27, 'smooth', {**trunk(stage, (0.5, -0.3, -0.8), -2.0, 9.0, -3.0, (-4.0, -5.0, 0.0), (-4.0, -7.0, 0.0)), **air('L', stage, 13.0, 17.0, 5.0, (0.45, 0.35, 0.80), (0.10, -0.90, 0.45), 14.0),
                         **air('R', stage, 11.0, 11.0, 6.5, (0.25, -0.85, 0.45), (-0.80, -0.40, 0.40), 8.0)}),
        (56, 'smooth', {**trunk(stage, (0.9, 0.2, -1.4), -9.0, 17.0, -7.0, (-4.0, -10.0, 0.0), (-2.0, -12.0, 3.0)), **air('L', stage, 9.5, 33.0, 2.0, (0.10, 0.92, 0.38), (0.0, -0.38, 0.92), 6.0, 5.0)}),
        (66, 'smooth', air('R', stage, 9.0, 12.5, 8.5, (0.25, -0.80, 0.55), (-0.50, -0.60, 0.60), 10.0)),
        (82, 'smooth', air('R', stage, 9.4, 11.0, 9.5, (0.25, -0.60, 0.76), (-0.30, -0.76, -0.50), 8.0)),
        (97, 'smooth', claws('R', wide, 11.0, pitch=9.0, yaw=20.0, curl=1.0)),
        (107, 'out', {**trunk(stage, (-0.3, -6.0, 3.6), 50.0, -19.0, 4.5, (-6.0, 7.0, 0.0), (-10.0, 9.0, 0.0)), **claws('L', 2.4, 19.3, pitch=-6.0, yaw=-6.0, curl=-22.0, spread=8.0, thumb=-45.0)}),
        (100, 'linear', claws('R', wide, 11.0, pitch=9.0, yaw=20.0, curl=1.0)),
        (n, 'smooth', {**trunk(stage, (-0.5, -5.6, 3.0), 47.0, -25.0, 3.0, (-6.0, 10.0, 0.0), (-10.0, 14.0, 0.0)), **claws('L', 2.4, 19.2, pitch=0.0, yaw=-6.0, curl=-14.0, spread=5.0, thumb=-30.0), **back}),
    ])
    dropped(c, 64, 102, top, down, (0.32, air('L', stage, 5.6, 25.0, 12.5, (-0.05, 0.55, 0.83), (0.0, -0.83, 0.55), -4.0, 6.0, -20.0)))
    keyed(c, [(56, 'smooth', {'feel': (-6.0, 10.0)}), (100, 'smooth', {'feel': (10.0, -8.0)}), (n, 'smooth', {'feel': (4.0, -6.0)}), (70, 'smooth', lids(0.02)), (104, 'smooth', lids(0.25)), (n, 'smooth', lids(pose.LIDS))])
    Feet(c).step('L', 58, 100, (0.0, 3.2), 2.8, stamp=True).planted()
    life.quake(c, 102, 1.0)
    c.mark(snd_heave=[8], snd_paw=[102])
    return life.lay(c, 0.6, 0.6, 0.8, 0.0, blink=False)


RAKES = ((-0.45, -0.15, -0.90), (-0.20, 0.90, 0.30))  # the way the right elbow points as its hand crosses him: standing, and sunk


def claw_2(stage):
    n = MOVES['cthulhu_claw_2']['frames']
    c = begun('cthulhu_claw_2', n, stage)
    first = claw(stage).at(MOVES['cthulhu_claw']['frames'])
    start = {k: first[k] for k in ('hips', 'hips_rot', 'spine1', 'spine2', 'chest', 'neck', 'head', 'feel', *(p + s for s in 'LR' for p in ('hand', 'way', 'palm', 'curl', 'spread', 'thumb')))}
    rake = lambda x, z, yaw, curl=-6.0: claws('R', x, z, pitch=5.0, yaw=yaw, curl=curl, spread=6.0, thumb=-20.0)  # noqa: E731
    up = 1.0 if stage == 2 else 0.0  # (sunk, his face is where the arm goes by: he throws his head up out of its way)
    keyed(c, [
        (0, 'smooth', start),
        (16, 'smooth', {**trunk(stage, (-0.6, -5.6, 2.8), 47.0, -27.0, 2.0, (-6.0, 10.0, 0.0), (-10.0, 14.0, 0.0)), **rake(13.0, 14.0, 34.0)}),
        (13, 'smooth', {**air('L', stage, 5.5, 12.0, 14.0, (0.10, -0.55, 0.83), (-0.10, -0.83, -0.55), 14.0)}),
        (30, 'smooth', claws('L', 12.6, 10.5, pitch=9.0, yaw=22.0, curl=1.0)),
        (33, 'cr', {**trunk(stage, (0.0, -5.4 + 9.0 * up, 2.4 - 2.4 * up), 48.0 - 38.0 * up, 2.0, 0.0, (-6.0 - 26.0 * up, 0.0, 0.0), (-10.0 - 20.0 * up, 0.0, 0.0)), **rake(0.6, 19.0, -8.0)}),
        (48, 'cr', {**trunk(stage, (0.7, -5.8 + 9.8 * up, 2.0 - 2.0 * up), 48.0 - 38.0 * up, 27.0, -2.0, (-6.0 - 32.0 * up, -8.0 + 9.0 * up, 0.0), (-10.0 - 20.0 * up, -12.0 + 9.0 * up, 0.0)), **rake(-10.4, 15.4, -52.0)}),
        (54, 'smooth', {**trunk(stage, (0.7, -6.2 + 10.0 * up, 1.6 - 1.6 * up), 49.0 - 38.0 * up, 28.0, -2.0, (-6.0 - 30.0 * up, -8.0 + 10.0 * up, 0.0), (-10.0 - 20.0 * up, -12.0 + 10.0 * up, 0.0)), **rake(-12.2 + 1.8 * up, 13.0 + 1.5 * up, -64.0 + 8.0 * up)}),
        (30.5 + 22.0 * up, 'linear', claws('L', 12.6, 10.5, pitch=9.0, yaw=22.0, curl=1.0)),  # (sunk, it bears him till the other is past it)
    ])
    c.key(0, elbowR=c.base['elbowR']).key(20, 'smooth', elbowR=c.base['elbowR']).key(38, 'smooth', elbowR=RAKES[stage == 2]).key(56, 'smooth', elbowR=RAKES[stage == 2]).key(72, 'smooth', elbowR=c.base['elbowR'])  # (sunk, it goes up and over as it crosses him)
    low = crouch(stage, 0.5)
    keyed(c, [(60 + 8 * up, 'smooth', {k: v for k, v in low.items() if k.endswith('L')}), (70, 'smooth', {k: v for k, v in low.items() if not k.endswith('L')}), (n - 16, 'smooth', low),
              (58, 'smooth', air('R', stage, -5.0, 5.5, 15.5, (-0.45, -0.40, 0.80), (0.05, -0.90, -0.42), 10.0)), (63, 'smooth', air('R', stage, 4.5, 6.0, 15.0, (0.05, -0.50, 0.86), (0.0, -0.86, -0.50), 12.0))])
    if stage == 2:  # (and he keeps it up till the arm is back)
        keyed(c, [(63, 'smooth', trunk(stage, (0.4, 2.0, 0.2), 14.0, 16.0, -1.0, (-30.0, -5.0, 0.0), (-28.0, -6.0, 0.0)))])
    keyed(c, [(16, 'smooth', {'feel': (6.0, -14.0)}), (48, 'smooth', {'feel': (8.0, 16.0)}), (62, 'smooth', {'feel': (0.0, 0.0)}), (20, 'smooth', lids(0.05)), (60, 'smooth', lids(0.3))])
    feet = Feet(c)
    if stage != 2:
        feet.at['L'] = feet.home['L'] + [0.0, 0.0, 3.2]
        c.key(0, footL=feet.at['L'])
        c.keys['footL'] = [k for k in c.keys['footL'] if not np.allclose(k[1], feet.home['L'])]
        feet.step('L', 52, 72, (0.0, 0.0), 1.2)
    feet.planted()
    life.quake(c, 18, 0.35)
    c.mark(snd_rake=[18, 30, 42])
    return life.lay(c, 0.6, 0.6, 0.8, 0.0, blink=False)


def seize(stage):
    n = MOVES['cthulhu_seize']['frames']
    c = begun('cthulhu_seize', n, stage)
    up = 1.0 if stage == 2 else 0.0  # (sunk, his claws come together where his face would be: he throws it up)
    pair = lambda *a, **k: {**air('L', stage, *a, **k), **air('R', stage, *a, **k)}  # noqa: E731
    keyed(c, [
        (36, 'smooth', {**trunk(stage, (0.0, -0.2, -0.8), -2.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-6.0, 0.0, 0.0)), **pair(15.5, 14.5, 4.0, (0.75, -0.15, 0.62), (-0.45, -0.45, 0.75), 4.0)}),
        (66, 'smooth', {**trunk(stage, (0.0, 0.2, -1.4), -8.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-6.0, 0.0, 0.0)), **pair(18.6, 17.5, 3.0, (0.86, 0.15, 0.48), (-0.45, -0.10, 0.88), -12.0, 7.0, -20.0)}),
        (74, 'smooth', {**trunk(stage, (0.0, 0.2, -1.5), -8.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-6.0, 0.0, 0.0)), **pair(18.8, 17.5, 2.6, (0.88, 0.15, 0.45), (-0.42, -0.10, 0.90), -14.0, 8.0, -24.0)}),
        (90, 'cr', {**pair(14.5, 9.0, 11.5, (0.40, -0.25, 0.88), (-0.88, -0.10, 0.45), -8.0, 7.0, -20.0)}),
        (102, 'cr', {**trunk(stage, (0.0, -5.0 + 14.0 * up, 2.4 - 3.0 * up), 46.0 - 30.0 * up, 0.0, 0.0, (-6.0 - 18.0 * up, 0.0, 0.0), (-10.0 - 16.0 * up, 0.0, 0.0)), **pair(7.6, 4.2, 13.2, (-0.22, -0.22, 0.95), (-0.97, 0.0, -0.22), 4.0, 5.0)}),
        (114, 'out', {**trunk(stage, (0.0, -5.6 + 14.0 * up, 2.6 - 3.4 * up), 49.0 - 33.0 * up, 0.0, 0.0, (-6.0 - 18.0 * up, 0.0, 0.0), (-10.0 - 16.0 * up, 0.0, 0.0)), **air('L', stage, 5.4, 4.0, 13.4, (-0.42, -0.22, 0.88), (-0.88, 0.0, -0.44), 24.0, 1.0, 16.0), **air('R', stage, 2.8, 4.0, 13.4, (-0.42, -0.22, 0.88), (-0.88, 0.0, -0.44), 24.0, 1.0, 16.0)}),
        (128, 'smooth', {**trunk(stage, (0.0, -5.4 + 5.0 * up, 1.2 - 1.0 * up), 42.0 - 10.0 * up, 0.0, 0.0, (-2.0 - 14.0 * up, 0.0, 0.0), (2.0 - 16.0 * up, 0.0, 0.0)), **pair(4.0, 6.6, 12.2, (-0.42, 0.10, 0.90), (-0.88, 0.10, -0.44), 26.0, 0.0, 18.0)}),
    ])
    spent(c, 146, n - 12)
    keyed(c, [(70, 'smooth', {'feel': (16.0, 0.0), 'feel_out': (0.24,), 'feel_curl': (1.6,)}), (104, 'smooth', {'feel': (20.0, 0.0), 'feel_out': (0.30,), 'feel_curl': (0.8,)}),
              (128, 'smooth', {'feel': (26.0, 0.0), 'feel_out': (0.02,), 'feel_curl': (2.2,)}), (146, 'smooth', {'feel': (0.0, 0.0), 'feel_out': (0.045,), 'feel_curl': (1.0,)}),
              (70, 'smooth', lids(0.0)), (112, 'smooth', lids(0.06)), (146, 'smooth', lids(0.3))])
    Feet(c).planted()
    life.quake(c, 104, 0.5)
    c.mark(snd_heave=[8], snd_paw=[103])
    return life.lay(c, 0.6, 0.6, 0.8, 0.2, blink=False)


def call(stage):
    n = MOVES['cthulhu_call']['frames']
    c = begun('cthulhu_call', n, stage)
    out = lambda k, up: {**hung('L', stage, (2.2 * k, 2.4 * k + up, -1.8 * k), curl=-12.0 * k, spread=5.0 * k), **hung('R', stage, (2.2 * k, 2.4 * k + up, -1.8 * k), curl=-12.0 * k, spread=5.0 * k)} if stage != 2 else {}  # noqa: E731
    keyed(c, [
        (12, 'smooth', {**trunk(stage, (0.0, -0.8, 0.2), 8.0, 0.0, 0.0, (4.0, 0.0, 0.0), (6.0, 0.0, 0.0)), **out(0.2, 0.0)}),
        (34, 'smooth', {**trunk(stage, (0.0, 0.3, -1.2), -13.0, 0.0, 0.0, (-10.0, 0.0, 0.0), (-20.0, 0.0, 0.0)), **out(1.0, 0.0)}),
        (46, 'out', {**trunk(stage, (0.0, 0.2, -0.6), -9.0, 0.0, 0.0, (-14.0, 0.0, 0.0), (-26.0, 0.0, 0.0)), **out(1.25, 0.6)}),
        (62, 'smooth', {**trunk(stage, (0.0, -0.2, 0.2), -2.0, 0.0, 0.0, (-12.0, 0.0, 0.0), (-22.0, 0.0, 0.0)), **out(1.0, 0.0)}),
        (82, 'smooth', {**trunk(stage, (0.0, -0.5, 0.2), 4.0, 0.0, 0.0, (2.0, 0.0, 0.0), (4.0, 0.0, 0.0)), **out(0.2, 0.0)}),
    ])
    keyed(c, [(12, 'smooth', {'feel_out': (0.03,), 'feel_curl': (0.6,), 'feel': (-4.0, 0.0)}), (34, 'smooth', {'feel_out': (0.10,), 'feel_curl': (0.4,), 'feel': (0.0, 0.0)}),
              (42, 'out', {'feel_out': (0.62,), 'feel_curl': (2.0,), 'feel': (18.0, 0.0)}), (60, 'smooth', {'feel_out': (0.50,), 'feel_curl': (1.6,), 'feel': (12.0, 0.0)}),
              (84, 'smooth', {'feel_out': (0.05,), 'feel_curl': (1.1,), 'feel': (0.0, 0.0)}), (24, 'smooth', lids(0.7)), (38, 'smooth', lids(0.0)), (62, 'smooth', lids(0.04)), (84, 'smooth', lids(pose.LIDS))])
    c.key(0, morph_swell=(0.0,)).key(33, 'smooth', morph_swell=(1.0,)).key(40, 'smooth', morph_swell=(0.85,)).key(62, 'smooth', morph_swell=(0.12,)).key(n, 'smooth', morph_swell=(0.0,))
    keyed(c, [(34, 'smooth', wing(fold.HALF, pose.WINGS[stage], 0.45 if stage == 0 else 0.0, at=(0.6, 1.2, 0.0))), (60, 'smooth', wing(fold.HALF, pose.WINGS[stage], 0.6 if stage == 0 else 0.2))])

    def layer(f, ch):
        k = ramp(f, 36, 42) * (1.0 - ramp(f, 56, 68))
        for i, b in enumerate(('chest', 'neck', 'head')):
            ch.add(b, (0.7 * k * sin(tau * f / 5.0 - i), 0.0, 0.5 * k * sin(tau * f / 6.0 - i)))
        ch.add('feel', (3.0 * k * sin(tau * f / 6.0), 3.0 * k * cos(tau * f / 7.0)))
        for s in 'LR':
            ch.add(f'wing{s}_cup', (0.0, 5.0 * k * sin(tau * f / 7.0)))
        ch.add('morph_swell', 0.10 * k * sin(tau * f / 5.0))
    c.layer(layer)
    Feet(c).planted()
    c.mark(snd_breath=[8])
    return life.lay(c, 0.2, 0.3, 1.0, 0.4, blink=False)


def surge(stage):
    n = MOVES['cthulhu_surge']['frames']
    c = begun('cthulhu_surge', n, stage)
    pair = lambda *a, **k: {**air('L', stage, *a, **k), **air('R', stage, *a, **k)}  # noqa: E731
    keyed(c, [
        (24, 'smooth', {**trunk(stage, (0.0, -1.6, -2.0), 6.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-8.0, 0.0, 0.0)), **pair(15.0, 9.5, -2.5, (0.55, -0.70, 0.30), (-0.20, 0.25, 0.95), -6.0, 4.0, -14.0)}),
        (29, 'smooth', {**trunk(stage, (0.0, -1.8, -2.2), 7.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-8.0, 0.0, 0.0)), **pair(15.0, 9.0, -3.0, (0.55, -0.72, 0.25), (-0.20, 0.25, 0.95), -8.0, 5.0, -16.0)}),
        (39, 'cr', pair(13.0, 4.5, 7.0, (0.42, -0.35, 0.80), (-0.20, 0.10, 0.97), -8.0, 6.0, -20.0)),
        (48, 'cr', {**KNEES, **trunk(stage, (0.0, -4.8, 1.6), 50.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-10.0, 0.0, 0.0)), **pair(9.0, 5.2, 15.0, (0.12, 0.35, 0.93), (-0.05, -0.93, 0.35), -14.0, 7.0, -24.0)}),
        (56, 'out', {**KNEES, **trunk(stage, (0.0, -5.4, 0.2), 62.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-12.0, 0.0, 0.0)), **claws('L', 9.6, 19.0, pitch=2.0, yaw=8.0, curl=-10.0, spread=5.0), **claws('R', 9.6, 19.0, pitch=2.0, yaw=8.0, curl=-10.0, spread=5.0)}),
    ])
    spent(c, 76, n - 14)
    keyed(c, [(28, 'smooth', {'feel': (-14.0, 0.0), 'feel_curl': (0.6,)}), (52, 'cr', {'feel': (34.0, 0.0), 'feel_curl': (1.4,)}), (70, 'smooth', {'feel': (-4.0, 0.0), 'feel_curl': (1.0,)}),
              (28, 'smooth', wing(pose.WINGS[stage], fold.HALF, 0.5 if stage == 0 else 0.0, at=(-0.8, 1.0, -0.8))), (52, 'cr', wing(pose.WINGS[stage], fold.HALF, 0.45 if stage == 0 else 0.2, at=(0.4, 0.8, 0.4), cup=(8.0, 6.0))), (72, 'smooth', wing(pose.WINGS[stage], fold.HALF, 0.45 if stage == 0 else 0.2, at=(0.4, 1.0, -0.4))),
              (26, 'smooth', lids(0.05)), (76, 'smooth', lids(0.3))])
    Feet(c).planted()
    life.quake(c, 54, 0.6)
    c.mark(snd_heave=[4], snd_wave=[44])
    return life.lay(c, 0.5, 0.5, 0.8, 0.0, blink=False)


def fall(stage):
    n = MOVES['cthulhu_fall']['frames']
    c = begun('cthulhu_fall', n, stage)
    pair = lambda *a, **k: {**air('L', stage, *a, **k), **air('R', stage, *a, **k)}  # noqa: E731
    up = 3.2 if stage == 2 else 0.0  # (sunk, he hauls himself up out of the stones as far as he can)

    def body(hips, bend, *more):
        k = trunk(stage, hips, bend, *more)
        k['hips'] = np.asarray(k['hips'], float) + [0.0, up * max(0.0, hips[1] + 1.0) / 2.2 if stage == 2 else 0.0, 0.0]
        return k
    top = {**body((0.0, 1.2, -1.8), -17.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-6.0, 0.0, 0.0)), **pair(12.6, 31.8, 0.6, (0.35, 0.90, 0.28), (-0.10, -0.30, 0.95), -6.0, 7.0, -18.0)}
    leant = {**body((0.0, -1.0, 1.2), 14.0, 0.0, 0.0, (-10.0, 0.0, 0.0), (-10.0, 0.0, 0.0)), **pair(13.4, 24.0, 12.0, (0.25, 0.30, 0.92), (-0.05, -0.93, 0.32), -8.0, 7.0, -24.0)}
    down = {**body((0.0, -9.2, 5.0), 82.0, 0.0, 0.0, (-16.0, 0.0, 0.0), (-22.0, 0.0, 0.0)), **claws('L', 13.4, 19.6, pitch=-4.0, yaw=16.0, curl=-18.0, spread=7.0, thumb=-40.0), **claws('R', 13.4, 19.6, pitch=-4.0, yaw=16.0, curl=-18.0, spread=7.0, thumb=-40.0)}
    keyed(c, [
        (24, 'smooth', {**body((0.0, -2.6, 0.0), 14.0, 0.0, 0.0, (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)), **pair(12.0, 9.0, 8.0, (0.30, -0.65, 0.70), (-0.20, -0.70, -0.65), 12.0)}),
        (50, 'smooth', {**body((0.0, 1.2, -2.0), -16.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-6.0, 0.0, 0.0)), **pair(12.5, 31.0, 1.0, (0.35, 0.86, 0.36), (-0.10, -0.40, 0.92), -4.0, 6.0, -14.0)}),
        (129, 'out', {**body((0.0, -10.2, 5.2), 87.0, 0.0, 0.0, (-16.0, 0.0, 0.0), (-24.0, 0.0, 0.0)), **claws('L', 14.0, 19.8, pitch=-6.0, yaw=18.0, curl=-20.0, spread=8.0, thumb=-45.0), **claws('R', 14.0, 19.8, pitch=-6.0, yaw=18.0, curl=-20.0, spread=8.0, thumb=-45.0)}),
        (138, 'smooth', {**body((0.0, -10.0, 4.6), 85.0, 0.0, 0.0, (-16.0, 0.0, 0.0), (-22.0, 0.0, 0.0)), **claws('L', 14.0, 19.8, pitch=0.0, yaw=18.0, curl=-10.0, spread=5.0), **claws('R', 14.0, 19.8, pitch=0.0, yaw=18.0, curl=-10.0, spread=5.0)}),
        (152, 'smooth', body((0.0, -5.4, 0.2), 76.0, 0.0, 0.0, (-12.0, 0.0, 0.0), (-20.0, 0.0, 0.0))),  # (up over his ankles, and back on his haunches)
    ])
    dropped(c, 58, 120, top, down, (0.28, leant), 0.8)
    spent(c, 162, n - 12)
    open_ = pose.WINGS[max(stage, 1)]
    keyed(c, [(52, 'smooth', wing(pose.WINGS[stage], fold.OPEN, 0.45 if stage else 0.35, at=(-1.0, 0.8, -0.6))), (96, 'smooth', wing(open_, fold.OPEN, 0.3, at=(-1.2, 1.6, 0.0), cup=(-10.0, -7.0))),
              (118, 'smooth', wing(open_, fold.OPEN, 0.3, at=(-1.4, 1.8, 0.8), cup=(-14.0, -9.0))), (130, 'smooth', wing(open_, fold.OPEN, 0.3, at=(0.0, -2.0, 1.0), cup=(10.0, 8.0))), (156, 'smooth', wing(pose.WINGS[stage])),
              (56, 'smooth', {'feel': (10.0, 0.0), 'feel_out': (0.10,), 'feel_curl': (1.4,)}), (104, 'smooth', {'feel': (-26.0, 0.0), 'feel_out': (0.30,), 'feel_curl': (0.8,)}), (126, 'smooth', {'feel': (10.0, 0.0), 'feel_out': (0.55,), 'feel_curl': (0.6,)}),
              (156, 'smooth', {'feel': (0.0, 0.0), 'feel_out': (0.045,), 'feel_curl': (1.0,)}), (54, 'smooth', lids(0.0)), (112, 'smooth', lids(0.1)), (122, 'in', lids(0.95)), (138, 'smooth', lids(0.85)), (156, 'smooth', lids(0.3))])
    if stage != 2:
        c.key(96, 'smooth', **{'knee' + s: c.base['knee' + s] for s in 'LR'}).key(120, 'smooth', **{'knee' + s: np.array([1.3, 0.2, 0.6]) * MIRROR[s] for s in 'LR'})
    Feet(c).planted()
    life.quake(c, 120, 1.6, 15.0, 26.0, up=0.6)
    c.mark(snd_heave=[6], snd_mass=[120])
    return life.lay(c, 0.4, 0.4, 0.7, 0.0, blink=False)


BACK = {'at': (7.0, 7.4, -4.4), 'pole': (0.45, -0.75, -0.50), 'turn': (0.0, 26.0, 14.0), 'fan': (0.10, 40.0, 19.0), 'bend': (0.0, 0.0), 'cup': (-10.0, -5.0)}  # lifted behind him to beat
SIDE = {'at': (8.8, 4.8, 2.4), 'pole': (0.60, -0.75, -0.10), 'turn': (0.0, -30.0, -4.0), 'fan': (0.06, 34.0, 19.0), 'bend': (1.0, 2.0), 'cup': (-9.0, -8.0)}  # half way, bent back by the air they drive
BEAT = {'at': (9.05, 6.4, 3.0), 'pole': (0.75, -0.35, 0.10), 'turn': (0.0, -46.0, 10.0), 'fan': (0.08, 28.0, 12.0), 'bend': (11.0, 14.0), 'cup': (8.0, 10.0)}  # and brought down and round before him
OVER = {**BEAT, 'at': (9.0, 6.95, 2.8), 'pole': (0.75, -0.30, 0.10), 'turn': (0.0, -44.0, 13.0), 'fan': (0.08, 26.0, 12.0), 'bend': (9.0, 12.0)}  # (sunk, his arms are out on the stones: over them)


def wings(stage):
    n = MOVES['cthulhu_wings']['frames']
    c = begun('cthulhu_wings', n, stage, plain=stage == 1)
    keyed(c, [
        (40, 'smooth', {**trunk(stage, (0.0, -2.6, -0.2), 27.0, 0.0, 0.0, (-8.0, 0.0, 0.0), (-10.0, 0.0, 0.0)), **claws('L', 10.0, 11.5, pitch=14.0, yaw=14.0, curl=3.0), **claws('R', 10.0, 11.5, pitch=14.0, yaw=14.0, curl=3.0)}),
        (64, 'smooth', trunk(stage, (0.0, -2.8, -0.8), 25.0, 0.0, 0.0, (-10.0, 0.0, 0.0), (-13.0, 0.0, 0.0))),
        (106, 'smooth', trunk(stage, (0.0, -5.0, 1.6), 40.0, 0.0, 0.0, (-8.0, 0.0, 0.0), (-8.0, 0.0, 0.0))),
    ])
    spent(c, 130, n - 14)
    own, beat = pose.WINGS[stage], OVER if stage == 2 else BEAT
    for s, late in (('R', 0), ('L', 4)):  # (the right first and the left after it: the gust goes round before him from his right to his left)
        keyed(c, [(34, 'smooth', wing(own, BACK, 0.75, s)), (60, 'smooth', wing(BACK, s=s)), (68 + late // 2, 'smooth', wing(BACK, s=s, turn=(0.0, 3.0, 2.0))), (101 + late, 'cr', wing(SIDE, s=s)), (110 + late, 'cr', wing(beat, s=s)),
                  (118 + late, 'smooth', wing(beat, s=s, at=(0.6, -0.8, -0.6), turn=(0.0, 14.0, 0.0), cup=(3.0, 2.0))), (138, 'smooth', wing(own, s=s))])
    keyed(c, [(66, 'smooth', {'feel': (-6.0, 0.0)}), (96, 'smooth', {'feel': (-18.0, 0.0), 'feel_out': (0.08,)}), (109, 'cr', {'feel': (56.0, 0.0), 'feel_out': (0.62,), 'feel_curl': (0.5,)}), (130, 'smooth', {'feel': (0.0, 0.0), 'feel_out': (0.045,), 'feel_curl': (1.0,)}),
              (60, 'smooth', lids(0.05)), (100, 'smooth', lids(0.3)), (130, 'smooth', lids(0.3))])
    c.key(0, morph_billow=(0.0,)).key(64, 'smooth', morph_billow=(0.0,)).key(86, 'smooth', morph_billow=(-0.8,)).key(100, 'smooth', morph_billow=(-1.0,)).key(110, 'smooth', morph_billow=(0.5,)).key(130, 'smooth', morph_billow=(0.0,))
    Feet(c).planted()
    c.mark(snd_heave=[4], snd_wings=[24], snd_gust=[92])
    return life.lay(c, 0.5, 0.4, 0.8, 0.0, blink=False)


def rise(stage):
    n = MOVES['cthulhu_rise']['frames']
    c = begun('cthulhu_rise', n, stage, plain=stage == 1)
    pair = lambda *a, **k: {**air('L', stage, *a, **k), **air('R', stage, *a, **k)}  # noqa: E731
    rammed = lambda deep: {**claws('L', 7.0, 13.5, pitch=52.0, yaw=6.0, curl=6.0, high=-deep), **claws('R', 7.0, 13.5, pitch=52.0, yaw=6.0, curl=6.0, high=-deep)}  # noqa: E731
    keyed(c, [
        (18, 'smooth', {**trunk(stage, (0.0, -0.8, -1.0), 2.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-6.0, 0.0, 0.0)), **pair(9.5, 21.0, 9.0, (0.10, -0.35, 0.93), (0.0, -0.93, -0.35), 10.0, 5.0)}),
        (23, 'smooth', {**trunk(stage, (0.0, -0.7, -1.0), 1.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-6.0, 0.0, 0.0)), **pair(9.5, 21.5, 9.0, (0.10, -0.40, 0.92), (0.0, -0.92, -0.40), 10.0, 6.0)}),
        (40, 'in', {**KNEES, **trunk(stage, (0.0, -5.4, -1.8), 66.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-10.0, 0.0, 0.0)), **rammed(2.4)}),
        (50, 'out', {**KNEES, **trunk(stage, (0.0, -6.2, -2.2), 71.0, 0.0, 0.0, (-4.0, 0.0, 0.0), (-8.0, 0.0, 0.0)), **rammed(3.6)}),
        (62, 'smooth', {**KNEES, **trunk(stage, (0.0, -6.1, -2.6), 70.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-12.0, 0.0, 0.0)), **rammed(3.2)}),
    ])
    spent(c, 78, n - 10)
    keyed(c, [(20, 'smooth', {'feel': (12.0, 0.0), 'feel_curl': (1.8,)}), (42, 'smooth', {'feel': (-10.0, 0.0), 'feel_curl': (0.2,), 'feel_out': (0.20,)}), (76, 'smooth', {'feel': (0.0, 0.0), 'feel_curl': (1.0,), 'feel_out': (0.045,)}), (20, 'smooth', lids(0.05)), (44, 'smooth', lids(0.7)), (70, 'smooth', lids(0.3))])

    def layer(f, ch):  # (he bears down on what he has hold of, and it shakes him)
        k = ramp(f, 41, 46) * (1.0 - ramp(f, 58, 70))
        for i, b in enumerate(('spine1', 'spine2', 'chest', 'neck')):
            ch.add(b, (0.5 * k * sin(tau * f / 5.0 - 0.8 * i), 0.0, 0.8 * k * sin(tau * f / 6.0 - 0.8 * i)))
    c.layer(layer)
    Feet(c).planted()
    life.quake(c, 40, 0.8)
    c.mark(snd_heave=[2], snd_paw=[39], snd_grind=[42])
    return life.lay(c, 0.4, 0.4, 0.8, 0.0, blink=False)


WIDE = (17.0, 7.4, 4.0, (0.80, -0.10, 0.58), (0.05, -0.98, -0.12), -10.0, 7.0, -20.0)  # both arms out over the water, before they break it


def drown():
    """Both arms swept out and round over the water toward him, one behind the other, over and over, his whole trunk turning with them, while the mantle fills."""
    n = MOVES['cthulhu_drown']['frames']
    c = begun('cthulhu_drown', n, 2, plain=True)

    def layer(f, ch):
        k = ramp(f, 0, 26) * (1.0 - ramp(f, 66, n))
        end = ramp(f, 62, n)
        a = tau * f / 58.0
        for name, v in trunk(2, (0.0, -1.0 * k + 2.0 * end, 0.0), 14.0 * k - 8.0 * end, 15.0 * k * sin(a), 9.0 * k * cos(a), (0.0, 8.0 * k * sin(a), 0.0), (4.0 * k - 8.0 * end, 10.0 * k * sin(a), 0.0)).items():
            ch[name] = np.asarray(ch[name], float) + (np.asarray(v, float) - np.asarray(ch[name], float)) * ramp(f, 0, 22)
        for s, o in (('L', 0.0), ('R', 0.5 * tau)):
            sweep = {q: np.asarray(v, float) for q, v in held(s, (13.0 + 3.6 * cos(a + o), 5.4 + 1.6 * sin(a + o), 8.5 - 5.0 * sin(a + o)), (0.45, -0.42, 0.78), (-0.60, -0.70, -0.10), 6.0, 5.0).items()}
            wide = {q: np.asarray(v, float) for q, v in held(s, WIDE[:3], *WIDE[3:]).items()}
            for q in sweep:
                b = np.asarray(ch[q], float)
                ch[q] = b + (sweep[q] - b) * ramp(f, 0, 22)
                ch[q] = ch[q] + (wide[q] - ch[q]) * end
        ch['morph_swell'] = np.array([0.9 * ramp(f, 14, 80)])
        ch['feel'] = np.array([6.0 * k + 8.0 * end, 22.0 * k * sin(a - 0.7)])
        ch['feel_out'] = np.array([0.045 + 0.16 * k])
    c.layer(layer)
    c.mark(snd_drag=[8, 40], snd_breath=[30])
    return life.lay(c, 0.3, 0.6, 1.4, 0.0, blink=False)


def drown_burst():
    n = MOVES['cthulhu_drown_burst']['frames']
    c = begun('cthulhu_drown_burst', n, 2, plain=True)
    first = drown().at(MOVES['cthulhu_drown']['frames'])
    start = {k: first[k] for k in ('hips', 'hips_rot', 'spine1', 'spine2', 'chest', 'neck', 'head', 'morph_swell', 'feel', 'feel_out', *(p + s for s in 'LR' for p in ('hand', 'way', 'palm', 'curl', 'spread', 'thumb')))}
    pair = lambda *a, **k: {**held('L', *a, **k), **held('R', *a, **k)}  # noqa: E731
    top = {**trunk(2, (0.0, 14.0, -0.8), -14.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-10.0, 0.0, 0.0)), **pair((15.5, 13.0, 3.0), (0.66, 0.60, 0.46), (0.05, -0.62, 0.78), -10.0, 8.0, -20.0)}
    down = {**trunk(2, (0.0, -4.0, 2.0), 46.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-8.0, 0.0, 0.0)), **claws('L', 14.2, 11.0, pitch=-4.0, yaw=34.0, curl=-18.0, spread=8.0, thumb=-40.0), **claws('R', 14.2, 11.0, pitch=-4.0, yaw=34.0, curl=-18.0, spread=8.0, thumb=-40.0)}
    keyed(c, [
        (0, 'smooth', start),
        (30, 'out', {**trunk(2, (0.0, -8.0, 2.2), 56.0, 0.0, 0.0, (-6.0, 0.0, 0.0), (-10.0, 0.0, 0.0)), **claws('L', 14.4, 11.2, pitch=-6.0, yaw=34.0, curl=-20.0, spread=9.0, thumb=-45.0), **claws('R', 14.4, 11.2, pitch=-6.0, yaw=34.0, curl=-20.0, spread=9.0, thumb=-45.0)}),
        (24, 'smooth', {'morph_swell': (0.1,), 'feel': (-8.0, 0.0), 'feel_out': (0.55,)}), (44, 'smooth', {'morph_swell': (0.0,), 'feel': (0.0, 0.0), 'feel_out': (0.045,)}),
    ])
    dropped(c, 8, 22, top, down, gain=0.5)
    spent(c, 48, n - 16)
    keyed(c, [(8, 'smooth', wing(fold.SUNKEN, fold.OPEN, 0.6, at=(-1.2, 0.8, 0.0))), (20, 'smooth', wing(fold.SUNKEN, fold.OPEN, 0.6, at=(-1.6, 1.0, 0.0), cup=(-10.0, -8.0))), (30, 'smooth', wing(fold.SUNKEN, at=(0.0, -1.6, 1.0), cup=(8.0, 8.0))), (48, 'smooth', wing(fold.SUNKEN)),
              (10, 'smooth', lids(0.0)), (24, 'smooth', lids(0.7)), (48, 'smooth', lids(0.3))])
    life.quake(c, 22, 1.0)
    c.mark(snd_paw=[22], snd_wave=[21])
    return life.lay(c, 0.4, 0.4, 0.8, 0.0, blink=False)


BY_PHASE = {feelers: (0, 1, 2), claw: (0, 1, 2), claw_2: (0, 1, 2), seize: (0, 2), call: (0, 1, 2), surge: (0, 1, 2), fall: (0, 1, 2), wings: (1, 2), rise: (1, 2)}


def struck_at(c):
    """The frames the game's blow is live in (build/game.json), marked on its clip: what the picture is held to and check.py reads."""
    hit = MOVES[c.name.split('@')[0]].get('hit')
    if hit:
        c.mark(hit0=hit['window'][0], hit1=hit['window'][1])
    return c


def clips():
    return [struck_at(c) for c in [make(stage) for make, stages in BY_PHASE.items() for stage in stages] + [drown(), drown_burst()]]
