"""
Mother Hydra's carried clips (docs/CREATURE_MODELS.md §8; her sheet's Rework), made for the game's frame data
(tools/creatures/export_data.mjs -> build/game.json), each made twice: as she is in her first phase (the four necks put away in her
back) and in her second (`<clip>@1`: the necks out, reared over her shoulders and writhing). The tale gives her a name and no gait, so
how she goes is invented, fitting a sea matron who stands on eight tendrils: she waits swaying over them like weed in a swell, her
gills working, the ends of her tendrils curling and lifting one after another round the ring; she walks as an octopus walks the sea
floor, four tendrils reaching while four carry her, the heavy trunk rolling over them, the long arms swinging after it; she runs low,
the trunk thrown forward and the arms streaming back. Nothing of her is held still: every clip lays a breath, a sway and the stirring
of the tendrils' ends over what it keys (`alive`, `drag`), the game's own springs carry her fins, frills, skirt and necks
(mother_hydra.CHAINS), and the head and the fins come behind the trunk (FOLLOW).

Three clips the game lays over whatever plays (render/models/modelPlayer.ts): `speak`, her jaws worked to her voice; `stoop`, bowed
down onto her hands with her head low, while the fight has her head open; and `phase`, in mother_hydra_fall.py with her stagger, her
fall and her coming. Her blows are mother_hydra_blows.py.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

import biped_gait as gaitkit
from keykit import Clip
from motion import wander

import mother_hydra_stalks as stalks
from mother_hydra_poses import arc, bind, drag, fingered, led, gills, one_way, palms, rest, second, skew, staged, step, stir

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['mother_hydra']
PLANTS = tuple(f'plant{k}' for k in range(stalks.STALKS))
STARTS = {0: 0, 6: 6, 2: 12, 4: 18, 7: 40, 1: 46, 5: 52, 3: 58}  # of 80: the frame each tendril comes down (two fours, each rippling from her front to her back)
SIDES = (('L', 1.0), ('R', -1.0))


def alive(n, breaths=3, size=1.0, seed=0.0, loop=True, ease=10.0):
    """A clip's layer: what never rests in her. A breath that lifts the chest, works the gills and the jaws and passes on late to the
    head, the crest and the skirt; the hands drifting and the claws closing and opening, each in its own time. In a clip that ends it
    is eased in and out over `ease` frames, so the clip leaves from and returns to the carried pose."""
    def layer(f, ch):
        u = f / n
        w = size if loop else size * min(1.0, f / ease, (n - f) / ease)
        if w <= 0.0:
            return
        b, late = wander(u, breaths, seed=seed), wander(u - 0.05, breaths, seed=seed)
        ch.add('hips', (0.0, 0.07 * w * b, 0.0))
        ch.add('spine', (1.2 * w * b, 0.0, 0.0))
        ch.add('chest', (-3.0 * w * b, 0.0, 0.0))
        ch.add('neck', (0.6 * w * late, 0.0, 0.0))
        ch.add('head', (1.0 * w * late, 0.0, 0.6 * w * sin(tau * u + seed)))
        ch.add('jaw', (2.2 * w * late, 0.0, 0.0))
        ch.add('gillL', (0.0, -7.0 * w * max(0.0, b), 0.0))
        ch.add('gillR', (0.0, 7.0 * w * max(0.0, b), 0.0))
        ch.add('crest', (2.5 * w * wander(u - 0.1, breaths, seed=seed), 0.0, 1.5 * w * sin(tau * u * 2 + seed)))
        ch.add('mane', (2.0 * w * wander(u - 0.12, breaths, seed=seed), 0.0, 0.0))
        ch.add('skirt', (1.6 * w * late,))
        for s, sx in SIDES:
            own = 1.9 if sx > 0 else 0.0
            ch.add('hand' + s, (0.2 * w * sin(tau * u + own), 0.16 * w * late + 0.14 * w * sin(tau * u * 2 + own), 0.22 * w * sin(tau * u + 1.0 + own)))  # (metres: she is ten tall)
            ch.add('elbow' + s, (0.25 * sx * w * sin(tau * u + 0.6 + own), 0.0, 0.2 * w * sin(tau * u * 2 + own)))  # the elbows drifting out and in
            ch.add('curl' + s, (16.0 * w * (0.5 + 0.5 * sin(tau * u * 2 + own)),))
            for i in (1, 2, 3):  # (her fingers working one after another, the claws flexing after them)
                ch.add(f'f{i}{s}', (5.0 * w * sin(tau * u * 2 + own + 1.1 * i), 0.0, 0.0))
                ch.add(f'c{i}{s}', (6.0 * w * (0.5 + 0.5 * sin(tau * u * 2 + own + 1.1 * i - 0.8)), 0.0, 0.0))
            ch.add('hand' + s + '_rot', (9.0 * w * sin(tau * u * 2 + own), 0.0, 7.0 * w * sin(tau * u + own)))
    return layer


def ripple(n, turns=1, curl=14.0, lift=0.1):
    """A clip's layer: the tendrils' ends lifting and curling one after another round the ring."""
    def layer(f, ch):
        a = tau * turns * f / n
        for k in range(stalks.STALKS):
            pulse = max(0.0, sin(a - k * tau / stalks.STALKS)) ** 4
            ch.add(f'tail{k}', (curl * pulse, lift * pulse))
    return layer


def idle(sk, mod):
    """Swaying over her planted tendrils like weed in a swell: the hips drawn slowly round a figure of eight, the trunk coming after
    them, the head turned to one side and held, then the other; the breath, the hands and the tendrils' ends never still."""
    n = 240
    b = mod.base(sk, mod)
    c = Clip('idle', n, loop=True, base=b)

    def sway(f, ch):
        a = tau * f / n
        ch.add('hips', (0.38 * sin(a), -0.12 - 0.1 * cos(2 * a), 0.2 * sin(2 * a + 0.8)))
        ch.add('hips_rot', (2.0 * sin(2 * a), 6.0 * sin(a - 0.4), -4.5 * sin(a)))
        ch.add('spine', (1.5 * sin(2 * a - 0.5), -3.5 * sin(a - 0.8), 3.2 * sin(a - 0.3)))
        ch.add('chest', (1.5 * sin(2 * a - 0.9), -4.5 * sin(a - 1.2), 2.6 * sin(a - 0.6)))
    head, neck = b['head'], b['neck']
    c.key(0, head=head, neck=neck)
    c.key(55, ease='smooth', head=head + [2, 11, 3], neck=neck + [0, 6, 0])
    c.key(110, ease='smooth', head=head + [1, 9, 2], neck=neck + [0, 5, 0])
    c.key(160, ease='smooth', head=head + [-2, -9, -3], neck=neck + [0, -5, 0])
    c.key(205, ease='smooth', head=head + [-1, -8, -2], neck=neck + [0, -4, 0])
    c.key(n, ease='smooth', head=head, neck=neck)
    c.layer(sway).layer(alive(n, 3, seed=0.7)).layer(drag(n, 1.0, turns=2, loop=True)).layer(ripple(n))
    if second(mod):
        c.layer(stir(n, 1.0, turns=2))
    for a in PLANTS:
        c.plant(a, 0, n)
    return c


TRACK = {1: (0.25, 0.4), 6: (0.25, 0.4), 2: (0.0, -0.3), 5: (0.0, -0.3)}  # where the two tendrils of each flank step, from where they stand
# (metres out, ahead): the fore one further out and ahead, the hind one nearer and behind, so the one carried back never meets the
# one reaching forward


def _trail(v, duty, open_=22.0, snap=10.0):
    """A stepping tendril's end, `v` of the way round its cycle: drawn open and lifted as it swings, curled tight as it comes down
    and let out again (curl in degrees, lift in metres)."""
    if v >= duty:
        sw = (v - duty) / (1.0 - duty)
        return np.array([-open_ * sin(pi * sw), 0.12 * sin(pi * sw)])
    x = min(1.0, v / 0.25)
    return np.array([snap * 6.75 * x * (1.0 - x) ** 2, 0.0])


def _stepping(c, n, stride, period, stance, lift, sink, reach=0.25):
    """The tendrils' steps laid on clip `c`: each planted point carried back under her as the ground goes by, then swung up, out and
    forward to come down ahead; its end held as it lies while it stands, and trailing as it swings."""
    duty = stance / period
    travel = stride * period / n * duty
    starts = {k: STARTS[k] * period // 80 for k in STARTS}

    def layer(f, ch):
        for k in range(stalks.STALKS):
            v = ((f - starts[k]) / period) % 1.0
            along, sw = step(v, duty)
            p = stalks.plant(k) + stalks.way(stalks.ANGLE[k]) * reach * sin(pi * sw)
            out, ahead = TRACK.get(k, (0.0, 0.0))
            p[0] += out * (1.0 if p[0] > 0 else -1.0)
            p[2] += ahead + along * travel
            p[1] += arc(sw, lift)
            ch[f'plant{k}'] = p
            ch[f'bear{k}'] = np.array([4.0 * sin(pi * sw) * (1.0 if stalks.way(stalks.ANGLE[k])[0] > 0 else -1.0)])
            ch.add(f'tail{k}', _trail(v, duty))
        ch.add('hips', (0.0, -sink, 0.0))
    c.layer(layer)
    for k in range(stalks.STALKS):
        for j in range(n // period):
            c.plant(f'plant{k}', starts[k] + j * period, starts[k] + j * period + stance)
        c.mark(**{f'plant{k}': [(starts[k] + j * period) % n for j in range(n // period)]})  # each tendril's footfall, where it comes down (the game's prints, rings and steps: modelSteps.ts)


def walk(sk, mod):
    """As an octopus walks the sea floor: four tendrils reach while four carry her, the trunk rolling and dipping over them, the
    shoulders turned against the hips, the long arms swinging late after the shoulders, the head held on what she goes toward."""
    n = 80
    c = Clip('walk', n, loop=True, stride=GAME['speed'] * n / 60.0, base=mod.base(sk, mod))

    def roll(f, ch):
        a = tau * f / n
        ch.add('hips', (0.1 * sin(a), 0.07 * cos(2 * a + 0.6), 0.05 * sin(2 * a)))
        ch.add('hips_rot', (4.0 + 1.2 * cos(2 * a), 5.0 * sin(a), -2.6 * sin(a + 0.5)))
        ch.add('spine', (1.0, -2.6 * sin(a - 0.3), 1.6 * sin(a + 0.2)))
        ch.add('chest', (1.5 * cos(2 * a - 0.5), -4.0 * sin(a - 0.5), 1.5 * sin(a)))
        ch.add('neck', (-2.0, 0.6 * sin(a - 0.7), 0.0))
        ch.add('head', (-3.0 + 1.2 * cos(2 * a - 1.0), 0.8 * sin(a - 0.9), -1.0 * sin(a - 0.4)))
        ch.add('handL', (0.3 + 0.05 * sin(a), 0.4 + 0.1 * cos(2 * a - 1.2) + 0.14 * sin(a - 0.9) ** 2, 0.6 * sin(a - 0.9)))  # (carried a little higher and wider than she waits with them: clear of the tendrils reaching under them)
        ch.add('handR', (-0.3 - 0.05 * sin(a), 0.35 + 0.1 * cos(2 * a - 0.4) + 0.14 * sin(a - 1.15) ** 2, -0.6 * sin(a - 1.15)))  # (each arm swings 1.2 m fore and aft, rising at the ends of its swing, the right a little after the left)
        ch.add('handL_rot', (6.0 * sin(a - 1.3), 0.0, 0.0))
        ch.add('handR_rot', (-6.0 * sin(a - 1.3), 0.0, 0.0))
        ch.add('skirt', (2.5 * cos(2 * a - 0.8),))
    _stepping(c, n, c.stride, period=80, stance=50, lift=0.85, sink=0.28)
    c.layer(roll).layer(alive(n, 2, 0.6, seed=1.3)).layer(drag(n, 0.5, turns=2, loop=True))
    if second(mod):
        c.layer(stir(n, 1.1, turns=2))
    return c


def run(sk, mod):
    """Low and fast: the trunk thrown forward, the hips dropped between the tendrils, which take two quick reaches to the walk's one;
    the arms drawn back and streaming, the head thrust out, the jaws wider."""
    n = 90
    b = mod.base(sk, mod)
    c = Clip('run', n, loop=True, stride=7.0, base=b)
    for s, sx in SIDES:
        c.key(0, **{'hand' + s: b['hand' + s] + [sx * 0.7, 0.6, -1.0], 'hand' + s + '_rot': (18.0, 0.0, 0.0)})

    def bound(f, ch):
        a = tau * f / n * 2
        ch.add('hips', (0.07 * sin(a * 0.5), 0.11 * cos(a + 0.5), 0.3 + 0.08 * sin(a)))
        ch.add('hips_rot', (11.0 + 2.5 * cos(a), 4.0 * sin(a * 0.5), -2.0 * sin(a * 0.5 + 0.5)))
        ch.add('spine', (5.0 + 1.5 * cos(a - 0.5), -2.0 * sin(a * 0.5 - 0.3), 0.0))
        ch.add('chest', (5.0 + 2.0 * cos(a - 1.0), -3.0 * sin(a * 0.5 - 0.5), 0.0))
        ch.add('neck', (-8.0 + 1.0 * cos(a - 1.4), 0.0, 0.0))
        ch.add('head', (-12.0 + 2.0 * cos(a - 1.8), 0.0, 0.0))
        ch.add('jaw', (7.0 + 2.0 * cos(a - 2.0), 0.0, 0.0))
        ch.add('handL', (0.0, 0.12 * cos(a - 1.6) + 0.2 * sin(a * 0.5 - 0.9) ** 2, 0.65 * sin(a * 0.5 - 0.9)))
        ch.add('handR', (0.0, 0.12 * cos(a - 2.2) + 0.2 * sin(a * 0.5 - 1.2) ** 2, -0.65 * sin(a * 0.5 - 1.2)))  # (the trailing arms pump 1.3 m, one against the other, over each pair of bounds)
        ch.add('skirt', (5.0 + 3.0 * cos(a - 0.8),))
        ch.add('tails', (-14.0, 0.0, 0.0, 0.0))
    _stepping(c, n, c.stride, period=45, stance=23, lift=0.7, sink=0.6, reach=0.15)
    c.layer(bound).layer(alive(n, 4, 0.6, seed=2.1)).layer(drag(n, 0.4, turns=4, loop=True))
    if second(mod):
        c.layer(stir(n, 1.4, turns=4, lift=-0.1))
    return c


def turn(sk, mod, angle=0.7):
    """Turning where she stands, to her left: the tendrils walk her round, each planted point carried round her middle with the
    floor, then lifted and set down ahead of the turn; the head leads, the trunk leans in, the arms swing out a little."""
    n = 80
    duty = 50 / 80
    c = Clip('turn', n, loop=True, stride=angle, base=mod.base(sk, mod))

    def round_(f, ch):
        for k in range(stalks.STALKS):
            v = ((f - STARTS[k]) / n) % 1.0
            along, sw = step(v, duty)
            a = angle * duty * along
            p = stalks.plant(k)
            x, z = p[0], p[2]
            q = np.array([x * cos(a) + z * sin(a), p[1] + arc(sw, 0.6), -x * sin(a) + z * cos(a)])
            ch[f'plant{k}'] = q + stalks.way(stalks.ANGLE[k]) * 0.15 * sin(pi * sw)
            ch[f'bear{k}'] = np.array([np.degrees(a)])
            ch.add(f'tail{k}', _trail(v, duty, open_=14.0, snap=7.0))
        u = tau * f / n
        ch.add('hips', (0.05 * sin(u), -0.12 + 0.04 * cos(2 * u), 0.0))
        ch.add('hips_rot', (1.0, 3.0 + 2.0 * sin(u), 2.0 + 1.0 * sin(u + 0.6)))
        ch.add('spine', (0.0, 3.0 + 1.5 * sin(u - 0.4), 1.0))
        ch.add('chest', (0.0, 4.0 + 2.0 * sin(u - 0.8), 1.0 * sin(u)))
        ch.add('neck', (0.0, 4.0, 0.0))
        ch.add('head', (0.0, 7.0 + 2.0 * sin(u - 1.2), -2.0))
        ch.add('handL', (0.1, 0.06 * cos(2 * u), 0.12 * sin(u - 1.0)))
        ch.add('handR', (-0.06, 0.06 * cos(2 * u - 0.9), -0.12 * sin(u - 1.0)))
    c.layer(round_).layer(alive(n, 2, 0.6, seed=0.4)).layer(drag(n, 0.5, turns=2, loop=True))
    if second(mod):
        c.layer(stir(n, 1.0, turns=2))
    return c


def _jolt(n, peak, size=1.0, toward=(0.0, 0.0)):
    """A flinch's layer, for what the blow sends through the rest of her: the skirt thrown out, the tendrils' ends snatched tight,
    the tendrils on the struck side giving under her, the claws clenched; all let go again by the clip's end."""
    def layer(f, ch):
        w = size * (f / peak if f < peak else max(0.0, 1.0 - (f - peak) / (n - peak - 2.0)) ** 2)
        late = size * (max(0.0, (f - 2.0) / peak) if f < peak + 2 else max(0.0, 1.0 - (f - peak - 2.0) / (n - peak - 4.0)) ** 2)
        ch.add('skirt', (9.0 * late,))
        ch.add('tails', (16.0 * late, 0.06 * late, 0.0, 0.0))
        ch.add('curlL', (22.0 * w,))
        ch.add('curlR', (22.0 * w,))
        ch.add('crest', (-9.0 * late, 0.0, 0.0))
        ch.add('mane', (7.0 * late, 0.0, 0.0))
        for k in range(stalks.STALKS):
            d = stalks.way(stalks.ANGLE[k])
            ch.add(f'tail{k}', (10.0 * late * max(0.0, d[0] * toward[0] + d[2] * toward[1]), 0.0))
    return layer


def _hurt(name, frames, peak, toward, **at_peak):
    make = gaitkit.flinch(name, frames, peak, **at_peak)

    def made(sk, mod):
        c = make(sk, mod)
        c.layer(_jolt(frames, peak, toward=toward))
        if second(mod):
            c.layer(stir(frames, 1.6, loop=False, f0=0, f1=frames, turns=1))
        return c
    made.__name__ = name
    return made


hurt_front = _hurt('hurt_front', 28, 6, (0.0, 1.0), hips=(0.0, -0.1, -0.3), hips_rot=(-3, 0, 0), spine=(-5, 0, 0), chest=(-8, 0, 0), neck=(-3, 0, 0), head=(6, 0, 0),
                   jaw=(7, 0, 0), gillL=(0, -14, 0), gillR=(0, 14, 0), handL=(0.3, 0.25, -0.15), handR=(-0.3, 0.25, -0.15))
hurt_back = _hurt('hurt_back', 28, 6, (0.0, -1.0), hips=(0.0, -0.08, 0.3), hips_rot=(4, 0, 0), spine=(5, 0, 0), chest=(7, 0, 0), neck=(-4, 0, 0), head=(-9, 0, 0),
                  jaw=(7, 0, 0), gillL=(0, -14, 0), gillR=(0, 14, 0), handL=(0.2, 0.15, 0.3), handR=(-0.2, 0.15, 0.3))
hurt_left = _hurt('hurt_left', 26, 5, (1.0, 0.0), hips=(-0.28, -0.08, 0.0), hips_rot=(0, -5, -4), spine=(0, -4, -4), chest=(0, -6, -5), neck=(0, 4, 3), head=(2, 8, 5),
                  jaw=(6, 0, 0), gillL=(0, -16, 0), gillR=(0, 8, 0), handL=(0.1, 0.35, -0.2), handR=(-0.3, 0.1, 0.1))
hurt_right = _hurt('hurt_right', 26, 5, (-1.0, 0.0), hips=(0.28, -0.08, 0.0), hips_rot=(0, 5, 4), spine=(0, 4, 4), chest=(0, 6, 5), neck=(0, -4, -3), head=(2, -8, -5),
                   jaw=(6, 0, 0), gillL=(0, -8, 0), gillR=(0, 16, 0), handL=(0.3, 0.1, 0.1), handR=(-0.1, 0.35, -0.2))


def bowed(b, low=0.0, head=0.0):
    """The pose of her stoop: sunk between her tendrils and bowed far forward onto her hands, the head brought low before her."""
    r = rest(b)
    r.update(hips=np.array([0.0, -2.0 - low, 0.7]), hips_rot=np.array([34.0, 0, 0]), spine=np.array([24.0, 0, 0]), chest=np.array([22.0, 0, 0]),
             neck=np.array([-12.0, 0, 0]), head=np.array([-20.0 + head, 0, 0]), jaw=np.array([4.0, 0, 0]), hang=np.array([0.0]),
             handL=np.array([2.3, 0.55, 3.4]), handR=np.array([-1.9, 0.55, 3.8]), elbowL=np.array([1.0, 0.6, -0.3]), elbowR=np.array([-1.0, 0.6, -0.3]),
             curlL=np.array([-6.0]), curlR=np.array([-6.0]),
             skirt=np.array([26.0]), tails=np.array([-10.0, 0.0, 0.0, 0.0]))
    for k in range(stalks.STALKS):
        r[f'plant{k}'] = stalks.plant(k) + stalks.way(stalks.ANGLE[k]) * 0.7
    r = palms(skew(r, 0.8), L=((0.3, -0.15, 0.95), (0.0, -1.0, 0.0)), R=((-0.4, -0.15, 0.9), (0.0, -1.0, 0.0)))  # her weight on her palms, the claws ahead
    return gills(r, 10.0)


def stoop(sk, mod):
    """Bowed down onto her hands, the head low before her: what the game lays over her while her head is open
    (render/models/modelPlayer.ts `stoop`; systems/hurt.ts `stooped`). A loop: she heaves there, the gills working hard, the weight
    shifting from one hand to the other."""
    n = 96
    b = mod.base(sk, mod)
    c = Clip('stoop', n, loop=True, base=b)
    c.key(0, **bowed(b))

    def heave(f, ch):
        a = tau * f / n
        ch.add('hips', (0.08 * sin(a), 0.05 * sin(2 * a), 0.0))
        ch.add('hips_rot', (1.5 * sin(2 * a), 0.0, 2.0 * sin(a)))
        ch.add('chest', (-2.5 * sin(2 * a), 2.0 * sin(a - 0.5), 0.0))
        ch.add('head', (3.0 * sin(2 * a - 0.6), 5.0 * sin(a - 0.9), 2.0 * sin(a)))
        ch.add('jaw', (5.0 + 5.0 * sin(2 * a - 0.9), 0.0, 0.0))
        ch.add('gillL', (0.0, -8.0 - 8.0 * sin(2 * a), 0.0))
        ch.add('gillR', (0.0, 8.0 + 8.0 * sin(2 * a), 0.0))
        ch.add('crest', (4.0 * sin(2 * a - 1.2), 0.0, 0.0))
        ch.add('curlL', (5.0 + 5.0 * sin(a),))
        ch.add('curlR', (5.0 - 5.0 * sin(a),))
        ch.add('skirt', (3.0 * sin(2 * a - 0.5),))
    c.layer(heave).layer(drag(n, 0.8, turns=1, loop=True)).layer(ripple(n, curl=10.0, lift=0.06))
    if second(mod):
        c.layer(stir(n, 1.2, turns=1, lift=-0.2))
    return c


def speak(sk, mod):
    """Her voice, laid over whatever plays by its loudness: the needle-toothed jaws worked wide, the head lifted to it, the gills
    standing out and the crest raised on each word."""
    n = 48
    b = mod.base(sk, mod)
    c = Clip('speak', n, loop=True, base=b)
    jaw, head, neck, crest = b['jaw'], b['head'], b['neck'], b['crest']
    shut = dict(jaw=jaw, head=head, neck=neck, crest=crest, gillL=b['gillL'], gillR=b['gillR'])
    c.key(0, **shut)
    for at, wide, lift in ((7, 16, -3), (14, 6, -1), (22, 20, -4), (30, 9, -2), (38, 17, -3)):
        c.key(at, ease='smooth', jaw=jaw + [wide, 0, 0], head=head + [lift, 0, 0], neck=neck + [lift * 0.5, 0, 0], crest=crest + [wide * 0.5, 0, 0],
              gillL=b['gillL'] + [0, -wide * 0.7, 0], gillR=b['gillR'] + [0, wide * 0.7, 0])
    c.key(n, ease='smooth', **shut)
    return c


CARRIED = (idle, walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right, stoop)


def clips(sk, mod):
    import mother_hydra_blows as blows
    import mother_hydra_fall as fall
    bind(mod, sk)
    first = [make(sk, mod) for make in CARRIED]
    later = [staged(make)(sk, mod) for make in CARRIED]
    more = [make(sk, mod) for make in (*fall.made(), *blows.made())]
    return [fingered(one_way(led(c, mod, sk))) for c in first + later + more + [speak(sk, mod)]]
