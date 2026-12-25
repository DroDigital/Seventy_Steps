"""
The Gorgon's blows (their numbers data/bossMovesFirst.ts; her table docs/CREATURE_REVIEWS.md §26, decided 2026-12-08), each on its
move's frames, what strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). The tale's: "the braid
had turned on me and began to strike venomously with one of its ends which had knotted itself up like a sort of grotesque head";
"striking at poor dazed Marsh like a maddened rattler ... finally coiling around him as a python would"; "She sprang for me with claws
out like a leopard's"; "For a minute I couldn't move, and she came within an ace of completely hypnotising me"; "the Roodmas dance";
"this ropy, sinuous, half-oily, half-crinkly flood of serpent darkness".

- `gorgon_coil`: both braids drawn up and back over her shoulders, coiled, then darted out far, the right braid's knot across her right,
  the left's across her left, and the knots hook in and coil as a python's.
- `gorgon_glance`: the chin drawn level, the coils tightening about her head, the large dark eyes fixed.
- `gorgon_strike`: the braids reared up beside her head like rattlers, and she springs a long way in as they strike; `gorgon_strike_2`:
  low, the hands drawn back, then the leopard's spring, claws out, the left braid snapping through with them.
- `gorgon_dance`: she turns once round, leaving the ground as the game carries her on, and the ten ropes fly out flat about her;
  `gorgon_dance_2`: down low out of the turn,
  and a long low spring, claws first.
- `gorgon_tresses`: the ropes drawn up behind her, then flung out flat behind her as she whirls, lashing all about her and far.
- `gorgon_portrait` (re-staged ¶): her great right braid coils high over her right shoulder, then uncoils and lashes far out, sweeping
  the short arc as she turns after it (the game draws its long reach as `'braid'`).
How each is staged is invented to fit those words (the sheet lists it).
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, place
from keykit import Clip

import medusa_gorgon_hair as hair
from medusa_gorgon_clips import FEET, GAME, writhe
from medusa_gorgon_poses import bearing, rest, root, sent, spun, swept, turned

MOVES = GAME['moves']


def hooked(*sides, curl=14.0):
    """The long fingers opened, the dark nails hooked: what tears."""
    out = {}
    for s in sides:
        out.update({'curl' + s: (curl,), 'thumb' + s: (6.0,)})
    return out


def _short(at, back):
    """A point brought `back` metres toward her across the ground."""
    flat = np.array([at[0], 0.0, at[2]])
    n = float(np.linalg.norm(flat))
    return at - flat / max(n, 1e-6) * min(back, n)


def _planted(c, f0, f1):
    for a in FEET:
        c.plant(a, f0, f1)


SUNK = (0.35, 0.0, 0.0)  # the tresses let sink toward their hang as the braids rise over her head and back past them (staging)


def gorgon_coil(sk, mod):
    m, hit = MOVES['gorgon_coil'], MOVES['gorgon_coil']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('gorgon_coil', f, base=b)
    r = rest(b)
    c.key(0, **r)
    body = dict(r, chest=(-5, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), hair=(0.0, 0.0, 0.08), **hooked('L', 'R', curl=30.0), float=SUNK)
    coiled = dict(body, **sent('braidL', (0.24, 2.0, 0.08), (0.12, 0.25, -0.25)), **sent('braidR', (-0.24, 2.0, 0.08), (-0.12, 0.25, -0.25)))
    c.key(9, ease='smooth', **dict(body, **sent('braidL', (0.6, 1.25, -0.3), (0.05, 0.2, -0.1), 0.6), **sent('braidR', (-0.6, 1.25, -0.3), (-0.05, 0.2, -0.1), 0.6)))
    c.key(20, ease='smooth', **coiled)  # both braids drawn up and back over her shoulders, coiled (the tell)
    tighter = dict(coiled, **sent('braidL', (0.26, 2.04, 0.12), (0.14, 0.28, -0.3)), **sent('braidR', (-0.26, 2.04, 0.12), (-0.14, 0.28, -0.3)))
    c.key(h0 - 10, ease='smooth', **tighter)
    lean = dict(body, hips=(0.0, -0.02, 0.06), hips_rot=(4, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0))
    mid = dict(lean, **sent('braidL', (0.6, 1.55, 0.7), (0.15, 0.12, 0.0)), **sent('braidR', (-0.6, 1.55, 0.7), (-0.15, 0.12, 0.0)))
    c.key(h0 - 4, ease='smooth', **mid)
    for fr in range(h0, h1 + 1):  # darted out far: the right knot across her right, the left's across her left
        a = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * (fr - h0) / (h1 - h0)
        right = _short(bearing(max(a, 8.0), hit['reach'], hit['height']), 0.3)
        left = _short(bearing(min(a, -8.0), hit['reach'], hit['height']), 0.3)
        c.key(fr, ease='linear', **dict(lean, **sent('braidR', right, (-0.1, 0.12, 0.0)), **sent('braidL', left, (0.1, 0.12, 0.0))))
    coil = dict(lean, **sent('braidL', (0.32, 1.12, 1.25), (0.32, 0.05, 0.1)), **sent('braidR', (-0.32, 1.12, 1.25), (-0.32, 0.05, 0.1)),
                wave_braidL=(0.12, 0.0, 1.5), wave_braidR=(-0.12, 0.0, 1.5))
    c.key(h1 + 8, ease='out', **coil)  # the knots hooked in, coiling as a python's
    c.key(h1 + 18, ease='smooth', **dict(coil, wave_braidL=(0.12, 3.0, 1.5), wave_braidR=(-0.12, 3.0, 1.5)))
    c.key(h1 + 34, ease='smooth', **dict(r, hair=(0.04, 0.0, 0.0), **sent('braidL', (0.3, 0.7, 0.3), (0.1, 0.0, 0.0), 0.3),
                                         **sent('braidR', (-0.3, 0.7, 0.3), (-0.1, 0.0, 0.0), 0.3)))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, cry=10)
    _planted(c, 0, f)
    return c


def gorgon_glance(sk, mod):
    m = MOVES['gorgon_glance']
    f, (e0, e1) = m['frames'], m['effect']['window']
    b = mod.base(sk, hang=False)
    c = Clip('gorgon_glance', f, base=b)
    r = rest(b)
    c.key(0, **r)
    fixed = dict(r, hips=(0.0, 0.0, 0.02), chest=(2, 0, 0), neck=(-3, 0, 0), head=(-1, 0, 0), jaw=(2, 0, 0), hair=(0.05, 0.0, 0.14),
                 **{'rope_' + n: (0.0, 0.03, -0.02) for n in hair.NAMES})
    c.key(e0 - 8, ease='smooth', **fixed)  # the chin drawn level, the coils tightening about her head
    c.key(e0, ease='smooth', **dict(fixed, head=(0, 0, 0), hair=(0.06, 0.0, 0.18)))
    c.key(e1, ease='linear', **dict(fixed, head=(0, 0, 0), hair=(0.06, 0.0, 0.2)))  # held: the large dark eyes fixed on you
    c.key(e1 + 18, ease='smooth', **dict(r, hair=(0.03, 0.0, 0.05)))
    c.key(f, ease='smooth', **r)
    c.layer(writhe(f, 0.6, loop=False, f0=4, f1=f - 6))
    c.mark(cry=e0)
    _planted(c, 0, f)
    return c


def _reared(r):
    """Both braids reared up beside her head like rattlers, the knots poised forward over her shoulders."""
    return dict(r, **sent('braidL', (0.32, 1.7, 0.42), (0.12, 0.42, -0.12)), **sent('braidR', (-0.32, 1.7, 0.42), (-0.12, 0.42, -0.12)))


def gorgon_strike(sk, mod):
    m, hit = MOVES['gorgon_strike'], MOVES['gorgon_strike']['hit']
    f, (h0, h1), (w0, w1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('gorgon_strike', f, base=b)
    r = rest(b)
    c.key(0, **r)
    low = dict(r, hips=(0.0, -0.06, -0.02), hips_rot=(6, 0, 0), chest=(4, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0), kneeL=(0.3, 0, 1), kneeR=(-0.3, 0, 1),
               **hooked('L', 'R', curl=26.0))
    c.key(22, ease='smooth', **_reared(low))  # the tell: the rattlers reared
    c.key(w0 - 4, ease='smooth', **_reared(dict(low, hips=(0.0, -0.08, -0.04))))
    spring = dict(r, hips=(0.0, -0.02, 0.08), hips_rot=(12, 0, 0), spine=(6, 0, 0), chest=(8, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0), hair=(0.34, 0.06, 0.16),
                  **hooked('L', 'R', curl=26.0))  # (the ropes streaming back off her striding legs)
    c.key(h0 - 6, ease='smooth', **dict(spring, **sent('braidL', (0.32, 1.55, 0.55), (0.12, 0.3, 0.0)), **sent('braidR', (-0.32, 1.55, 0.55), (-0.12, 0.3, 0.0))))
    c.key(h0 - 3, ease='smooth', **dict(spring, **sent('braidL', (0.24, 1.3, 0.8), (0.1, 0.2, 0.0)), **sent('braidR', (-0.24, 1.3, 0.8), (-0.1, 0.2, 0.0))))
    for fr in range(h0, h1 + 1, 2):  # the knots strike where the game wounds, side by side
        at = centre(hit, fr)
        c.key(fr, ease='linear', **dict(spring, **sent('braidR', at + [-0.13, 0.02, -0.12], (-0.08, 0.1, 0.0)), **sent('braidL', at + [0.13, 0.05, -0.16], (0.08, 0.1, 0.0))))
    c.key(h1 + 12, ease='out', **_reared(dict(low, hips=(0.0, -0.04, 0.0), hair=(0.24, 0.04, 0.1))))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, cry=12)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.1, after=14, roll=20.0, leave=0.3)
    return c


def gorgon_strike_2(sk, mod):
    m, hit = MOVES['gorgon_strike_2'], MOVES['gorgon_strike_2']['hit']
    f, (h0, h1), (w0, w1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('gorgon_strike_2', f, base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = dict(r, hips=(0.0, -0.1, -0.04), hips_rot=(10, 0, 0), spine=(6, 0, 0), chest=(6, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0), jaw=(6, 0, 0),
                 kneeL=(0.3, 0, 1), kneeR=(-0.3, 0, 1), elbowL=(0.7, 0.2, -0.6), elbowR=(-0.7, 0.2, -0.6), **hooked('L', 'R'),
                 **sent('braidL', (0.42, 1.62, 0.36), (0.15, 0.46, -0.08)))
    drawn = place(mod, sk, drawn, 'L', 'clawL', [0.36, 1.0, -0.08])
    drawn = place(mod, sk, drawn, 'R', 'clawR', [-0.36, 1.0, -0.08])  # low, the hands drawn back by her hips (the tell)
    c.key(w0 - 4, ease='smooth', **drawn)
    leap = dict(r, hips=(0.0, -0.04, 0.1), hips_rot=(16, 0, 0), spine=(8, 0, 0), chest=(8, 0, 0), neck=(-10, 0, 0), head=(-12, 0, 0), jaw=(10, 0, 0),
                elbowL=(0.6, -0.3, -0.5), elbowR=(-0.6, -0.3, -0.5), hair=(0.3, 0.06, 0.12), **hooked('L', 'R'))
    for fr in (h0 - 4, h0, (h0 + h1) // 2, h1):
        at = centre(hit, min(max(fr, h0), h1))
        keys = place(mod, sk, leap, 'R', 'clawR', at + [-0.1, 0.04, -0.52], lean=0.3, within=0.05)
        keys = place(mod, sk, keys, 'L', 'clawL', at + [0.2, 0.08, -0.56])
        keys.update(sent('braidL', at + [0.16, 0.08, -0.1], (0.15, 0.15, 0.0), 1.0 if fr >= h0 else 0.6))
        c.key(fr, ease='smooth' if fr < h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 12, ease='out', **dict(last, hips=(0.0, -0.06, 0.04), **sent('braidL', (0.62, 1.55, 0.3), (0.15, 0.25, 0.0), 0.6)))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, cry=6)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'L', lift=0.1, after=14, roll=18.0, leave=0.5)
    return c


# the ten ropes flung out flat about her as she turns: each's way about her (degrees to her left of straight ahead), how far, how high.
# None ahead of her: from the back of her head a rope cannot be flung through her face (the game's sphere, going round six times as fast
# as she turns, finds the gap ahead of her only on frames it is elsewhere: `gorgon_dance`)
DISC = {'tress2': (40.0, 1.25, 1.2), 'tress3': (-40.0, 1.25, 1.2), 'braidL': (75.0, 1.35, 1.15), 'braidR': (-75.0, 1.35, 1.15),
        'tress0': (110.0, 1.3, 1.1), 'tress1': (-110.0, 1.3, 1.1), 'tress4': (145.0, 1.25, 1.05), 'tress5': (-145.0, 1.25, 1.05),
        'tress6': (170.0, 1.3, 1.02), 'tress7': (-170.0, 1.25, 1.2)}
SPIN = (25, 45)  # her turn, once round to her left, at 18 degrees a frame: the gap ahead of her is never where the sphere is
LEAP = (25, 0.16, 0.08)  # the turn danced off the ground (the game carries her 0.8 m through it: her feet never slide): the frame she
# leaves it, how high her feet rise at the top and her hips; she comes down as the turn ends, where her lunge springs from


def _disc(yaw, w=1.0, out=1.0):
    keys = {}
    for name, (way, far, high) in DISC.items():
        keys.update(sent(name, spun((0.0, high, far * out), way + yaw), (0.0, 0.06, 0.0), w))
    return keys


def _poised(mod, sk, r):
    poised = dict(r, hips=(0.0, -0.03, 0.0), chest=(-4, 0, 0), head=(-4, 0, 0), elbowL=(0.6, 0.4, -0.4), elbowR=(-0.6, 0.4, -0.4), hair=(0.06, 0.06, 0.06))
    poised = place(mod, sk, poised, 'L', 'palmL', [0.38, 1.02, 0.16])
    return place(mod, sk, poised, 'R', 'palmR', [-0.38, 1.02, 0.16])  # the arms lifted out from her sides, the dance begun


def _danced(mod, sk, b):
    """Where the turn ends and the lunge out of it begins: once round, the ropes still out (keyed unturned: a whole round is the same
    pose, and the lunge's keys need not unwind it)."""
    return dict(_poised(mod, sk, rest(b)), **_disc(0.0))


def gorgon_dance(sk, mod):
    m, hit = MOVES['gorgon_dance'], MOVES['gorgon_dance']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('gorgon_dance', f, base=b)
    r = rest(b)
    c.key(0, **r)
    poised = _poised(mod, sk, r)
    c.key(12, ease='smooth', **poised)
    s0, s1 = SPIN
    c.key(s0, ease='smooth', **{k: v for k, v in poised.items() if not k.startswith('reach_')})
    flat = _disc(0.0)
    swept(c, 12, s0, {n: root(mod, sk, poised, n) for n in hair.NAMES}, {k: r[k] for k in flat}, flat)  # the ropes swung out flat about her
    for fr in range(s0 + 1, s1 + 1):
        yaw = 360.0 * (fr - s0) / (s1 - s0)
        keys = dict(turned(poised, yaw), **_disc(yaw))
        off = np.sin(np.pi * min(1.0, max(0.0, (fr - LEAP[0]) / (s1 - LEAP[0]))))  # (aloft from LEAP's frame to the turn's end)
        for name, high in (('footL', LEAP[1]), ('footR', LEAP[1]), ('hips', LEAP[2]), ('handL', LEAP[2]), ('handR', LEAP[2])):
            keys[name] = np.asarray(keys[name], float) + [0.0, high * off, 0.0]
        c.key(fr, ease='linear', **keys)
    c.mark(hit0=h0, hit1=h1, cry=12)
    return c


def gorgon_dance_2(sk, mod):
    m, hit = MOVES['gorgon_dance_2'], MOVES['gorgon_dance_2']['hit']
    f, (h0, h1), (w0, w1) = m['frames'], hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('gorgon_dance_2', f, base=b)
    r = rest(b)
    begun = _danced(mod, sk, b)
    c.key(0, **begun)  # (where the turn ended: the chain's seam)
    flat = _disc(0.0)
    swept(c, 0, w0 - 3, {n: root(mod, sk, begun, n) for n in hair.NAMES}, flat, {k: r[k] for k in flat})  # (the ropes back afloat as she drops)
    low = dict(r, hips=(0.0, -0.22, -0.08), hips_rot=(18, 0, 0), spine=(8, 0, 0), chest=(8, 0, 0), neck=(-14, 0, 0), head=(-16, 0, 0), jaw=(6, 0, 0),
               kneeL=(0.4, 0, 1), kneeR=(-0.4, 0, 1), elbowL=(0.7, 0.2, -0.5), elbowR=(-0.7, 0.2, -0.5), hair=(0.12, 0.04, 0.0), **hooked('L', 'R'))
    low = place(mod, sk, low, 'L', 'clawL', [0.3, 0.75, 0.12])
    low = place(mod, sk, low, 'R', 'clawR', [-0.3, 0.75, 0.12])  # down low out of the turn, the claws by her knees (the tell)
    c.key(w0 - 2, ease='smooth', **low)
    leap = dict(r, hips=(0.0, -0.18, 0.12), hips_rot=(26, 0, 0), spine=(10, 0, 0), chest=(10, 0, 0), neck=(-18, 0, 0), head=(-18, 0, 0), jaw=(12, 0, 0),
                kneeL=(0.4, 0, 1), kneeR=(-0.4, 0, 1), elbowL=(0.6, -0.4, -0.5), elbowR=(-0.6, -0.4, -0.5), hair=(0.3, 0.06, 0.1), **hooked('L', 'R'))
    for fr in (h0 - 3, h0, h1):
        at = centre(hit, h0)
        keys = place(mod, sk, leap, 'R', 'clawR', at + [-0.14, 0.1, -0.62], lean=0.3, within=0.05)
        keys = place(mod, sk, keys, 'L', 'clawL', at + [0.14, 0.1, -0.62])
        c.key(fr, ease='in' if fr < h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 14, ease='out', **dict(last, hips=(0.0, -0.12, 0.04), hips_rot=(12, 0, 0), hair=(0.08, 0.0, 0.0)))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1, cry=8)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.08, after=14, roll=16.0, leave=0.6)
    return c


# behind her as she whirls: each rope's way from straight behind (degrees to her left), how far, how high
FAN = {'tress6': (0.0, 2.35, 0.95), 'tress4': (16.0, 2.25, 0.98), 'tress5': (-16.0, 2.25, 0.98), 'tress2': (32.0, 2.15, 1.02),
       'tress3': (-32.0, 2.15, 1.02), 'tress7': (6.0, 2.05, 1.18), 'tress0': (50.0, 2.0, 1.05), 'tress1': (-50.0, 2.0, 1.05),
       'braidL': (70.0, 1.9, 1.1), 'braidR': (-70.0, 1.9, 1.1)}


def _fan(yaw, w=1.0, out=1.0):
    keys = {}
    for name, (way, far, high) in FAN.items():
        at = spun((0.0, high, -far * out), yaw - way)  # (a point behind her turned to her right goes to her left)
        keys.update(sent(name, at, (0.0, 0.18, 0.0), w))
    return keys


def gorgon_tresses(sk, mod):
    m, hit = MOVES['gorgon_tresses'], MOVES['gorgon_tresses']['hit']
    f, (h0, h1), (a0, a1) = m['frames'], hit['window'], hit['arc']
    b = mod.base(sk, hang=False)
    c = Clip('gorgon_tresses', f, base=b)
    r = rest(b)
    c.key(0, **r)
    gathered = dict(r, hips=(0.0, -0.04, 0.0), chest=(-6, 0, 0), neck=(-2, 0, 0), head=(-6, 0, 0), elbowL=(0.6, 0.3, -0.5), elbowR=(-0.6, 0.3, -0.5),
                    hair=(0.14, 0.1, 0.24))
    gathered = place(mod, sk, gathered, 'L', 'palmL', [0.4, 1.12, 0.06])
    gathered = place(mod, sk, gathered, 'R', 'palmR', [-0.4, 1.12, 0.06])  # the ropes drawn up behind her, the arms out (the tell)
    c.key(22, ease='smooth', **gathered)
    yaw0 = 180.0 - a0  # her back toward where the game's sweep is
    c.key(h0 - 4, ease='smooth', **dict(turned(gathered, yaw0 * 0.6), **_fan(yaw0 * 0.6, 0.6, 0.7)))
    for fr in range(h0, h1 + 1):
        a = a0 + (a1 - a0) * (fr - h0) / (h1 - h0)
        yaw = 180.0 - a
        c.key(fr, ease='linear', **dict(turned(gathered, yaw), **_fan(yaw)))
    yaw1 = 180.0 - a1
    for fr, yaw, w in ((h1 + 4, (yaw1 + 360.0) / 2, 0.7), (h1 + 10, 360.0, 0.25)):
        c.key(fr, ease='linear' if w > 0.5 else 'out', **dict(turned(gathered, yaw), **_fan(yaw, w, 0.8)))
    c.key(f, ease='smooth', **turned(r, 360.0))
    c.mark(hit0=h0, hit1=h1, cry=14)
    return c


def gorgon_portrait(sk, mod):
    """¶ Re-staged: her great right braid, not the portrait's gaze (the sheet). It coils high over her right shoulder, uncoils and lashes
    far out ahead of her, and sweeps the short arc as she turns after it, the game's long braid drawn on from its knot."""
    m, sweep = MOVES['gorgon_portrait'], MOVES['gorgon_portrait']['sweep']
    f, (s0, s1), (a0, a1) = m['frames'], sweep['window'], sweep['arc']
    b = mod.base(sk, hang=False)
    c = Clip('gorgon_portrait', f, base=b)
    r = rest(b)
    c.key(0, **r)
    lifted = dict(r, chest=(-6, -8, 0), neck=(-4, -4, 0), head=(-8, -6, 0), hair=(0.04, 0.0, 0.06),
                  **sent('braidR', (-0.38, 2.02, -0.18), (-0.25, -0.36, -0.3)))
    c.key(26, ease='smooth', **lifted)  # coiled high over her right shoulder, her chin raised (the tell)
    c.key(s0 - 12, ease='smooth', **dict(lifted, **sent('braidR', (-0.42, 2.08, -0.26), (-0.28, -0.4, -0.34))))
    side = 25.0  # the braid kept forward on her right as she turns after it
    for fr in range(s0, s1 + 1, 2):
        a = a0 + (a1 - a0) * (fr - s0) / (s1 - s0)
        yaw = side - a
        keys = turned(dict(r, chest=(2, 0, 0), head=(-4, 0, 0)), yaw)
        keys.update(sent('braidR', spun(bearing(side, 2.25, 1.25), yaw), spun((-0.28, 0.16, 0.0), yaw)))
        c.key(fr, ease='linear' if fr > s0 else 'smooth', **keys)
    back = side - a1
    c.key(s1 + 16, ease='smooth', **dict(turned(dict(r, head=(-2, 0, 0)), back * 0.5), **sent('braidR', spun(bearing(side, 1.0, 1.0), back * 0.5), (-0.2, 0.1, 0.0), 0.5)))
    c.key(f, ease='smooth', **r)
    c.layer(writhe(f, 0.7, loop=False, f0=6, f1=f - 8))
    c.mark(cry=s0 - 14)
    return c


def made():
    return (gorgon_coil, gorgon_glance, gorgon_strike, gorgon_strike_2, gorgon_dance, gorgon_dance_2, gorgon_tresses, gorgon_portrait)
