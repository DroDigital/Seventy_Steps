"""
The Thing in Curwen's Pits: its three blows (their numbers data/bossMovesMiddle.ts; its table docs/CREATURE_REVIEWS.md §21, decided
2026-12-07: both kept, numbers kept), each on its move's frames, what strikes inside the game's hit sphere on every frame the simulation
opens it (check.py). The tale shows neither (invented, fitting: the sheet); it gives the leap ("something dark was leaping clumsily and
frantically up and down") and the teeth ("the sound of crunching teeth"). The reach: it crouches down into its well with the long limb
drawn up and back, leaps, and the limb is flung out over the rim and lashed across before it from its right to its left; the teeth
snap after it as it falls back. The thrash: it heaves itself up in the well's mouth with its limbs raised and flails them round the
rim from its right, the half-made hand first and the long limb after, its trunk wrung round with them; the stump beats at the air.
The leap (2027-01-02): it sinks to the bottom of its crouch, leaps the highest it can with its limbs thrown up after it, and falls back
across its well's lip with its limbs slapped down before it ("slippery thumping"), lifts from the blow, slides and drags itself in.
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre
from keykit import Clip

from curwen_pit_thing_clips import GAME, channels, leap, pose


def aim(share, at):
    """A limb's throw (curwen_pit_thing.solve): its share and the point in the model's frame."""
    return np.array([share, *np.asarray(at, float)])


WIDE = (1.8, 0.9, 0.5)  # where the thrash's long limb is drawn out to before it sweeps (its left, up, before it)


def swept(a, b, t):
    """From a to b round the well's upright (bearing, distance out and height each eased), not straight across before its face."""
    ang = lambda p: np.arctan2(p[0], p[2])
    da = (ang(b) - ang(a) + np.pi) % (2 * np.pi) - np.pi
    r = (1 - t) * np.hypot(a[0], a[2]) + t * np.hypot(b[0], b[2])
    g = ang(a) + t * da
    return np.array([r * np.sin(g), (1 - t) * a[1] + t * b[1], r * np.cos(g)])


def rot_y(p, deg):
    """A point turned `deg` about the well's upright (a yaw's way: toward +x)."""
    a = np.radians(deg)
    return np.array([p[0] * np.cos(a) + p[2] * np.sin(a), p[1], -p[0] * np.sin(a) + p[2] * np.cos(a)])


def beyond(hit, f, past):
    """The hit sphere's centre on frame f, carried `past` metres further out from the well along the ground."""
    c = centre(hit, f)
    flat = np.array([c[0], 0.0, c[2]])
    return c + flat / max(np.linalg.norm(flat), 1e-6) * past


def pit_reach(sk, mod):
    m = GAME['moves']['pit_reach']
    F, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('pit_reach', F, base=b)
    rest = channels(b)
    c.key(0, **rest)
    coil = mod.lay(sk, pose(rest, hulk=(12, 0, 0), pith_at=(0, -0.16, 0)), {
        'longA': (0.45, 0.75, -0.5), 'longB': (0.1, 0.6, 0.8), 'longC': (-0.2, 0.1, 1.0), 'longD': (-0.3, -0.6, 0.7), 'longE': (-0.1, -0.9, 0.3)})
    crouched = pose(rest, hulk=(12, -8, 0), crown=(8, -6, 0), maw=(-6, 0, 0), pith_at=(0, -0.16, 0), handA=(10, 0, 0), handC=(20, 0, 0))
    c.key(14, ease='smooth', **dict(crouched, **coil))  # down into its well, the long limb drawn up and back over its shoulder
    c.key(h0 - 9, ease='smooth', **dict(crouched, **coil, pith_at=np.array([0.0, -0.2, -0.03]), hulk=np.array([14.0, -12.0, 0.0])))  # held, coiled
    up = pose(rest, hulk=(-14, -32, 0), crown=(-12, -4, 0), maw=(24, 0, 0), handA=(-20, 0, -15), handB=(-15, 0, 0))
    c.key(h0 - 5, ease='out', **dict(up, **coil, pith_at=leap(0.3), longAim=aim(0.3, beyond(hit, h0, 0.25) + [0.0, 1.4, -0.4])))  # the leap, the limb flung
    c.key(h0 - 3, ease='linear', **dict(up, **coil, pith_at=leap(0.4), longAim=aim(0.6, beyond(hit, h0, 0.25) + [0.0, 0.6, 0.0])))  # over the rim
    for f in range(h0, h1 + 1):
        u = (f - h0) / (h1 - h0)
        lunge = pose(rest, hulk=(-6 + 14 * u, -38 + 56 * u, 0), crown=(-8 + 6 * u, -4 + 10 * u, 0), maw=(30, 0, 0), handA=(-20, 0, -15), handB=(-15, 0, 0))
        c.key(f, ease='linear', **dict(lunge, **coil, pith_at=leap(0.46 + 0.04 * u), longAim=aim(1.0, beyond(hit, f, 0.25))))  # lashed across, right to left
    bite = pose(rest, hulk=(24, 14, 0), crown=(22, 8, 0), maw=(-4, 0, 0), handA=(-10, 0, -10))
    c.key(h1 + 5, ease='in', **dict(bite, pith_at=leap(0.3), longAim=aim(0.6, beyond(hit, h1, 0.1) + [0.0, -0.4, -0.2])))  # the teeth after it
    c.key(h1 + 9, ease='out', **dict(bite, maw=np.array([22.0, 0.0, 0.0]), pith_at=leap(0.1), longAim=aim(0.25, [1.4, 0.2, 1.2])))
    c.key(h1 + 13, ease='in', **dict(bite, maw=np.array([-4.0, 0.0, 0.0]), pith_at=leap(-0.08), longAim=aim(0.0, [1.4, 0.2, 1.2])))  # crunch
    c.key(h1 + 22, ease='smooth', **pose(rest, hulk=(8, 6, 0), crown=(4, 2, 0), maw=(6, 0, 0), pith_at=(0, -0.06, 0), longD=(8, 0, 0)))  # fallen back
    c.key(F, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 2)
    return c


def pit_thrash(sk, mod):
    m = GAME['moves']['pit_thrash']
    F, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('pit_thrash', F, base=b)
    rest = channels(b)
    c.key(0, **rest)
    risen = pose(rest, hulk=(-8, 22, 0), crown=(-10, 8, 0), maw=(18, 0, 0), pith_at=leap(0.16), stump=(-20, 0, 15))
    raised = mod.lay(sk, risen, {'longA': (0.6, 0.7, -0.4), 'longB': (0.5, 0.8, 0.1), 'longC': (0.2, 0.9, 0.3), 'longD': (-0.2, 0.9, 0.3), 'longE': (-0.5, 0.6, 0.4),
                                 'handA': (-0.7, 0.7, -0.2), 'handB': (-0.6, 0.6, -0.5), 'handC': (-0.4, 0.4, -0.8)})
    c.key(16, ease='smooth', **dict(risen, **raised))  # heaved up in the well's mouth, its limbs raised, wrung round to its left
    c.key(h0 - 8, ease='smooth', **dict(risen, **raised, hulk=np.array([-10.0, 26.0, 0.0]), pith_at=leap(0.2)))
    split = h0 + 5  # the hand strikes before this frame, the long limb from it
    for f in range(h0 - 7, h1 + 1):
        u = max(0.0, (f - h0) / (h1 - h0))
        yaw = np.interp(f, [h0 - 8, h0 - 2, h0 + 3, h0 + 4, h0 + 5, h0 + 6, h1], [26.0, 20.0, 12.0, -36.0, -36.0, -36.0, 34.0])  # wrung round to its right to bring the long limb over, then left
        lean = np.interp(f, [h0 - 8, h0 - 2, h0 + 2, h0 + 4, h0 + 7, h1], [-10.0, -8.0, 4.0, 18.0, 18.0, 4.0])
        heave = leap(float(np.interp(f, [h0 - 8, h0 - 2], [0.2, 0.24]))) + [0.0, 0.0, float(np.interp(f, [h0 - 2, h0 + 2, h0 + 4, h0 + 7, h1], [0.0, 0.06, 0.1, 0.1, 0.0]))]
        trunk = pose(rest, hulk=(lean, yaw, 0), crown=(-12, 0.4 * yaw, 0), maw=(26, 0, 0), pith_at=heave, stump=(-30 + 60 * u, 0, 20))
        flung = np.clip((f - (h0 + 4)) / 3, 0.0, 1.0)  # the hand, having struck, carried round with the trunk, then flung on up and out at its right
        struck = rot_y(beyond(hit, min(max(f, h0), h0 + 3), 0.0), yaw - 12.0 if f > h0 + 3 else 0.0)
        hand = aim(float(np.clip((f - (h0 - 7)) / 6, 0.0, 1.0)), struck * (1 - flung) + np.array([-1.5, 1.9, 0.2]) * flung)
        out = np.clip((f - (h0 + 1)) / 3, 0.0, 1.0)  # the long limb drawn out wide at its left first, then swept in at the sphere
        long = aim(float(np.clip((f - (h0 - 3)) / 4, 0.0, 1.0)), swept(np.array(WIDE), beyond(hit, max(f, split - 1), 0.0), out))
        c.key(f, ease='linear', **dict(trunk, **raised, handAim=hand, longAim=long))  # (the limbs' keys held as raised: each swung from there)
    down = mod.lay(sk, pose(rest, hulk=(14, -22, 0), pith_at=(0, 0.04, 0)), {'longA': (0.85, -0.45, -0.25), 'longB': (0.8, -0.35, -0.5), 'longC': (0.6, -0.3, -0.75),
                                                                           'longD': (0.2, -0.2, -1.0), 'longE': (-0.1, -0.1, -1.0)})
    after = pose(rest, hulk=(14, -22, 0), crown=(8, -6, 0), maw=(4, 0, 0), pith_at=(0, 0.04, 0), stump=(10, 0, -10))
    c.key(h1 + 8, ease='in', **dict(after, **down))  # flung down on the floor at its left, behind it
    c.key(h1 + 18, ease='smooth', **dict(after, **down, hulk=np.array([6.0, -10.0, 0.0]), pith_at=np.array([0.0, -0.05, 0.0])))
    c.key(F, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c


def pit_leap(sk, mod):
    m = GAME['moves']['pit_leap']
    F, (h0, h1) = m['frames'], m['hit']['window']
    b = mod.base(sk)
    c = Clip('pit_leap', F, base=b)
    rest = channels(b)
    c.key(0, **rest)
    low = pose(rest, hulk=(17, 8, 0), crown=(14, 6, 0), maw=(-5, 0, 0), stump=(12, 0, -6))
    drawn = mod.lay(sk, dict(low, pith_at=np.array([0.0, -0.3, 0.0])), {
        'longA': (0.72, 0.2, 0.45), 'longB': (0.5, -0.5, 0.7), 'longC': (0.1, -0.35, 0.95), 'longD': (-0.25, -0.15, 0.95), 'longE': (-0.5, -0.05, 0.85),
        'handA': (-0.72, 0.1, 0.5), 'handB': (-0.3, -0.6, 0.72), 'handC': (0.1, -0.5, 0.86)})
    c.key(15, ease='smooth', **dict(low, **drawn, pith_at=np.array([0.0, -0.27, 0.0])))  # down into its well, its limbs drawn in under it
    c.key(25, ease='smooth', **dict(low, **drawn, hulk=low['hulk'] + [3, -11, 0], pith_at=np.array([0.0, -0.36, -0.03])))  # shifting there, lower yet
    up = pose(rest, hulk=(-13, -6, 0), crown=(-14, -5, 0), maw=(24, 0, 0), stump=(-32, 0, 16))
    thrown = mod.lay(sk, dict(up, pith_at=leap(0.5)), {
        'longA': (0.66, 0.62, 0.1), 'longB': (0.42, 0.85, 0.2), 'longC': (0.18, 0.95, 0.2), 'longD': (0.1, 0.8, -0.5), 'longE': (0.3, 0.2, -0.9),
        'handA': (-0.74, 0.5, 0.15), 'handB': (-0.45, 0.85, 0.1), 'handC': (-0.3, 0.7, -0.6)})
    c.key(h0 - 12, ease='out', **dict(up, **thrown, pith_at=leap(0.44)))  # it leaps, its limbs thrown up after it
    late = mod.lay(sk, dict(up, pith_at=leap(0.5)), {
        'longA': (0.72, 0.55, 0.3), 'longB': (0.4, 0.7, 0.6), 'longC': (0.2, 0.85, 0.5), 'longD': (0.12, 0.95, 0.15), 'longE': (0.2, 0.9, -0.3),
        'handA': (-0.76, 0.4, 0.45), 'handB': (-0.42, 0.7, 0.58), 'handC': (-0.2, 0.9, 0.2)})
    c.key(h0 - 7, ease='smooth', **dict(up, **late, hulk=up['hulk'] + [9, 3, 0], pith_at=leap(0.52)))  # hangs an instant at its height, tipping over
    fallen = pose(rest, hulk=(42, 4, 0), crown=(20, 3, 0), maw=(2, 0, 0), stump=(6, 0, 4))
    c.key(h0, ease='in', **dict(fallen, pith_at=np.array([0.0, 0.02, 0.2]), longAim=aim(0.75, [0.95, 0.2, 2.3]), handAim=aim(0.75, [-0.85, 0.2, 1.9])))  # across the lip
    c.key(h0 + 3, ease='out', **dict(fallen, hulk=fallen['hulk'] + [4, 1, 0], maw=np.array([-5.0, 0.0, 0.0]), pith_at=np.array([0.0, -0.05, 0.26]),
                                     longAim=aim(0.75, [1.0, 0.12, 2.35]), handAim=aim(0.75, [-0.9, 0.12, 1.9])))  # its weight after it, the teeth shut on it
    c.key(h0 + 10, ease='smooth', **dict(fallen, hulk=fallen['hulk'] + [-13, -5, 3], crown=fallen['crown'] + [-10, -3, 0], maw=np.array([15.0, 0.0, 0.0]), pith_at=np.array([0.0, 0.06, 0.17]),
                                         longAim=aim(0.55, [1.0, 0.24, 2.2]), handAim=aim(0.5, [-0.9, 0.24, 1.8])))  # thrown up again a little by it
    c.key(h0 + 18, ease='in', **dict(fallen, hulk=fallen['hulk'] + [-5, -9, -3], crown=fallen['crown'] + [-4, -4, 0], maw=np.array([5.0, 0.0, 0.0]), pith_at=np.array([0.03, -0.06, 0.18]),
                                     longAim=aim(0.45, [0.95, 0.16, 2.1]), handAim=aim(0.35, [-0.85, 0.16, 1.7])))  # and down, slithering to one side
    c.key(h0 + 32, ease='smooth', **pose(rest, hulk=(12, -7, -3), crown=(1, -6, 0), maw=(7, 0, 0), pith_at=(0.02, -0.13, 0.05), longD=(7, 0, 0), handA=(5, 0, 3)))  # dragged in
    c.key(F, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 13)
    return c


def blows():
    return (pit_reach, pit_thrash, pit_leap)
