"""
How the Crawling Chaos comes, and how it goes (docs/creature_models/nyarlathotep.md, Phase 20e). It comes out of the Pharaoh: on the frames of his own clip
`phase` (nyarlathotep_beats.py), that what he leaves standing plays, the grey cloth is there small in his white linen and grows through it, the face is in
another hand when the crown's light goes out, and it stands up. It goes as he does: he holds his face up once more in one of the hands, and it smiles; and it
climbs down hand under hand into its own shadow, the one with the face last.
"""

from __future__ import annotations

from math import sin

import numpy as np

import nyarlathotep_beats as beat
import nyarlathotep_eldritch_kit as kit
import nyarlathotep_eldritch_pieces as at
import nyarlathotep_eldritch_rig as rig_
from nyarlathotep_eldritch_blows import ROOTS, _thrown, _unit
from nyarlathotep_eldritch_kit import ARMS, FLOOR, FREE, REST, STOOP, WRIST, arm, held, lives, put, rung, smooth

BEARER = at.BEARER
SMALL = 0.40  # what there is of it in the Pharaoh's robe


def _wrist_for(face, p, n, size):
    """Where the bearing hand's wrist is for the middle of the face to be at a place, its fingers going `p` and its palm facing `n`: the hand `size` as large
    as it will be, the face as large as it ever was (nyarlathotep_eldritch_pose.py)."""
    wrist = rig_.arm_joints(BEARER)[2]
    _, d, face_, side = at.frame(BEARER)
    off = at.held()[1] - face_ * at.OFF_PALM - wrist
    along, out, across = off @ d, off @ face_, off @ side
    p = np.asarray(_unit(p))
    n = np.asarray(_unit(np.asarray(n) - p * (np.asarray(n) @ p)))
    s = np.cross(n, p) * np.sign(np.cross(face_, d) @ side)
    return np.asarray(face, float) - (p * along + n * out + s * across) * size - n * at.OFF_PALM


def unmask():
    b = beat
    n = b.FRAMES
    e = kit.rest()
    c = kit.Chaos('nyar_unmask', n, base=e)
    keys = lambda name, *ks: [c.key(f, *ease, **{name: np.ravel(np.asarray(v, float))}) for f, v, *ease in ks]  # noqa: E731
    keys('grow', (0, 0.0), (b.FILLS - 26, 0.0), (b.FILLS, 0.26, 'in'), (b.COVERS, SMALL, 'smooth'), (b.DARK + 2, SMALL * 1.03, 'smooth'), (b.RISES - 10, 1.03, 'smooth'), (b.RISES + 6, 1.0, 'smooth'), (n, 1.0))
    for f, w, ease in ((0, dict(hips=(0, 0.05, -0.12), hips_rot=(0, 0, 0), spine=(2, 0, 0), chest=(4, 0, 0), hood=(10, 0, 0)), 'cr'),
                       (b.DARK, dict(hips=(0, 0.05, -0.16), hips_rot=(1, 0, 0), spine=(4, 0, 0), chest=(9, 0, 0), hood=(26, 0, 0)), 'smooth'),
                       (b.DARK + 16, dict(hips=(0.05, -0.30, -0.10), hips_rot=(7, 3, 2), spine=(20, 4, 0), chest=(24, 6, 2), hood=(34, 6, 6)), 'smooth'),
                       (b.DARK + 36, dict(hips=(-0.05, -0.10, -0.24), hips_rot=(2, -4, -3), spine=(6, -5, -3), chest=(8, -7, -4), hood=(-4, -10, -9)), 'smooth'),
                       (b.RISES - 6, dict(hips=(0.0, 0.12, -0.22), hips_rot=(-3, 0, 0), spine=(-3, 0, 0), chest=(-4, 0, 0), hood=(-18, 0, 5)), 'smooth'), (n, STOOP, 'smooth')):
        c.key(f, ease, **{k: np.asarray(v, float) for k, v in w.items()})
    # its arms: out of the cloth one after another, each from where it is into the air, and to its place
    order = (BEARER, 9, 0, 5, 1, 8, 4, 3, 7, 6)
    for i, k in enumerate(order):
        f0 = b.FILLS - 4 if k == BEARER else b.COVERS + 2 + 7 * i
        c.key(0, **{f'z{k}': (0.0,)}).key(f0, **{f'z{k}': (0.0,)}).key(f0 + 15, 'out', **{f'z{k}': (1.0,)}).key(n, **{f'z{k}': (1.0,)})
        if k == BEARER:
            continue
        flung = _thrown(k, 0.25, 0.96, 6.0) if k < 6 else {**REST[k], 'c': (6.0,), 's': (10.0,)}
        lies = {**REST[k], **{q: (v if np.ndim(v) else (v,)) for q, v in flung.items()}}
        for f, w, ease in ((0, {**lies, 'c': (90.0,), 's': (0.0,)}, 'cr'), (f0 + 6, {**lies, 'c': (80.0,), 's': (0.0,)}, 'cr'), (f0 + 21, lies, 'out'), (min(f0 + 42, n - 12), REST[k], 'smooth'), (n, REST[k], 'cr')):
            c.key(f, ease, **put(k, w))
    # and the one that has the face
    p, nn = (0.10, 0.93, -0.12), (0.0, -0.10, 0.99)
    looks = {**REST[BEARER], 'e': (0.75, -0.75, -0.10), 'p': p, 'n': nn, 'c': (26.0,), 's': (8.0,), 'd': (0.0,) * 6, 'ride': (0.0,)}

    def bears(f, face):  # (led in the model's space as it will be: what there is of it is drawn small about the floor)
        size = float(np.interp(max(f, b.DARK - 8), *_track(c, 'grow')))
        return {**looks, 'a': tuple(_wrist_for(face, p, nn, size) / max(size, 0.05))}
    mid = np.asarray(b.HELD, float)
    for f, face in ((0, mid), (b.DARK - 8, mid), (b.DARK, mid), (b.DARK + 4, mid)):
        c.key(f, **put(BEARER, bears(f, face)))
    up = {**looks, 'a': (0.62, 3.05, 1.75), 'p': (-0.10, 0.90, 0.25), 'n': (0.0, -0.30, 0.95)}
    away = {**looks, 'a': (0.62, 3.30, 1.10), 'p': (-0.55, 0.80, -0.05), 'n': (-0.30, 0.10, -0.94), 'c': (52.0,), 'ride': (1.0,)}
    c.key(b.DARK + 34, 'smooth', **put(BEARER, up)).key(b.RISES - 20, 'smooth', **put(BEARER, {**up, 'a': (0.60, 3.15, 1.70)})).key(b.RISES - 4, 'in', **put(BEARER, away)).key(n, 'smooth', **put(BEARER, REST[BEARER]))
    keys('face_z', (0, 0.0), (b.DARK - 0.01, 0.0), (b.DARK, 1.0), (b.RISES - 6, 1.0), (b.RISES + 1, 0.0, 'in'), (n, 0.0))
    small = np.ones(at.CREEPERS)
    c.key(0, creepz=small * 0).key(b.COVERS, creepz=small * 0)
    c.key(b.COVERS + 34, 'smooth', creepz=small).key(n, creepz=small)
    for ch_ in ('sweep', 'bell', 'twirl', 'capeL', 'capeR', 'scale_hood', 'root_rot', 'stand', 'creep', 'creepc'):
        c.key(0, **{ch_: e[ch_]}).key(n, **{ch_: e[ch_]})

    def layer(f, ch):
        for at_, x, z in ((b.FILLS - 8, -1.0, -0.3), (b.FILLS + 4, 0.4, 0.9), (b.FILLS + 13, -0.6, 0.6), (b.DARK + 6, 0.8, -0.6), (b.DARK + 24, -0.9, 0.2)):
            r = rung(f - at_, 26, 11)
            ch.add('spine', (6.0 * z * r, 0.0, -6.0 * x * r)).add('chest', (5.0 * z * r, 4.0 * x * r, -5.0 * x * r)).add('sweep', (9.0 * x * r, 9.0 * z * r))
        g = held(f, b.FILLS - 10, b.COVERS, b.RISES, n - 4)
        ch.add('bell', (g * (3.0 + 2.5 * sin(0.42 * f)),)).add('capeL', (g * 7.0 * sin(0.37 * f), g * 6.0 * sin(0.33 * f + 1))).add('capeR', (g * 7.0 * sin(0.34 * f + 2), g * 6.0 * sin(0.38 * f)))
        q = held(f, b.DARK + 20, b.DARK + 32, b.RISES - 8, b.RISES + 8)  # (it finds that it has a voice)
        ch.add('scale_hood', np.array([0.10 + 0.02 * sin(2.1 * f), 0.08 + 0.02 * sin(1.7 * f), 0.0]) * q).add('hood', (1.2 * q * sin(1.9 * f), 1.5 * q * sin(1.43 * f), 1.2 * q * sin(2.3 * f)))
        for k in FREE:
            ch.add(f'd{k}', [g * 7.0 * sin(0.31 * f + 0.9 * i + k) for i in range(6)])
    c.layer(layer)
    c.mark(rises=1, snd_face=b.OFF - 2, snd_fill=b.FILLS - 12, snd_light=b.DARK - 6, snd_hands=[b.COVERS + 16, b.COVERS + 37, b.COVERS + 58], snd_howl=b.DARK + 22)
    return lives(c, much=lambda f: smooth(b.RISES + 4, n, f))


def _track(c, name):
    got = [(k[0], float(np.ravel(k[1])[0])) for k in c.keys[name]]
    return [g[0] for g in got], [g[1] for g in got]


def death():
    """He smiles, and steps into his own shadow."""
    n = kit.MOVES['death']['frames']
    e = kit.rest()
    c = kit.Chaos('death', n, base=e)
    for f, w, ease in ((0, STOOP, 'cr'), (12, dict(hips=(0, -0.05, -0.30), hips_rot=(-5, 5, 3), spine=(2, 5, 4), chest=(3, 6, 5), hood=(2, 10, -10)), 'out'),
                       (27, dict(hips=(0, -0.03, -0.14), hips_rot=(1, 0, 0), spine=(7, 0, -2), chest=(9, -3, -3), hood=(22, -12, -9)), 'smooth'),
                       (36, dict(hips=(0, -0.05, -0.12), hips_rot=(2, 0, 0), spine=(8, 0, 2), chest=(10, 2, 3), hood=(20, -8, -6)), 'smooth'),
                       (56, dict(hips=(0, -0.20, 0.10), hips_rot=(10, 0, 0), spine=(18, 0, 3), chest=(20, 0, 4), hood=(24, 6, 8)), 'smooth'), (n, dict(hips=(0, -0.30, 0.10), hips_rot=(4, 0, 0), spine=(4, 0, 0), chest=(0, 0, 0), hood=(-10, 0, 0)), 'smooth')):
        c.key(f, ease, **{k: np.asarray(v, float) for k, v in w.items()})
    for ch_ in ('bell', 'twirl', 'capeL', 'capeR', 'root_rot', 'creep', 'creepc', 'creepz', 'grow'):
        c.key(0, **{ch_: e[ch_]})
    c.key(0, stand=(0, 0, 0)).key(34, stand=(0, 0, 0)).key(48, 'smooth', stand=(0, -0.90, 0.05)).key(58, 'smooth', stand=(0, -2.0, 0.10)).key(70, 'smooth', stand=(0, -4.6, 0.10)).key(n, 'smooth', stand=(0, -6.2, 0.10))
    c.key(34, bell=(0,)).key(60, 'smooth', bell=(-14,)).key(n, bell=(-20,))  # (the hem goes in first)
    c.key(0, dragged=(0,)).key(53, dragged=(0,)).key(54, dragged=(1,)).key(n, dragged=(1,))
    c.key(0, scale_hood=(1, 1, 1)).key(n, scale_hood=(1, 1, 1))
    small = np.ones(at.CREEPERS)
    c.key(34, creepz=small).key(50, 'smooth', creepz=small * 0).key(n, creepz=small * 0)
    # the face, held up
    p, nn = (-0.12, 0.92, 0.16), (-0.10, -0.12, 0.98)
    shows = {**REST[BEARER], 'e': (0.95, -0.35, -0.10), 'p': p, 'n': nn, 'c': (26.0,), 's': (8.0,), 'd': (0.0,) * 6}
    for f, w, ease in ((0, REST[BEARER], 'cr'), (9, {**shows, 'a': (0.86, 2.55, 1.10), 'n': (-0.55, -0.10, -0.30), 'c': (54.0,)}, 'smooth'), (21, {**shows, 'a': (0.66, 2.42, 1.95)}, 'smooth'), (38, {**shows, 'a': (0.60, 2.50, 1.98)}, 'smooth'),
                       (54, {**shows, 'a': (0.52, 3.35, 1.62), 'c': (30.0,)}, 'smooth'), (66, {**shows, 'a': (0.46, 5.45, 1.10), 'c': (34.0,)}, 'smooth'), (74, {**shows, 'a': (0.40, 6.30, 0.60), 'c': (70.0,)}, 'smooth'), (n, {**shows, 'a': (0.40, 6.00, 0.55), 'c': (92.0,)}, 'smooth')):
        c.key(f, ease, **put(BEARER, w))
    c.key(0, face_z=(0,)).key(7, face_z=(0,)).key(15, 'out', face_z=(1,)).key(69, face_z=(1,)).key(75, 'in', face_z=(0,)).key(n, face_z=(0,))
    # and the rest take hold of the floor on every side of it, and let it down
    down = {0: (1.45, 1.05), 1: (-1.40, 1.15), 3: (-0.75, 1.75), 4: (0.70, 1.80), 5: (-0.25, 1.95), 8: (1.75, 0.10), 9: (-1.70, 0.60)}
    for i, (k, (x, z)) in enumerate(down.items()):
        out = np.array([x, 0.0, z]) / np.hypot(x, z)
        side = np.array([out[2], 0.0, -out[0]]) * (1.0 if x * (1 if k in (0, 1, 3, 8, 9) else -1) > 0 else -1.0) * 0.8  # (the elbow to one side: it never comes between the hand and where the arm goes down)
        f0, lets = 26 + 2 * i, 58 + 2 * i

        def holds(f, way=1.0, lift=0.0, curl=26.0):
            sinks = np.interp(f, [34, 48, 58, 70, n], [0, 0.90, 2.0, 4.6, 6.2])
            return {**REST[k], 'a': tuple(out * np.hypot(x, z) * way + [0.0, WRIST + sinks + lift, 0.0]), 'p': tuple(out + [0, -0.24, 0]), 'n': tuple(0.1 * out + [0, -1.0, 0]), 'e': tuple(side + [0, max(1.0 - 0.6 * sinks, 0.30), 0]), 'c': (curl,), 's': (9.0,), 'ride': (0.0,)}
        if k in (0, 1, 3):
            c.key(0, **put(k, REST[k])).key(12, 'out', **put(k, {**REST[k], 'a': tuple(np.asarray(REST[k]['a']) + [0.12 * np.sign(x), 0.45, 0.10]), 'c': (10.0,)}))
        else:
            c.key(0, **put(k, REST[k])).key(f0 - 8, **put(k, REST[k]))
        for f in range(f0, lets + 1, 4):
            c.key(f, 'smooth' if f == f0 else 'cr', **put(k, holds(f)))
        c.key(lets + 6, 'smooth', **put(k, holds(lets + 6, 0.62, -0.02, 60.0))).key(lets + 13, 'smooth', **put(k, holds(lets + 13, 0.30, -0.9, 90.0)))
        if lets + 13 < n:
            c.key(n, **put(k, holds(n, 0.25, -1.4, 90.0)))
    for k in (6, 7):
        c.key(0, **put(k, REST[k])).key(20, 'smooth', **put(k, {**REST[k], 'c': (10.0,)})).key(44, 'smooth', **put(k, {**REST[k], 'c': (70.0,)})).key(n, **put(k, {**REST[k], 'c': (90.0,)}))

    def layer(f, ch):
        r = rung(f, 24, 9)
        ch.add('sweep', (0.0, 12.0 * r)).add('capeL', (5.0 * r, 10.0 * r)).add('capeR', (-5.0 * r, 10.0 * r))
        g = held(f, 34, 46, 70, n)
        ch.add('twirl', (10.0 * g * sin(0.25 * f),)).add('capeL', (0.0, -10.0 * g)).add('capeR', (0.0, -10.0 * g))
    c.layer(layer)
    c.mark(snd_smile=14, snd_shadow=36, snd_hands=[28, 34, 40])
    return lives(c, much=lambda f: 0.8 * (1.0 - smooth(24, 44, f)))


def clips(sk, mod):
    return [unmask(), death()]
