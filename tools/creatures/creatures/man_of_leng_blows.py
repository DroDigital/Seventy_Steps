"""
The Man of Leng's close blows (docs/creature_models/man_of_leng.md; data/foeMovesLesser.ts), each on its move's frames, what strikes
held inside the game's hit sphere on every frame the simulation opens it (check.py). The tale gives the iron spear and the torch, and
the frescoes' horned and hooved almost-humans that "danced evilly"; the blows are the sheet's, invented to fit. The jab: the spear
drawn back low at the right hip and darted out underhand, the point rising to the chest, a lunge. The torch: swung from its left round
to its right, the flame leading. The butt: it ducks, the spear and the torch held out wide at its sides, and drives its turban's horns
forward. The rush: the spear levelled low and it flings itself across the ground, point first. The dance: the torch swept from its
left, the spear swept back from its right, then it leaps and stamps (`leng_dance_2`, `leng_dance_3`), each ending where the next
begins. The spear is held through its fist, out of the thumb side, so it lies along the ground only with the arm low: every thrust is
underhand.
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, polar
from keykit import Clip

from man_of_leng_clips import GAME, rest
from man_of_leng_hold import aim, hold, kept, low_fist, rides

MOVES = GAME['moves']
TORCH = np.array([0.02, -0.16, 0.28])  # the torch's wrist from its shoulder, carried (man_of_leng.HANG)


def _short(hit, fr, back):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground."""
    at = centre(hit, fr)
    return at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))


def _bearing(hit, fr):
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    return a0 + (a1 - a0) * min(1.0, max(0.0, (fr - w0) / max(1, w1 - w0)))


def _thrust(mod, sk, keys, hit, fr, back, lean=0.25, anchor='point', forward=0.22, turn=0.0, out=0.12):
    """`keys` with the spear levelled underhand from the fist hung low (low_fist: `forward` of the shoulder, `turn` degrees to its left of
    where the chest faces) and its `anchor` brought onto the game's hit sphere on frame `fr` (`back` short of its middle), the body
    leaning into it up to `lean` metres; the fist `out` beside the hip, not against it."""
    return aim(mod, sk, keys, 'R', 'spear', anchor, _short(hit, fr, back), hand=low_fist(mod, sk, keys, 'R', forward, out, turn=turn), lean=lean)


def _swing(mod, sk, keys, hit, fr, lead=0.0, reach=0.5, drop=0.26, lean=0.0, near=None):
    """`keys` with the torch's fist out on the arc of the game's hit sphere on frame `fr` (`lead` degrees ahead of it, `reach` from the
    left shoulder, `drop` below it), the torch laid out ahead of the fist along the sweep and a little up, its head leading (held in
    the fist so, a torch swung across from the left is a forehand: the wrist kept easy, `near` the frame before's)."""
    import biped
    bearing = _bearing(hit, fr) + lead
    hand = biped.shoulder(mod, sk, keys, 'L') + polar(bearing, reach, -drop)
    return hold(mod, sk, keys, 'L', 'palmL', hand, 'torch', polar(bearing + 45.0, 1.0, 0.0) + [0.0, 0.35, 0.0], lean=lean, within=0.05,
                room=0.06, cost=0.0015, near=near)


def _low(mod, sk, r, at, forward=0.22, turn=0.0, out=0.12, **trunk):
    """The spear levelled underhand from the fist hung low, its point at `at` (the guard a thrust starts from and ends in)."""
    keys = {**r, 'elbowR': (-0.6, 0.0, -0.8), **trunk}
    return aim(mod, sk, keys, 'R', 'spear', 'point', at, hand=low_fist(mod, sk, keys, 'R', forward, out, turn=turn))


def leng_jab(sk, mod):
    """The jab: the spear's point dipped and the fist drawn back low to the right hip, the trunk turned after it and the torch held up
    before it (the tell); then the point darted straight out, underhand, the fist driven after it and the right foot with it, a lunge;
    it holds, and draws the spear back."""
    m, hit = MOVES['leng_jab'], MOVES['leng_jab']['hit']
    f, (h0, h1), (w0, w1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('leng_jab', f, base=b)
    r = rest(b)
    c.key(0, **r)
    torch = TORCH + [0.0, 0.04, 0.06]
    drawn = rides(mod, sk, _low(mod, sk, r, (-0.2, 1.06, 0.84), 0.12, hips=(0.0, -0.05, -0.04), hips_rot=(4, -12, 0), spine=(2, -4, 0),
                                chest=(3, -12, 0), head=(-4, 10, 0)), 'L', torch)
    c.key(h0 - 8, ease='smooth', **drawn)
    c.key(h0 - 2, ease='smooth', **rides(mod, sk, _low(mod, sk, r, (-0.2, 1.04, 0.78), 0.08, **{k: drawn[k] for k in ('hips', 'hips_rot', 'spine', 'chest', 'head')}),
                                         'L', torch + [0.0, 0.01, 0.0]))
    prev = drawn
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.08, 0.04), hips_rot=(8, 6 * p, 0), spine=(4, 2, 0), chest=(5, 6 + 4 * p, 0), head=(-6, -4, 0), jaw=(10, 0, 0),
                    elbowR=(-0.6, 0.0, -0.8), wristR=prev['wristR'])
        prev = rides(mod, sk, _thrust(mod, sk, keys, hit, fr, 0.12, forward=0.12 + 0.12 * p), 'L', torch + [0.02, -0.02, -0.04])
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(h1 + 5, ease='out', **dict(prev, hips=np.asarray(prev['hips']) + [0.0, -0.005, 0.02]))  # held out
    back = rides(mod, sk, _low(mod, sk, r, (-0.16, 1.3, 1.0), 0.18, hips=(0.0, -0.04, 0.0), hips_rot=(4, 2, 0), chest=(2, 2, 0)), 'L', TORCH)
    c.key(h1 + 13, ease='smooth', **back)
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', after=min(10, f - w1 - 2), roll=10.0)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c


def leng_torch(sk, mod):
    """The torch: carried back out to its left and up, the trunk turned after it, the spear held in to its side (the tell: sparks
    shaken off), then swung round before it from its left to its right, the flame leading, the trunk turning with it; it is carried
    on round, and brought back."""
    m, hit = MOVES['leng_torch'], MOVES['leng_torch']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('leng_torch', f, base=b)
    r = rest(b)
    c.key(0, **r)
    spear = np.asarray(r['handR']) + [0.02, -0.02, -0.04]
    back = hold(mod, sk, dict(r, hips=(0.0, -0.04, -0.02), hips_rot=(2, 22, 0), spine=(2, 8, 0), chest=(2, 24, 0), head=(-2, -16, 0), handR=spear,
                              elbowL=(0.8, 0.3, -0.4)), 'L', 'palmL', (0.6, 1.26, -0.2), 'torch', (0.3, 0.4, 1.0), room=0.08, cost=0.0015)
    c.key(h0 - 9, ease='smooth', **back)
    c.key(h0 - 3, ease='smooth', **hold(mod, sk, dict(back, chest=(2, 27, 0)), 'L', 'palmL', (0.6, 1.28, -0.26), 'torch', (0.3, 0.4, 1.0), room=0.08, cost=0.0015, near=back['wristL']))
    prev = back
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.07, 0.03), hips_rot=(6, 22 - 44 * p, 0), spine=(3, 8 - 16 * p, 0), chest=(4, 22 - 50 * p, 0), head=(-4, -10 + 18 * p, 0),
                    jaw=(14, 0, 0), handR=spear, elbowL=(0.8, 0.2, -0.6), wristL=prev['wristL'])
        prev = _swing(mod, sk, keys, hit, fr, lean=0.12, near=prev['wristL'])
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    on = dict(prev, chest=(4, -34, 0), hips_rot=(6, -26, 0), handL=np.asarray(prev['handL']) + [-0.06, -0.06, -0.06])
    c.key(h1 + 6, ease='out', **on)  # carried on round
    c.key(h1 + 15, ease='smooth', **dict(r, hips_rot=(2, -6, 0), chest=(2, -8, 0)))
    c.key(f, ease='smooth', **r)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 9)
    return c


def _wide(mod, sk, keys, lift=0.0):
    """`keys` with the spear held upright out at its right side and the torch out at its left, both clear of the ducked head."""
    out = hold(mod, sk, dict(keys, elbowR=(-0.9, 0.2, -0.3)), 'R', 'palmR', (-0.5, 1.02 + lift, 0.0), 'spear', (-0.25, 0.1, 1.0), room=0.1,
               cost=0.0015)
    return hold(mod, sk, dict(out, elbowL=(0.9, 0.2, -0.3)), 'L', 'palmL', (0.5, 1.08 + lift, 0.0), 'torch', (0.3, 0.4, 0.9), room=0.1, cost=0.0015)


def _high(mod, sk, keys):
    """`keys` with the spear and the torch flung up high at its sides, the spear's point forward and the torch's head up."""
    out = hold(mod, sk, dict(keys, elbowR=(-0.8, 0.0, -0.4)), 'R', 'palmR', (-0.42, 1.72, 0.12), 'spear', (-0.2, 0.6, 1.0), room=0.1, cost=0.0015)
    return hold(mod, sk, dict(out, elbowL=(0.8, 0.0, -0.4)), 'L', 'palmL', (0.42, 1.78, 0.12), 'torch', (0.2, 1.0, 0.2), room=0.1, cost=0.0015)


def leng_butt(sk, mod):
    """The butt: the spear and the torch carried out wide at its sides, it ducks, the turban's horns dropped and levelled at what is
    before it (the tell: the head drops, and holds); then it drives forward off its feet, the horns first, and straightens."""
    m, hit = MOVES['leng_butt'], MOVES['leng_butt']['hit']
    f, (h0, h1), (w0, w1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('leng_butt', f, base=b)
    r = rest(b)
    c.key(0, **r)
    wide = _wide(mod, sk, dict(r, hips=(0.0, -0.02, 0.0), chest=(-4, 0, 0), head=(-6, 0, 0), jaw=(10, 0, 0)), lift=0.08)
    c.key(12, ease='smooth', **wide)  # drawn up tall, arms out
    ducked = _wide(mod, sk, dict(r, hips=(0.0, -0.14, -0.08), hips_rot=(24, 0, 0), spine=(14, 0, 0), chest=(16, 0, 0), neck=(10, 0, 0), head=(16, 0, 0),
                                 jaw=(6, 0, 0)))
    c.key(w0 - 10, ease='smooth', **ducked)  # the head drops
    c.key(w0, ease='smooth', **dict(ducked, hips=(0.0, -0.16, -0.1), head=(18, 0, 0)))
    drive = _wide(mod, sk, dict(r, hips=(0.0, -0.12, 0.12), hips_rot=(34, 0, 0), spine=(16, 0, 0), chest=(16, 0, 0), neck=(6, 0, 0), head=(14, 0, 0),
                                jaw=(18, 0, 0)), lift=-0.06)
    c.key(h0, ease='in', **drive)
    c.key(h1, ease='linear', **dict(drive, hips=(0.0, -0.13, 0.16), hips_rot=(36, 0, 0)))
    c.key(h1 + 10, ease='out', **dict(drive, hips=(0.0, -0.1, 0.1), hips_rot=(26, 0, 0), head=(6, 0, 0)))
    c.key(h1 + 22, ease='smooth', **dict(r, hips=(0.0, -0.03, 0.02), hips_rot=(6, 0, 0), chest=(2, 0, 0)))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'L', after=12, roll=16.0, leave=0.6)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 10)
    return c


def leng_rush(sk, mod):
    """The rush: the spear's point levelled low before it, it crouches and paws the ground, a clumping stamp (the tell: the hooves
    start), then flings itself across the ground the game carries it over, the point first and held on what is before it; it lands
    stumbling, and straightens."""
    m, hit = MOVES['leng_rush'], MOVES['leng_rush']['hit']
    f, (h0, h1), (w0, w1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('leng_rush', f, base=b)
    r = rest(b)
    c.key(0, **r)
    torch = TORCH + [0.14, -0.12, -0.04]  # (low and out at the side as it runs hunched: the head comes down ahead of the shoulder)
    low = rides(mod, sk, _low(mod, sk, r, (-0.16, 1.08, 1.0), 0.1, hips=(0.0, -0.1, -0.03), hips_rot=(12, -8, 0), spine=(6, -2, 0), chest=(6, -6, 0),
                              neck=(-4, 0, 0), head=(-8, 6, 0), jaw=(12, 0, 0)), 'L', torch)
    c.key(10, ease='smooth', **low)
    c.key(w0, ease='smooth', **rides(mod, sk, dict(low, hips=(0.0, -0.12, -0.05), hips_rot=(14, -8, 0)), 'L', torch))
    prev = low
    for fr in range(w0 + 2, h1 + 1, 2):
        go = min(1.0, (fr - w0) / (h0 - w0))
        fly = min(1.0, (fr - w0) / (w1 - w0))
        keys = dict(r, hips=(0.0, -0.12 + 0.1 * np.sin(np.pi * fly), -0.05 + 0.14 * go), hips_rot=(14 + 6 * go, -8 + 6 * go, 0), spine=(6, -2, 0),
                    chest=(6 + 2 * go, -6 + 6 * go, 0), neck=(-4, 0, 0), head=(-8 - 4 * go, 6 - 6 * go, 0), jaw=(12 + 10 * go, 0, 0),
                    elbowR=(-0.6, 0.0, -0.8), wristR=prev['wristR'])
        if fr < h0:
            prev = _low(mod, sk, keys, (-0.16 + 0.06 * go, 1.08 + 0.06 * go, 1.0 + 0.3 * go), 0.1 + 0.08 * go)
        else:
            prev = _thrust(mod, sk, keys, hit, fr, 0.14, lean=0.2, forward=0.2)
        prev = rides(mod, sk, prev, 'L', torch + [0.04, 0.04 * go, -0.06 * go])
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 8, ease='out', **rides(mod, sk, dict(prev, hips=np.asarray(prev['hips']) + [0.0, -0.02, 0.0], hips_rot=(10, 0, 0), head=(-2, 0, 4)), 'L',
                                      torch + [0.06, 0.02, -0.04]))
    c.key(h1 + 20, ease='smooth', **rides(mod, sk, _low(mod, sk, r, (-0.16, 1.32, 1.0), 0.18, hips=(0.0, -0.04, 0.02), hips_rot=(4, 0, 0)), 'L', TORCH))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.16, after=12, roll=22.0, leave=0.1)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 4)
    return c


def _dance_end(mod, sk, b):
    """Where the torch's sweep leaves the dance: the torch carried round low on its right, the trunk turned after it, and the spear
    drawn back out at its right side, its point forward, ready to come back the other way."""
    r = rest(b)
    keys = dict(r, hips=(0.0, -0.08, 0.02), hips_rot=(6, -22, 0), spine=(3, -8, 0), chest=(4, -24, 0), head=(-4, 10, 0), jaw=(12, 0, 0),
                elbowL=(0.8, 0.2, -0.6))
    keys = hold(mod, sk, keys, 'L', 'palmL', (-0.2, 1.12, 0.48), 'torch', (-0.6, 0.5, 0.4), room=0.08, cost=0.0015)
    return _low(mod, sk, keys, (-0.86, 1.18, 0.62), turn=-10.0)


def leng_dance(sk, mod):
    """The evil dance begins: a hop onto the left foot, the torch carried out to its left and up (the tell: sparks), then swept round
    before it to its right as it springs forward, the flame leading; the spear is drawn back at its right side for the next."""
    m, hit = MOVES['leng_dance'], MOVES['leng_dance']['hit']
    f, (h0, h1), (w0, w1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('leng_dance', f, base=b)
    r = rest(b)
    c.key(0, **r)
    spear = np.asarray(r['handR']) + [-0.04, 0.0, -0.06]
    back = hold(mod, sk, dict(r, hips=(0.0, -0.06, -0.02), hips_rot=(2, 26, 3), spine=(2, 8, 0), chest=(2, 26, 2), head=(-4, -20, -4), jaw=(16, 0, 0),
                              handR=spear, elbowL=(0.8, 0.3, -0.4)), 'L', 'palmL', (0.62, 1.3, -0.22), 'torch', (0.3, 0.4, 1.0), room=0.08, cost=0.0015)
    c.key(h0 - 10, ease='smooth', **back)
    c.key(h0 - 3, ease='smooth', **hold(mod, sk, dict(back, chest=(2, 29, 2)), 'L', 'palmL', (0.62, 1.32, -0.28), 'torch', (0.3, 0.4, 1.0), room=0.08, cost=0.0015, near=back['wristL']))
    prev = back
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.08, 0.04), hips_rot=(6, 24 - 46 * p, 0), spine=(3, 8 - 16 * p, 0), chest=(4, 24 - 48 * p, 0), head=(-4, -12 + 22 * p, 0),
                    jaw=(16, 0, 0), handR=spear + [-0.1 * p, 0.0, 0.0], elbowL=(0.8, 0.2, -0.6), wristL=prev['wristL'])
        prev = _swing(mod, sk, keys, hit, fr, lean=0.12, near=prev['wristL'])
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(f, ease='out', **_dance_end(mod, sk, b))
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'L', lift=0.1, after=min(5, f - w1 - 1), roll=14.0, leave=0.5)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return c


def _dance_2_end(mod, sk, b):
    """Where the spear's sweep leaves the dance: the spear carried round low on its left, the trunk turned after it, the torch held
    up out of its way, and the knees bent to spring."""
    r = rest(b)
    keys = dict(r, hips=(0.0, -0.12, 0.02), hips_rot=(10, 24, 0), spine=(4, 8, 0), chest=(6, 22, 0), head=(-6, -14, 0), jaw=(14, 0, 0),
                elbowL=(0.8, 0.2, -0.4))
    keys = hold(mod, sk, keys, 'L', 'palmL', (0.28, 1.46, 0.3), 'torch', (0.2, 1.0, 0.0), room=0.08, cost=0.0015)
    return _low(mod, sk, keys, (0.78, 1.04, 0.76), turn=10.0)


def leng_dance_2(sk, mod):
    """The spear comes back the other way: from its right, low and flat, swept round before it to its left, the trunk turning after
    it and the torch thrown up out of its way; it is left low on its left, the knees bent to spring."""
    m, hit = MOVES['leng_dance_2'], MOVES['leng_dance_2']['hit']
    f, (h0, h1), (w0, w1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('leng_dance_2', f, base=b)
    start = _dance_end(mod, sk, b)
    c.key(0, **start)
    cocked = _low(mod, sk, start, (-0.98, 1.2, 0.42), turn=-14.0, hips_rot=(6, -30, 0), chest=(4, -32, 0), head=(-4, 16, 0))
    c.key(h0 - 5, ease='smooth', **cocked)
    prev = cocked
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(start, hips=(0.0, -0.1, 0.04), hips_rot=(8, -28 + 52 * p, 0), spine=(4, -8 + 16 * p, 0), chest=(6, -30 + 52 * p, 0),
                    head=(-6, 14 - 28 * p, 0), jaw=(16, 0, 0), elbowR=(-0.6, 0.0, -0.8), wristR=prev['wristR'])
        prev = _thrust(mod, sk, keys, hit, fr, 0.1, lean=0.15, anchor='blade', turn=-0.3 * _bearing(hit, fr))
        prev = rides(mod, sk, prev, 'L', (0.04 + 0.12 * p, -0.1 + 0.08 * p, 0.3), pole=(0.8, 0.2, -0.6))  # the torch thrown up out of its way
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(f, ease='out', **_dance_2_end(mod, sk, b))
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', after=min(6, f - w1 - 1), roll=10.0)
    c.mark(hit0=h0, hit1=h1)
    return c


def _flung(mod, sk, keys, spear_at, spear_way, torch_at, torch_way):
    """`keys` with both arms flung down and out, the spear's fist at `spear_at` laying the shaft `spear_way` (its butt kept out beside
    the hip, not up across the face) and the torch's at `torch_at` held `torch_way`."""
    keys = hold(mod, sk, keys, 'R', 'palmR', spear_at, 'spear', spear_way, room=0.08, cost=0.0015)
    return hold(mod, sk, keys, 'L', 'palmL', torch_at, 'torch', torch_way, room=0.08, cost=0.0015)


def leng_dance_3(sk, mod):
    """The dance ends: from its crouch it springs up off both feet, the spear and the torch flung high (the tell), and comes down out of
    the air across the ground the game carries it, the right hoof stamped down before it and the left under it, the arms flung down;
    it holds the stamp, then draws the right foot back and stands."""
    m, hit = MOVES['leng_dance_3'], MOVES['leng_dance_3']['hit']
    f, (h0, h1), (w0, w1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('leng_dance_3', f, base=b)
    r = rest(b)
    start = _dance_2_end(mod, sk, b)
    feet = {k: np.asarray(r[k], float) for k in ('footL', 'footR')}
    c.key(0, **start)
    crouch = kept(mod, sk, start, dict(start, hips=(0.0, -0.2, -0.02), hips_rot=(16, 6, 0), spine=(6, 2, 0), chest=(8, 4, 0), head=(-10, -4, 0),
                                       jaw=(10, 0, 0)))  # (the fists sink and swing round with the trunk, not left for the head to meet)
    c.key(w0 - 8, ease='smooth', **crouch)
    c.key(w0 - 3, ease='smooth', **kept(mod, sk, start, dict(crouch, hips=(0.0, -0.23, -0.03))))
    c.key(w0, ease='in', **kept(mod, sk, start, dict(crouch, hips=(0.0, -0.13, 0.0), hips_rot=(10, 4, 0), head=(-12, -4, 0))))  # the push off both feet
    high = _high(mod, sk, dict(r, hips=(0.0, 0.18, 0.02), hips_rot=(-6, 0, 0), spine=(-4, 0, 0), chest=(-8, 0, 0), neck=(-4, 0, 0), head=(-10, 0, 0),
                               jaw=(24, 0, 0), footL=feet['footL'] + [0.0, 0.16, -0.02], footR=feet['footR'] + [0.0, 0.2, 0.1], toeL=(-10.0,), toeR=(-10.0,),
                               footL_rot=(-20, -8, 0), footR_rot=(-24, 8, 0), kneeL=(0.1, 0.0, 1.0), kneeR=(-0.1, 0.0, 1.0)))
    c.key(w0 + 5, ease='out', **high)  # flung up off both feet, the arms high
    down = dict(r, hips=(0.0, 0.06, 0.06), hips_rot=(4, 0, 0), chest=(6, 0, 0), head=(4, 0, 0), jaw=(20, 0, 0),
                footL=feet['footL'] + [0.0, 0.2, 0.06], footR=feet['footR'] + [0.0, 0.3, 0.42], footL_rot=(-10, -8, 0), footR_rot=(-30, 8, 0),
)
    down = _flung(mod, sk, down, (-0.42, 1.2, 0.3), (-0.15, -0.05, 1.0), (0.42, 1.22, 0.26), (0.5, 0.3, 0.6))
    c.key(h0, ease='smooth', **down)  # coming down, the right hoof thrust out before it
    stamp = dict(down, hips=(0.0, -0.16, 0.12), hips_rot=(8, 0, 0), spine=(6, 0, 0), chest=(10, 0, 0), head=(8, 0, 0), jaw=(16, 0, 0),
                 footL=feet['footL'], footR=feet['footR'] + [0.0, 0.0, 0.46], footL_rot=(0, -8, 0), footR_rot=(0, 8, 0))
    stamp = _flung(mod, sk, stamp, (-0.44, 0.98, 0.36), (-0.15, -0.1, 1.0), (0.44, 1.0, 0.3), (0.5, 0.3, 0.6))  # (the spear level before it)
    c.key(h1, ease='in', **stamp)  # both hooves down
    c.key(h1 + 8, ease='out', **kept(mod, sk, stamp, dict(stamp, hips=(0.0, -0.19, 0.13), chest=(12, 0, 0), head=(10, 0, 0))))
    risen = dict(stamp, hips=(0.0, -0.05, 0.08), hips_rot=(4, 0, 0), spine=(2, 0, 0), chest=(3, 0, 0), head=(2, 0, 0), jaw=(8, 0, 0),
                 **{k: r[k] for k in ('handR', 'handL', 'wristR', 'wristL', 'elbowR', 'elbowL')})
    c.key(h1 + 20, ease='smooth', **risen)
    lift = dict(risen, hips=(0.0, -0.03, 0.03), footR=feet['footR'] + [0.0, 0.08, 0.22], footR_rot=(10, 8, 0))
    c.key(h1 + 26, ease='smooth', **lift)  # the right foot drawn back
    c.key(h1 + 31, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.0)))
    c.key(f, ease='smooth', **r)
    for a in ('heelL', 'ballL'):
        c.plant(a, 0, w0)
        c.plant(a, h1 + 1, f)
    for a in ('heelR', 'ballR'):
        c.plant(a, 0, w0)
        c.plant(a, h1 + 1, h1 + 20)
        c.plant(a, h1 + 31, f)
    c.mark(hit0=h0, hit1=h1, cry=w0)
    return c


def made():
    return (leng_jab, leng_torch, leng_butt, leng_rush, leng_dance, leng_dance_2, leng_dance_3)
