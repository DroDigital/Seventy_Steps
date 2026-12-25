"""
Simon Orne's blows of the smallsword (their numbers data/bossMovesMiddle.ts; his table docs/CREATURE_REVIEWS.md §17, decided 2026-12-07):
each on its move's frames, the sword's point (and for the cuts its blade) inside the game's hit sphere on every frame the simulation
opens it (check.py). The tale shows none of them (invented, fitting: the sheet): a gentleman's fence. The thrust: the point raised to
the line in guard, and the arm thrown out straight after it as the right foot lunges. The riposte: the blade beaten across before him
from his right to his left (the parry and the riposte in one), the point driven straight in again on the lunge (`_2`), and a low cut
swept round from his right to his left, his weight sunk after it (`_3`). His other blows are simon_orne_arts.py.
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, point, pose_of, reachable
from keykit import Clip

from simon_orne_clips import FEET, GAME

LEG = 0.857  # his thigh and shin in a line (simon_orne.J)


TRUNK = ('hips', 'hips_rot', 'spine', 'chest', 'neck', 'head', 'elbowR')  # what the thrust carries over from its drawn-back key as it goes


def carried(b):
    return dict(held(b), sword=b['sword'])


def towards(hit, f, back):
    """The hit sphere's centre on frame f, brought `back` metres nearer him across the ground."""
    c = centre(hit, f)
    flat = np.array([c[0], 0.0, c[2]])
    d = np.linalg.norm(flat)
    return c - flat / max(d, 1e-6) * back


def settled(keys):
    """`keys` with the hips let down as far as their lean ahead asks, so the feet left behind keep the ground."""
    h = np.asarray(keys.get('hips', (0.0, 0.0, 0.0)), float)
    lean = float(np.hypot(h[0], h[2]))
    drop = LEG - np.sqrt(max(LEG * LEG - lean * lean, 0.0)) + 0.012 * (lean > 0.02)
    return dict(keys, hips=(h[0], min(h[1], -drop), h[2]))


def yxz(q):
    """A turn as the rig's euler degrees (rig.euler: yaw, then pitch, then roll)."""
    x, y, z, w = q
    m = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
                  [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]])
    p = np.arcsin(-np.clip(m[1, 2], -1.0, 1.0))
    return np.degrees([p, np.arctan2(m[0, 2], m[2, 2]), np.arctan2(m[1, 0], m[1, 1])])


def aimed(mod, sk, keys, tip, along, lean=0.0, within=0.0):
    """`keys` with the sword turned in the fist so its blade lies `along`, and the right hand placed so its point is at `tip` (as near as
    the arm reaches). (`lean`, `within`: unused, the hips are keyed.)"""
    import simon_orne_sword as sword
    from rig import between, qinv, qrot
    d = np.asarray(along, float) / np.linalg.norm(along)
    out = dict(keys)
    for k in range(7):
        wq, _ = pose_of(mod, sk, out)
        e = yxz(between(sword.AHEAD, qrot(qinv(wq[sk.index('handR')]), d)))
        out['sword'] = e + 360.0 * np.round((np.asarray(keys.get('sword', e), float) - e) / 360.0)  # unwrapped toward the last
        if k < 6:
            out = place(mod, sk, out, 'R', 'shell', np.asarray(tip, float) - d * sword.BLADE)
    return out


_GUARD = {}


def guard(mod, sk, b):
    """En garde: the trunk turned a little side-on, the sword raised to the line before him, the point at the height of a man's throat."""
    if id(sk) not in _GUARD:
        keys = dict(carried(b), hips=(0.0, -0.03, -0.02), hips_rot=(0, -14, 0), spine=(0, -6, 0), chest=(-2, -10, 0), neck=(0, 10, 0), head=(0, 12, 0),
                    elbowR=(-0.7, -0.6, 0.2), curlL=(20,), thumbL=(10,), elbowL=(0.6, 0.4, -0.5))
        keys = place(mod, sk, keys, 'L', 'palmL', [0.3, 1.2, -0.22])  # the left hand raised behind him, for balance
        _GUARD[id(sk)] = aimed(mod, sk, keys, [-0.1, 1.3, 1.12], [0.1, 0.05, 1.0])
    return _GUARD[id(sk)]


def orne_thrust(sk, mod):
    m = GAME['moves']['orne_thrust']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('orne_thrust', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    g = guard(mod, sk, b)
    c.key(16, ease='smooth', **g)  # raised to the line
    back = dict(g, chest=(-3, -12, 0), hips=(0.0, -0.04, -0.05))
    c.key(h0 - 6, ease='smooth', **back)  # drawn back a hair, the point held
    out = dict(g, hips_rot=(4, -4, 0), spine=(2, -2, 0), chest=(2, -4, 0), neck=(0, 4, 0), head=(2, 4, 0), elbowR=(-0.5, -0.85, 0.0))
    prev = back
    for fr in range(h0 - 5, h1 + 1):
        go = ease((fr - h0 + 5) / 6)
        target = towards(hit, max(fr, h0), 0.52)
        target = g_tip(mod, sk, g) + (target - g_tip(mod, sk, g)) * go
        trunk = {k: np.asarray(back[k], float) + (np.asarray(out[k], float) - np.asarray(back[k], float)) * go for k in TRUNK}
        prev = aimed(mod, sk, settled(seeded(dict(out, **trunk), prev)), target, target - [-0.2, 1.4, 0.0], lean=0.3, within=0.04)
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 12, ease='smooth', **prev)  # held out, the arm straight
    c.key(h1 + 26, ease='smooth', **g)
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=12, roll=12, leave=0.4)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    return c.layer(reachable(mod, sk))


def seeded(keys, prev):
    """`keys` with the right wrist and hand where the last frame left them, so a blow's frames solve on from each other, not afresh."""
    return keys if prev is None else dict(keys, sword=prev['sword'], handR=prev['handR'])


def g_tip(mod, sk, keys):
    return point(mod, sk, keys, 'swordTip')


_LINKS = {}


def _beat_end(mod, sk, b):
    """Where the riposte's beat across ends and the lunge begins: the blade swept over to his left, the point still toward you."""
    if ('beat', id(sk)) not in _LINKS:
        keys = dict(guard(mod, sk, b), hips_rot=(2, 8, 0), spine=(0, 4, 0), chest=(0, 8, 0), neck=(0, -6, 0), head=(0, -6, 0))
        _LINKS[('beat', id(sk))] = aimed(mod, sk, keys, [0.3, 1.2, 1.08], [0.4, -0.05, 1.0])
    return _LINKS[('beat', id(sk))]


def _lunge_end(mod, sk, b):
    """Where the riposte's lunge ends and the low cut begins: the arm out straight, then drawn back up over his right shoulder."""
    if ('lunge', id(sk)) not in _LINKS:
        keys = dict(carried(b), hips=(0.0, -0.06, -0.02), hips_rot=(0, -24, 0), spine=(0, -10, 0), chest=(-4, -16, 0), neck=(0, 14, 0), head=(0, 16, 0),
                    elbowR=(-0.6, 0.2, -0.6), curlL=(20,), elbowL=(0.6, 0.4, -0.5))
        keys = place(mod, sk, keys, 'L', 'palmL', [0.32, 1.2, -0.2])
        _LINKS[('lunge', id(sk))] = aimed(mod, sk, keys, [-0.62, 1.99, -0.37], [-0.25, 0.75, -0.6])  # the hand by his right shoulder, the blade up behind it
    return _LINKS[('lunge', id(sk))]


def _low(c, mod, sk, keys, hit, frames, pitch=10):
    """A cut across: the fist kept before him and the trunk turned after it, the blade laid round the hit sphere's arc from his right to
    his left (the point within the sphere, the fist never across his body; `pitch` his stoop, for the low cut)."""
    import simon_orne_sword as sword
    prev, (a0, a1), n = None, hit['arc'], len(frames) - 1
    for k, fr in enumerate(frames):
        a = np.radians(a0 + (a1 - a0) * k / n)
        out = np.array([-np.sin(a), -0.15, np.cos(a)])
        fist = np.array([-np.sin(a) * 0.26 - 0.06, hit['height'] + 0.12, 0.3 + np.cos(a) * 0.08])
        turned = dict(keys, hips_rot=(pitch, -24 + 48 * k / n, 0), chest=(pitch, -12 + 24 * k / n, 0))
        prev = aimed(mod, sk, settled(seeded(turned, prev)), fist + out / np.linalg.norm(out) * sword.BLADE, out)
        c.key(fr, ease='linear', **prev)
    return prev


def orne_riposte(sk, mod):
    m = GAME['moves']['orne_riposte']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('orne_riposte', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    g = guard(mod, sk, b)
    c.key(14, ease='smooth', **g)
    wide = dict(g, hips_rot=(0, -20, 0), chest=(-2, -18, 0), neck=(0, 14, 0), head=(0, 16, 0))
    c.key(h0 - 4, ease='smooth', **aimed(mod, sk, wide, [-0.93, 1.25, 0.85], [-0.7, 0.0, 0.8]))  # the blade carried out wide to his right
    keys = dict(g, hips_rot=(2, -4, 0), chest=(0, -2, 0), neck=(0, 2, 0), head=(0, 2, 0))
    _low(c, mod, sk, keys, hit, range(h0, h1 + 1), pitch=0)  # and beaten across before him
    c.key(f, ease='smooth', **_beat_end(mod, sk, b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=5, roll=8, leave=0.5)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 2)
    return c.layer(reachable(mod, sk))


def orne_riposte_2(sk, mod):
    m = GAME['moves']['orne_riposte_2']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('orne_riposte_2', f, base=b)
    start = _beat_end(mod, sk, b)
    c.key(0, **start)
    c.key(h0 - 6, ease='smooth', **aimed(mod, sk, dict(start, chest=(0, -2, 0)), [-0.08, 1.18, 1.12], [0.0, -0.05, 1.0]))  # the point brought to the line
    out = dict(start, hips_rot=(4, -6, 0), spine=(2, -2, 0), chest=(2, -6, 0), neck=(0, 6, 0), head=(2, 6, 0), elbowR=(-0.5, -0.85, 0.0))
    prev = None
    for fr in range(h0, h1 + 1):
        target = towards(hit, fr, 0.4)
        prev = aimed(mod, sk, settled(seeded(out, prev)), target, target - [-0.2, 1.4, 0.0], lean=0.32, within=0.04)
        c.key(fr, ease='linear', **prev)
    c.key(f, ease='smooth', **_lunge_end(mod, sk, b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=6, roll=10, leave=0.5)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 2)
    return c.layer(reachable(mod, sk))


def orne_riposte_3(sk, mod):
    m = GAME['moves']['orne_riposte_3']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('orne_riposte_3', f, base=b)
    rest = carried(b)
    start = _lunge_end(mod, sk, b)
    c.key(0, **start)
    c.key(h0 - 4, ease='smooth', **dict(start, hips=(0.0, -0.1, -0.02), chest=(4, -20, 0)))  # gathered, the sword over his right shoulder
    low = dict(rest, hips=(0.0, -0.14, 0.04), hips_rot=(10, 0, 0), spine=(6, 0, 0), chest=(10, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0),
               elbowR=(-0.6, -0.4, 0.2), curlL=(20,))
    last = _low(c, mod, sk, low, hit, range(h0, h1 + 1))  # swept round low from his right to his left, his weight after it
    c.key(h1 + 16, ease='smooth', **dict(last, chest=(12, 10, 0)))
    c.key(h1 + 34, ease='smooth', **guard(mod, sk, b))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=12, roll=10, leave=0.4)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 2)
    return c.layer(reachable(mod, sk))


def blows():
    return (orne_thrust, orne_riposte, orne_riposte_2, orne_riposte_3)
