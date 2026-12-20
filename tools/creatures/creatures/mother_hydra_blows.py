"""
Mother Hydra's blows (docs/CREATURE_MODELS.md §8; her sheet's Rework), each on the game's frames (build/game.json: its length, its
hit window, where its sphere goes), made for the body she has now. What strikes is brought into the game's sphere on every active
frame by reaching for it (mother_hydra_poses.reach: the arm first, then her whole trunk carried after it over her planted tendrils),
so her blows are long lunges of the trunk, never an arm alone:

- `hydra_clasp`: she rears, the long arms lifted wide, and comes down bowed far over, the two great hands closing on the floor
  before her;
- `hydra_paws` and `hydra_paws_2`: the heads' sweep that became her arms' (2026-12-06): wound far round to her right she rakes the
  right claws low across the whole floor before her, the trunk unwinding after them, and ends wound to her left with the left arm
  drawn back; the second link rakes the left claws back the other way;
- `hydra_hop`: she gathers her tendrils under her, coiled, springs, and comes down on them splayed, the hands slammed to the floor;
- `hydra_spawn`: she rears with her arms and her tendrils' ends lifted and drives them down into the floor, calling up what
  reaches out of the water;
- `hydra_spit` (her second phase): she rears back, cheeks full, the necks rearing with her, and whips forward to throw the gout
  from her jaws, on the game's frame and at its place;
- `hydra_depths` and `hydra_depths_burst` (her second phase): sunk low she draws the sea to her in two long hauls of the arms, the
  necks hauling with them, and ends coiled tight; then bursts, everything of her thrown outward at once.

- `hydra_eels` and `hydra_eels_2` (her second phase; 2026-12-20, the author: "do the eels attack at all ?"): the necks' own blow.
  She rears with her arms opened wide, the four eels standing over her, and throws herself down onto her claws as the upper pair
  strikes the floor before her; as she heaves herself up again the longer lower pair comes down at her feet, one to each side.

In her second phase the first five are made again (`<clip>@1`) with the necks writhing through them and striking where she strikes.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from keykit import Clip

import mother_hydra_stalks as stalks
from mother_hydra_clips import GAME, alive
from mother_hydra_poses import OTHER, SIGN, carried, carried_to, drag, face, gills, head_at, lifted, palms, polar, reach, rest, second, sent, shudder, skew, splayed, staged, stir, turned, way

M = GAME['moves']
TURNS = 1.0  # how much of a bearing her trunk turns to a claw that reaches along it (the arm does the rest)


def _window(name):
    return M[name]['hit']['window']


def _clip(name, mod, sk, stage=None):
    b = mod.base(sk, mod, stage=stage)
    return Clip(name, M[name]['frames'], base=b), rest(b)


def _necks(c, mod, f0, f1, targets=None, at=None, size=1.5):
    """Her second phase's necks through a blow: writhing harder while it lasts and, where it strikes, thrown at `targets` about
    frame `at` and drawn back."""
    if not second(mod):
        return
    c.layer(stir(c.frames, size, loop=False, f0=f0, f1=f1, turns=1))
    for k, to in (targets or {}).items():
        home = head_at(k)
        c.key(max(0, at - 12), ease='linear', **sent(k, home, 0.0))
        c.key(at, ease='in', **sent(k, to, 0.85))
        c.key(at + 6, ease='out', **sent(k, np.asarray(to, float) + [0.0, 0.3, 0.2], 0.7))
        c.key(min(c.frames, at + 26), ease='smooth', **sent(k, home, 0.0))


# --- the sweeps ---

BACK = 102.0  # how far round behind the turn the other arm is thrown, in degrees: out and a little back, clear of where the necks leave her


def swept(mod, sk, r, side, bearing, out=8.25, up=1.45, sink=1.42, lean=1.5, bow=1.8, yaw=None):
    """Her pose reaching `side`'s claws to the point `out` metres off on `bearing` (degrees to her right), `up` off the floor: the
    trunk wound toward it over her planted tendrils, bowed and sunk, the arm laid out along the bearing and the claws opened flat,
    the other arm thrown back behind the turn, the head on what the claws go for."""
    sx = SIGN[side]
    turn = -(bearing + sx * 25.0) * TURNS if yaw is None else yaw
    d = polar(bearing, 1.0, 0.0)
    keys = dict(r, hang=(0.0,), hips=d * lean + [0.0, -sink, 0.0], hips_rot=(20.0 * bow, 0.5 * turn, -3.0 * sx), spine=(18.0 * bow, 0.22 * turn, 0.0),
                chest=(16.0 * bow, 0.28 * turn, -4.0 * sx), neck=(-8.0 * bow, 0.0, 0.0), head=(-16.0 * bow, -0.12 * turn, 0.0), jaw=(8, 0, 0),
                skirt=(18.0,), tails=(-10.0, 0.05, 0.0, 0.0))
    a = radians(bearing)
    keys.update(turned(side, d + [0.0, -0.17, 0.0], (-sx * cos(a), 0.0, -sx * sin(a))))  # the claws laid out along the bearing, the palm leading the rake
    keys['curl' + side] = (-12.0,)
    keys['elbow' + side] = (0.3 * sx, 0.9, -0.3)
    o = OTHER[side]
    back = radians(turn - sx * BACK)
    keys['hand' + o] = np.asarray(keys['hips'], float) + [sin(back) * 3.7, 6.0, cos(back) * 3.7]
    keys.update(face(o, -35.0, turn - sx * BACK))
    keys['curl' + o] = (26.0,)
    keys['wrist' + o] = (1.0,)  # (a hand thrown back only trails its forearm)
    wide = radians(turn - sx * 80.0)  # (her own side as she is turned: the pole is told in the world, and she is wound a quarter round)
    keys['elbow' + o] = (sin(wide) * 0.9, 0.2, cos(wide) * 0.9)  # its elbow out to its side, not up behind her where the necks leave her back
    keys = reach(mod, sk, keys, side, 'claw' + side, polar(bearing, out, up))
    return gills(keys, 14.0)


def _sweep(c, mod, sk, r, side, f0, f1, a0, a1):
    """The claws raked round from bearing `a0` to `a1` over the frames `f0`..`f1`, keyed on every frame (where the game wounds)."""
    for f in range(f0, f1 + 1):
        t = (f - f0) / (f1 - f0)
        low = 1.35 + 0.3 * abs(2.0 * t - 1.0)  # (lowest where it crosses before her)
        keys = swept(mod, sk, r, side, a0 + (a1 - a0) * t, up=low)
        keys['jaw'] = (8.0 - 6.0 * (1.0 - abs(2.0 * t - 1.0)), 0.0, 0.0)  # (the jaw drawn shut a little as the arm crosses under it)
        c.key(f, ease='linear', **keys)


def _link(mod, sk, r):
    """Where the first sweep ends and the second begins: wound to her left, the right arm across her after its sweep and rising,
    the left drawn far back for its own."""
    keys = swept(mod, sk, r, 'R', -128.0, out=5.2, up=3.8, sink=0.8, lean=0.5, bow=0.9, yaw=110.0)
    keys.update(handL=np.asarray(keys['hips'], float) + polar(-150.0, 3.3, 6.6), curlL=(-10.0,), elbowL=(0.8, 0.9, -0.3), wristL=(1.0,), **face('L', -60.0, 150.0))
    return carried(keys)  # (between two sweeps her hands go round with her turning trunk, not straight through it)


def hydra_paws(sk, mod):
    a0, a1 = M['hydra_paws']['hit']['arc']
    f0, f1 = _window('hydra_paws')
    c, r = _clip('hydra_paws', mod, sk)
    c.key(0, **r)
    c.key(10, ease='smooth', **way(r, swept(mod, sk, r, 'L', 30.0, out=5.0, up=4.0, sink=0.2, lean=0.3, bow=0.3, yaw=14.0), 0.3))  # a first sway away from it
    coil = swept(mod, sk, r, 'R', a0 + 22.0, out=6.2, up=5.6, sink=0.5, lean=0.5, bow=0.5)
    c.key(28, ease='smooth', **carried(dict(coil, jaw=(12, 0, 0), crest=(14, 0, 0))))  # wound round to her right, the right arm lifted back and wide
    _sweep(c, mod, sk, r, 'R', f0, f1, a0, a1)
    c.key(M['hydra_paws']['frames'], ease='out', **_link(mod, sk, r))
    c.layer(drag(c.frames, 1.2, turns=1))
    _necks(c, mod, 0, c.frames + 14, size=1.8)
    c.mark(hit0=f0, hit1=f1)
    return c


def hydra_paws_2(sk, mod):
    a0, a1 = M['hydra_paws_2']['hit']['arc']
    f0, f1 = _window('hydra_paws_2')
    c, r = _clip('hydra_paws_2', mod, sk)
    c.key(0, **_link(mod, sk, r))
    c.key(4, ease='linear', handR=(-1.5, 5.6, 2.2))  # (the right hand comes back before her breast to its own side, then out behind the turn)
    c.key(9, ease='smooth', **carried(dict(swept(mod, sk, r, 'L', a0 - 20.0, out=6.4, up=5.0, sink=0.6, lean=0.5, bow=0.5), jaw=(12, 0, 0))))  # the left arm at the top of its swing
    _sweep(c, mod, sk, r, 'L', f0, f1, a0, a1)
    over = swept(mod, sk, r, 'L', a1 + 26.0, out=7.0, up=3.4, sink=0.8, lean=0.6, bow=0.9)
    c.key(f1 + 9, ease='out', **carried(over))  # carried on round
    c.key(f1 + 22, ease='smooth', **way(over, r, 0.6, hang=(0.6,)))
    c.key(M['hydra_paws_2']['frames'], ease='smooth', **r)
    c.layer(drag(c.frames, 1.2, turns=1))
    _necks(c, mod, -14, c.frames, size=1.8)
    c.mark(hit0=f0, hit1=f1)
    return c


# --- the clasp ---

def _down(mod, sk, r, wide, ahead=5.7, up=0.85, close=0.0):
    """Bowed far over, both hands on the floor before her, `wide` metres to each side of her middle; `close` 0..1 as they shut."""
    keys = dict(r, hang=(0.0,), hips=(0.0, -1.6, 1.0), hips_rot=(30, 0, 0), spine=(22, 0, 0), chest=(20, 0, 0), neck=(-10, 0, 0), head=(-24, 0, 0),
                jaw=(10.0 - 14.0 * close, 0, 0), skirt=(24.0,), tails=(-14.0, 0.1, 0.0, 0.0), elbowL=(1.0, 0.7, -0.2), elbowR=(-1.0, 0.7, -0.2),
                curlL=(-10.0 + 44.0 * close,), curlR=(-10.0 + 40.0 * close,))
    keys = palms(skew(keys, 0.7 - 0.5 * close), L=((-0.5 - 0.3 * close, -0.15, 0.85 - 0.3 * close), (-1.0, -0.6 + 0.4 * close, 0.0)),
                 R=((0.45 + 0.3 * close, -0.15, 0.9 - 0.3 * close), (1.0, -0.6 + 0.4 * close, 0.0)))  # the palms come down and in on what she takes
    keys = splayed(keys, 0.3)
    for _ in range(2):
        keys = reach(mod, sk, keys, 'L', 'clawL', (wide, up, ahead + 0.3 * close))
        keys = reach(mod, sk, keys, 'R', 'clawR', (-0.88 * wide, up + 0.12, ahead + 0.25 + 0.3 * close))  # (her right a little ahead of her left)
    return gills(keys, 18.0)


def hydra_clasp(sk, mod):
    f0, f1 = _window('hydra_clasp')
    c, r = _clip('hydra_clasp', mod, sk)
    c.key(0, **r)
    drawn = dict(r, hips=(0.0, 0.1, -0.3), spine=(-3, 0, 0), chest=(-7, 0, 0), handL=(3.0, 7.2, 0.6), handR=(-3.0, 6.6, 0.7), curlL=(-8.0,), curlR=(-4.0,),
                 jaw=(4, 0, 0), crest=(8, 0, 0))
    drawn = palms(skew(drawn, -0.6), L=((0.45, 0.5, 0.75), (-0.2, -0.6, 0.8)), R=((-0.45, 0.35, 0.8), (0.2, -0.7, 0.7)))
    c.key(13, ease='smooth', **drawn)
    high = dict(drawn, hips=(0.0, 0.32, -0.55), hips_rot=(-5, 0, 0), spine=(-7, 0, 0), chest=(-13, 0, 0), neck=(4, 0, 0), head=r['head'] + [8, 0, 0],
                handL=(3.3, 8.9, 0.3), handR=(-3.0, 8.4, 0.6), elbowL=(1.0, 0.3, -0.5), elbowR=(-1.0, 0.3, -0.5),
                curlL=(-16.0,), curlR=(-12.0,), jaw=(12, 0, 0), crest=(18, 0, 0), mane=(12, 0, 0), skirt=(20.0,), tails=(14.0, 0.15, 0.0, 0.0))
    high = palms(skew(high, 0.8), L=((0.25, 0.85, 0.45), (-0.2, -0.3, 1.0)), R=((-0.15, 0.9, 0.4), (0.2, -0.3, 1.0)))  # the claws up, the palms to her prey
    c.key(30, ease='smooth', **gills(high, 26.0))  # reared, the arms lifted wide over her
    top = gills(dict(high, hips=(0.0, 0.36, -0.6), chest=(-14, 0, 0)), 30.0)
    c.key(35, ease='smooth', **top)
    c.key(f0 - 2, ease='in', **way(top, _down(mod, sk, r, 2.7), 0.5))  # (the fall spread over its last frames: no bone turns a sixth of a circle in one)
    for f in range(f0, f1 + 1):
        t = (f - f0) / (f1 - f0)
        c.key(f, ease='linear', **_down(mod, sk, r, 2.7 - 2.15 * t * t * (3 - 2 * t), close=t))
    shut = _down(mod, sk, r, 0.5, close=1.0)
    c.key(f1 + 8, ease='out', **dict(shut, hips=np.asarray(shut['hips'], float) + [0.0, -0.12, 0.1], head=(-18, 0, 0)))  # she bears down on what she holds
    c.key(f1 + 20, ease='smooth', **way(shut, r, 0.35, hang=(0.65,)))
    c.key(M['hydra_clasp']['frames'], ease='smooth', **r)
    c.layer(shudder(14, 34, 40, size=1.6, tremor=0.02)).layer(drag(c.frames, 1.0, turns=1))
    _necks(c, mod, 0, c.frames, targets={0: (1.6, 1.6, 6.4), 1: (-1.6, 1.6, 6.4)}, at=f1, size=1.6)
    c.mark(hit0=f0, hit1=f1)
    return c


# --- the hop ---

def hydra_hop(sk, mod):
    f0, f1 = _window('hydra_hop')
    go = M['hydra_hop']['motion']['window'][0]
    c, r = _clip('hydra_hop', mod, sk)
    c.key(0, **r)
    coiled = dict(r, hips=(0.0, -1.7, -0.5), hips_rot=(14, 0, 0), spine=(12, 0, 0), chest=(10, 0, 0), neck=(-8, 0, 0), head=r['head'] + [-12, 0, 0], jaw=(-6, 0, 0),
                  handL=(3.2, 5.0, -1.3), handR=(-3.2, 5.0, -1.3), **face('L', 34.0, -10.0), **face('R', 34.0, 10.0), curlL=(24.0,), curlR=(24.0,), crest=(-12, 0, 0),
                  skirt=(2.0,), tails=(30.0, 0.0, 0.0, 0.0))
    coiled = splayed(coiled, -0.55)
    c.key(14, ease='smooth', **way(r, coiled, 0.35))
    c.key(go - 4, ease='smooth', **coiled)  # gathered over her tendrils, coiled
    aloft = dict(r, hips=(0.0, 1.5, 0.5), hips_rot=(-8, 0, 0), spine=(-8, 0, 0), chest=(-10, 0, 0), neck=(4, 0, 0), head=r['head'] + [10, 0, 0], jaw=(12, 0, 0),
                 handL=(2.9, 9.0, 1.4), handR=(-2.6, 8.3, 1.8), curlL=(-14.0,), curlR=(-10.0,), crest=(16, 0, 0),
                 mane=(12, 0, 0), skirt=(4.0,), tails=(-30.0, 0.0, 0.0, 0.0))
    aloft = palms(skew(aloft, -0.7), L=((0.2, 0.75, 0.6), (0.0, -0.5, 1.0)), R=((-0.25, 0.6, 0.75), (0.0, -0.6, 0.9)))  # the claws lifted over what she falls on
    for k in range(stalks.STALKS):  # the tendrils let go of the floor from her front to her back and trail under her
        front = stalks.way(stalks.ANGLE[k])[2]
        left = go + 1 + (1 if front < 0 else 0)
        c.key(left, ease='linear', **{f'plant{k}': coiled[f'plant{k}']})
        hung = lifted(aloft, 2.0, k, out=-0.9)[f'plant{k}'] + [0.0, 0.0, 0.1]
        c.key(go + 4, ease='linear', **{f'plant{k}': hung})
        down = f0 + 3 + (0 if front > 0 else 2)
        c.key(down - 3, ease='smooth', **{f'plant{k}': lifted(aloft, 1.1, k, out=0.9)[f'plant{k}'] + [0.0, 0.0, 0.3]})
        c.key(down, ease='in', **{f'plant{k}': stalks.plant(k) + stalks.way(stalks.ANGLE[k]) * 1.1})
        c.key(M['hydra_hop']['frames'], ease='smooth', **{f'plant{k}': r[f'plant{k}']})
    trunk = lambda keys: {k: v for k, v in keys.items() if not k.startswith('plant')}  # noqa: E731
    c.key(go + 6, ease='out', **trunk(gills(aloft, 26.0)))  # sprung, stretched out in the air
    landed = dict(r, hang=(0.0,), hips=(0.0, -1.95, 0.5), hips_rot=(22, 0, 0), spine=(16, 0, 0), chest=(14, 0, 0), neck=(-10, 0, 0), head=(-14, 0, 0), jaw=(14, 0, 0),
                  handL=(3.3, 0.6, 2.7), handR=(-2.8, 0.6, 3.3), elbowL=(1.0, 0.7, -0.2), elbowR=(-1.0, 0.7, -0.2),
                  curlL=(-12.0,), curlR=(-12.0,), crest=(-18, 0, 0), mane=(-8, 0, 0), skirt=(38.0,), tails=(-26.0, 0.0, 0.0, 0.0))
    landed = palms(skew(landed, 0.8), L=((0.35, -0.15, 0.92), (0.0, -1.0, 0.0)), R=((-0.3, -0.15, 0.94), (0.0, -1.0, 0.0)))  # the palms slammed flat, the claws ahead
    c.key(f0 + 4, ease='in', **trunk(way(gills(aloft, 26.0), gills(landed, 30.0), 0.55)))
    c.key(f0 + 6, ease='linear', **trunk(gills(landed, 30.0)))  # down on them splayed, the hands slammed to the floor
    c.key(f1 + 8, ease='out', **trunk(dict(landed, hips=(0.0, -1.45, 0.4), hips_rot=(16, 0, 0), head=(-20, 0, 0), jaw=(6, 0, 0), crest=(6, 0, 0), skirt=(20.0,),
                                           tails=(8.0, 0.0, 0.0, 0.0))))  # thrown up a little off the floor by it
    c.key(f1 + 24, ease='smooth', **trunk(way(landed, r, 0.6, hang=(0.6,))))
    c.key(M['hydra_hop']['frames'], ease='smooth', **trunk(r))
    c.layer(drag(c.frames, 1.0, turns=1))
    _necks(c, mod, 0, c.frames, targets={k: head_at(k) * [1.5, 0.0, 1.0] + [0.0, 3.8 if k < 2 else 2.2, 3.0] for k in range(stalks.MAWS)}, at=f0 + 12, size=1.6)  # (a beat after her hands: they come down past where the necks rear)
    c.mark(hit0=f0, hit1=f1)
    return c


# --- her brood called ---

def hydra_spawn(sk, mod):
    at = M['hydra_spawn']['marks']['frame']
    c, r = _clip('hydra_spawn', mod, sk)
    c.key(0, **r)
    nape = 4 if second(mod) else -6  # (her neck not laid back once the necks are out: their roots lie close behind her nape)
    up = dict(r, hips=(0.0, 0.3, -0.3), hips_rot=(-4, 0, 0), spine=(-6, 0, 0), chest=(-12, 0, 0), neck=(nape, 0, 0), head=(-16, 0, 0), jaw=(10, 0, 0),
              handL=(2.8, 8.0, 1.2), handR=(-3.1, 8.7, 0.8), curlL=(-10.0,), curlR=(-14.0,), crest=(18, 0, 0),
              mane=(12, 0, 0), skirt=(16.0,), tails=(22.0, 0.9, 0.0, 0.0))
    up = palms(skew(up, 0.7), L=((0.3, 0.85, 0.4), (-0.3, -0.2, 1.0)), R=((-0.3, 0.9, 0.3), (0.3, -0.2, 1.0)))  # the arms lifted, calling
    c.key(12, ease='smooth', **way(r, up, 0.4))
    c.key(at - 10, ease='smooth', **gills(up, 28.0))  # reared, calling, her arms and her tendrils' ends lifted
    c.key(at - 6, ease='smooth', **gills(dict(up, hips=(0.0, 0.36, -0.35), tails=(26.0, 1.0, 0.0, 0.0)), 30.0))
    driven = dict(r, hang=(0.0,), hips=(0.0, -1.5, 0.5), hips_rot=(20, 0, 0), spine=(14, 0, 0), chest=(12, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0), jaw=(13, 0, 0),
                  handL=(2.4, 0.55, 3.1), handR=(-2.8, 0.55, 2.6), elbowL=(1.0, 0.7, -0.2), elbowR=(-1.0, 0.7, -0.2),
                  curlL=(30.0,), curlR=(26.0,), crest=(-10, 0, 0), skirt=(30.0,), tails=(-30.0, -0.05, 0.0, 0.0))
    driven = palms(skew(driven, -0.8), L=((0.2, -0.3, 0.93), (0.0, -1.0, 0.0)), R=((-0.35, -0.3, 0.9), (0.0, -1.0, 0.0)))  # the palms down, the claws dug in
    driven = splayed(driven, 0.5)
    c.key(at, ease='in', **gills(driven, 20.0))  # driven down into the floor
    c.key(at + 14, ease='out', **gills(dict(driven, hips=(0.0, -1.62, 0.55), head=(-4, 6, 0), jaw=(9, 0, 0), tails=(-34.0, -0.05, 0.0, 0.0)), 26.0))
    c.key(at + 30, ease='smooth', **gills(dict(driven, hips=(0.0, -1.4, 0.5), head=(-6, -7, 0), jaw=(11, 0, 0), skirt=(24.0,)), 16.0))  # held there, watching them rise
    c.key(at + 42, ease='smooth', **way(driven, r, 0.5, hang=(0.5,)))
    c.key(M['hydra_spawn']['frames'], ease='smooth', **r)
    c.layer(shudder(at, at + 6, at + 34, size=1.8, tremor=0.03)).layer(alive(c.frames, 2, 0.6, seed=0.9, loop=False)).layer(drag(c.frames, 1.6, turns=2))
    _necks(c, mod, 0, c.frames, targets={k: head_at(k) * ([0.75, 0.0, 0.0] if k < 2 else [1.2, 0.0, 1.0]) + ([0.0, 12.0, -1.1] if k < 2 else [0.0, 10.3, 0.3]) for k in range(stalks.MAWS)},
           at=at - 8, size=1.4)  # (the upper pair reared between her lifted arms, the lower pair outside them)
    return c


# --- her second phase's own ---

def hydra_spit(sk, mod):
    v = M['hydra_spit']['volley']
    at = v['frame']
    leaves = np.add(v.get('at', [0.0, 0.0, 0.0]), v.get('reach', [0.0, 0.0, 0.0])) if 'at' in v or 'reach' in v else np.array([0.0, GAME['aim'], GAME['radius'] + 0.3])
    c, r = _clip('hydra_spit', mod, sk, stage=1)
    c.key(0, **r)
    back = dict(r, hips=(0.0, 0.3, -0.75), hips_rot=(-6, 0, 0), spine=(-8, 0, 0), chest=(-14, 0, 0), neck=(-6, 0, 0), head=(4, 0, 0), jaw=(-16, 0, 0),
                handL=(3.0, 5.9, 0.1), handR=(-3.0, 5.9, 0.1), **face('L', -10.0, -40.0), **face('R', -10.0, 40.0), curlL=(26.0,), curlR=(26.0,), crest=(22, 0, 0),
                mane=(14, 0, 0), skirt=(6.0,), tails=(22.0, 0.1, 0.0, 0.0), maws=(0.1, 0.0, 0.5))
    c.key(12, ease='smooth', **way(r, back, 0.45))
    c.key(at - 10, ease='smooth', **gills(back, 34.0))  # reared back, the cheeks full, the gills stood out
    whip = dict(back, hips=(0.0, 0.0, 0.2), hips_rot=(10, 0, 0), spine=(4, 0, 0), chest=(-2, 0, 0), neck=(-8, 0, 0), head=(-6, 0, 0), jaw=(-10, 0, 0))
    c.key(at - 4, ease='in', **gills(whip, 30.0))  # the trunk comes first, the head a moment behind it
    out = dict(r, hips=(0.0, -1.0, 1.4), hips_rot=(22, 0, 0), spine=(16, 0, 0), chest=(12, 0, 0), neck=(2, 0, 0), head=(-10, 0, 0), jaw=(15, 0, 0),
               handL=(3.4, 5.4, -1.6), handR=(-3.4, 5.4, -1.6), **face('L', 30.0, -30.0), **face('R', 30.0, 30.0), curlL=(-12.0,), curlR=(-12.0,), crest=(-14, 0, 0),
               mane=(-8, 0, 0), skirt=(26.0,), tails=(-20.0, 0.0, 0.0, 0.0), maws=(0.0, 0.0, 0.0))
    out = carried_to(mod, sk, gills(out, 10.0), 'mouth', leaves)
    c.key(at, ease='linear', **out)  # thrown: her jaws where the game looses the water
    over = dict(out, hips=np.asarray(out['hips'], float) + [0.0, -0.12, 0.22], head=(-4, 0, 0), jaw=(11, 0, 0), crest=(-20, 0, 0))
    c.key(at + 6, ease='out', **over)
    c.key(at + 18, ease='smooth', **way(over, r, 0.5))
    c.key(M['hydra_spit']['frames'], ease='smooth', **r)
    c.layer(drag(c.frames, 1.0, turns=1))
    c.layer(stir(c.frames, 1.5, loop=False, f0=0, f1=c.frames, turns=1))
    for k in range(stalks.MAWS):  # the necks thrown forward with her, about her head
        home = head_at(k)
        to = home * [1.2, 0.0, 0.0] + [0.0, 6.2 + 1.1 * (1 - k // 2), 5.2 - 0.9 * (k // 2)]
        c.key(at - 10, ease='linear', **sent(k, home, 0.0))
        c.key(at + 1 + k, ease='in', **sent(k, to, 0.85))
        c.key(at + 22, ease='smooth', **sent(k, home, 0.0))
    c.mark(loose=at)
    return c


def _coiled(mod, sk, r):
    """Where the drawing ends and the burst begins: sunk on her tendrils and wound tight, the arms gathered at her breast, the necks
    drawn in over her, everything of her pulled inward."""
    keys = dict(r, hips=(0.0, -1.5, 0.0), hips_rot=(10, 0, 0), spine=(14, 0, 0), chest=(14, 0, 0), neck=(6, 0, 0), head=(12, 0, 0), jaw=(-16, 0, 0),
                handL=(1.45, 7.0, 1.9), handR=(-1.3, 6.6, 1.95), elbowL=(0.5, -1.0, -0.15), elbowR=(-0.5, -1.0, -0.15),
                curlL=(16.0,), curlR=(14.0,), wristL=(1.0,), wristR=(1.0,), crest=(-16, 0, 0), mane=(-8, 0, 0), skirt=(0.0,), tails=(34.0, 0.0, 0.0, 0.0), maws=(0.0, 0.0, -0.5))
    keys = palms(skew(keys, 0.7), L=((-0.3, 0.8, -0.5), (0.0, 0.0, -1.0)), R=((0.35, 0.7, -0.6), (0.0, -0.2, -1.0)))  # the arms gathered to her breast
    return gills(splayed(keys, -0.6), 0.0)


def hydra_depths(sk, mod):
    p0, p1 = M['hydra_depths']['pull']['window']
    c, r = _clip('hydra_depths', mod, sk, stage=1)
    c.key(0, **r)

    def haul(t, side=0.0):
        """One haul of the arms: thrown out wide and low before her (`t` 0), and dragged in to her (1)."""
        wide, ahead, up = 3.6 - 1.9 * t, 4.6 - 2.7 * t, 0.9 + 1.6 * t
        keys = dict(r, hang=(0.0,), hips=(0.0, -1.3 - 0.2 * t, 0.9 - 0.9 * t), hips_rot=(24 - 12 * t, side * 6, 0), spine=(16 - 8 * t, side * 4, 0),
                    chest=(14 - 8 * t, side * 4, 0), neck=(-8, 0, 0), head=(-14 + 6 * t, 0, 0), jaw=(15 - 4 * t, 0, 0),
                    handL=(wide + 0.3 * side, up, ahead - 0.4 * side), handR=(-wide + 0.3 * side, up + 0.15, ahead + 0.4 * side), elbowL=(1.0, 0.7, -0.2),
                    elbowR=(-1.0, 0.7, -0.2), curlL=(-10 + 44 * t,), curlR=(-10 + 40 * t,), crest=(8 - 16 * t, 0, 0), skirt=(26 - 18 * t,),
                    tails=(-24 + 44 * t, 0.0, 0.0, 0.0))
        # thrown out palm down, the claws ahead; hauled in with the claws dug down and the palm leading back to her
        keys = palms(keys, L=((0.25, -0.15 - 0.45 * t, 0.95 - 0.2 * t), (-0.2 * t, -1.0 + 0.4 * t, -0.8 * t)),
                     R=((-0.25, -0.15 - 0.45 * t, 0.95 - 0.2 * t), (0.2 * t, -1.0 + 0.4 * t, -0.8 * t)))
        return gills(splayed(keys, 0.6 - 0.9 * t), 30.0 - 20.0 * t)
    c.key(12, ease='smooth', **way(r, haul(0.0), 0.4, hang=(0.6,)))
    c.key(p0 - 2, ease='smooth', **haul(0.0))  # the arms thrown out wide over the floor
    c.key(p0 + 22, ease='smooth', **haul(1.0, 1.0))  # the first haul
    c.key(p0 + 30, ease='smooth', **haul(0.1, -1.0))  # out again
    c.key(p1 - 8, ease='smooth', **haul(0.95, -1.0))  # the second
    c.key(M['hydra_depths']['frames'], ease='smooth', **_coiled(mod, sk, r))
    c.layer(drag(c.frames, 2.0, turns=2)).layer(alive(c.frames, 3, 0.7, seed=1.7, loop=False, ease=6.0))

    def necks(f, ch):  # the necks haul with her arms: thrown out as they go out, drawn back over her as they come in
        w = min(1.0, max(0.0, (f - 8) / 14.0)) * min(1.0, max(0.0, (c.frames - f) / 10.0))
        t = 0.5 - 0.5 * cos(np.pi * min(2.0, max(0.0, (f - p0) / 27.0)))
        for k in range(stalks.MAWS):
            home = head_at(k)
            to = home * [1.6 - 0.5 * t, 0.0, 0.0] + [0.0, 4.0 + 2.6 * t + 1.2 * (1 - k // 2), 5.0 - 3.4 * t - 0.8 * (k // 2)]
            ch[f'maw{k}'] = np.array([*to, 0.8 * w])
    c.layer(necks).layer(stir(c.frames, 1.2, loop=False, f0=0, f1=c.frames - 2, turns=2))
    return c


def hydra_depths_burst(sk, mod):
    f0, f1 = _window('hydra_depths_burst')
    c, r = _clip('hydra_depths_burst', mod, sk, stage=1)
    coil = _coiled(mod, sk, r)
    c.key(0, **coil)
    burst = dict(r, hang=(0.0,), hips=(0.0, 0.5, -0.2), hips_rot=(-6, 0, 0), spine=(-11, 0, 0), chest=(-13, 0, 0), neck=(-8, 0, 0), head=(-20, 0, 0), jaw=(15, 0, 0),
                 handL=(4.7, 2.4, 1.2), handR=(-4.6, 2.0, 1.7), elbowL=(0.8, 0.6, -0.15), elbowR=(-0.8, 0.6, -0.15),
                 curlL=(-16.0,), curlR=(-12.0,), crest=(22, 0, 0), mane=(16, 0, 0), skirt=(44.0,), tails=(-46.0, 0.5, 0.0, 0.0))
    burst = palms(skew(burst, -0.5), L=((0.9, -0.25, 0.3), (0.0, -1.0, 0.0)), R=((-0.85, -0.3, 0.4), (0.0, -1.0, 0.0)))  # flung out and down, the palms to the floor
    burst = gills(burst, 36.0)
    opening = way(coil, burst, 0.4)  # (the hands already turning out of the coil before it breaks)
    tight = dict(coil, hips=(0.0, -1.7, 0.0), chest=(17, 0, 0), head=(16, 0, 0), faceL=opening['faceL'], faceR=opening['faceR'],
                 handL=np.asarray(coil['handL'], float) + [0.15, 0.35, 0.45], handR=np.asarray(coil['handR'], float) + [-0.2, 0.45, 0.6])  # (the claws drawn up before her as they turn)
    c.key(f0 - 5, ease='smooth', **tight)  # tighter still
    for k in range(stalks.STALKS):
        burst[f'plant{k}'] = lifted(burst, 1.3, k, out=1.7)[f'plant{k}']
    c.key(f0, ease='in', **burst)  # everything of her thrown outward at once
    slam = dict(burst, hips=(0.0, 0.2, -0.15), handL=(4.9, 1.1, 1.3), handR=(-4.8, 1.0, 1.8), tails=(-40.0, 0.0, 0.0, 0.0), skirt=(36.0,))
    c.key(f1 - 1, ease='out', **splayed(slam, 1.9))  # the tendrils and the claws lashed down all round her
    held = dict(slam, hips=(0.0, 0.1, -0.1), chest=(-12, 0, 0), head=(-14, 0, 0), jaw=(12, 0, 0), handL=(4.4, 1.7, 1.2), handR=(-4.3, 1.5, 1.7), tails=(-24.0, 0.0, 0.0, 0.0))
    c.key(f1 + 12, ease='smooth', **splayed(held, 1.5))
    c.key(f1 + 30, ease='smooth', **way(splayed(held, 1.5), r, 0.6, hang=(0.6,)))
    c.key(M['hydra_depths_burst']['frames'], ease='smooth', **r)
    c.layer(shudder(0, f0 - 1, f0 + 16, size=2.4, tremor=0.03)).layer(drag(c.frames, 1.6, turns=1))
    c.layer(stir(c.frames, 2.0, loop=False, f0=f0 - 2, f1=c.frames, turns=1))
    for k in range(stalks.MAWS):  # the necks lashed straight out from her, every way at once
        home = head_at(k)
        side = 1.0 if home[0] > 0 else -1.0
        to = np.array([side * (5.4 - 1.4 * (1 - k // 2)), 3.4 + 4.2 * (1 - k // 2), 1.6 - 2.4 * (k // 2)])
        c.key(f0 - 5, ease='linear', **sent(k, home, 0.0))
        c.key(f0 + 1, ease='in', **sent(k, to, 0.9 - 0.12 * (1 - k // 2)))
        c.key(f1 + 8, ease='out', **sent(k, to + [0.0, 0.5, 0.0], 0.6))
        c.key(f1 + 32, ease='smooth', **sent(k, home, 0.0))
    c.mark(hit0=f0, hit1=f1)
    return c


# --- the eels' bite ---

BITE = {0: (1.65, 1.7, 5.9), 1: (-1.6, 1.5, 6.2)}  # where the upper pair's heads come down, on the game's sphere
NIP = {2: (2.7, 1.4, 3.4), 3: (-2.4, 1.6, 3.8)}  # and where the longer lower pair's come down as she rises: at her feet, out to either side
SET = {'L': (3.1, 0.2, 4.9), 'R': (-3.3, 0.2, 3.7)}  # where her claws are set down to bear her


def _braced(mod, sk, r, deep, lead=0.0, twist=0.5):
    """Thrown forward and down over her tendrils, the claws of her two hands set down wide on the floor before her to bear her, her head held up over the strike: `deep` 0..1 how far down, `lead` metres further forward on her hands, `twist` how
    far her trunk is turned to her left (`skew`)."""
    keys = dict(r, hang=(0.0,), hips=(0.0, -0.9 - 1.0 * deep, 0.6 + 0.5 * deep + lead), hips_rot=(18 + 14 * deep, 0, 0), spine=(13 + 9 * deep, 0, 0),
                chest=(11 + 9 * deep, 0, 0), neck=(-12, 0, 0), head=(-16 - 8 * deep, 0, 0), jaw=(17, 0, 0), crest=(-12, 0, 0), mane=(-8, 0, 0), skirt=(22.0,),
                tails=(-12.0, 0.1, 0.0, 0.0), elbowL=(1.0, 0.8, -0.4), elbowR=(-1.0, 0.7, -0.5), curlL=(-8.0,), curlR=(-5.0,))
    keys = palms(skew(keys, twist), L=((0.15, -0.7, 0.7), (0.0, -0.7, -0.7)), R=((-0.25, -0.72, 0.65), (0.0, -0.68, -0.73)))  # on her claws, the palms
    # off the floor: her arms are not long enough to lay them flat from her height
    keys = splayed(keys, 0.25)
    for _ in range(2):
        for s in 'LR':
            keys = reach(mod, sk, keys, s, 'claw' + s, SET[s], carry=False)
    return gills(keys, -14.0)  # (the frills laid flat back: the upper necks go out close by them)


def _cocked(k, back=1.0):
    """Where neck `k`'s head is drawn before it strikes: up and back over her, as a snake's."""
    side = 1.0 if head_at(k)[0] > 0.0 else -1.0
    return head_at(k) + np.array([0.5 * side, 2.0 + 0.3 * (k % 2), -1.5]) * back


def _stood(k):
    """Where a lower neck's head stands while the upper pair strikes: up and back, clear of her lifted arms."""
    return head_at(k) * [1.1, 1.0, 1.0] + [0.0, 1.5, -1.4]


def _bitten(mod, sk, r):
    """Where the first bite ends and the second begins: borne on her claws, the upper pair lifting off what they struck, the lower
    pair still stood up behind her."""
    keys = _braced(mod, sk, r, 1.0, 0.1)
    for k, to in BITE.items():
        keys.update(sent(k, np.add(to, [0.3 * np.sign(to[0]), 1.2, -0.8]), 0.7))
    for k in NIP:
        keys.update(sent(k, _stood(k), 0.6))
    return keys


def hydra_eels(sk, mod):
    f0, f1 = _window('hydra_eels')
    c, r = _clip('hydra_eels', mod, sk, stage=1)
    c.key(0, **r)
    drawn = dict(r, hips=(0.0, -0.2, -0.3), spine=(-3, 0, 0), chest=(-6, 0, 0), handL=(3.1, 6.5, 0.7), handR=(-3.3, 6.0, 0.5), curlL=(-6.0,), curlR=(-2.0,), jaw=(6, 0, 0))
    c.key(12, ease='smooth', **skew(drawn, -0.5))
    high = dict(drawn, hips=(0.0, 0.3, -0.6), hips_rot=(-5, 0, 0), spine=(-7, 0, 0), chest=(-12, 0, 0), neck=(4, 0, 0), head=r['head'] + [6, 0, 0],
                handL=(3.2, 7.3, 1.7), handR=(-2.9, 6.7, 1.9), elbowL=(1.0, -0.3, -0.2), elbowR=(-1.0, -0.4, -0.2), curlL=(-14.0,), curlR=(-10.0,),
                jaw=(14, 0, 0), crest=(18, 0, 0), mane=(12, 0, 0), skirt=(18.0,), tails=(12.0, 0.15, 0.0, 0.0))
    high = palms(skew(high, 0.7), L=((0.3, 0.85, 0.4), (-0.2, -0.3, 1.0)), R=((-0.2, 0.9, 0.35), (0.2, -0.3, 1.0)))  # the claws up, the palms to her prey
    c.key(28, ease='smooth', **gills(high, 28.0))  # reared, the arms opened wide: the eels stand over her
    c.key(f0 - 5, ease='smooth', **gills(dict(high, hips=(0.0, 0.36, -0.68), chest=(-14, 0, 0)), 32.0))
    down = _braced(mod, sk, r, 0.8)
    c.key(f0, ease='in', **dict(down, handL=np.asarray(down['handL'], float) + [0.2, 1.1, -0.7]))  # the right hand is down first, the left a moment after
    c.key(f0 + 3, ease='out', **_braced(mod, sk, r, 1.0))
    c.key(f1, ease='smooth', **_braced(mod, sk, r, 1.0, 0.05))
    end = _bitten(mod, sk, r)
    c.key(M['hydra_eels']['frames'], ease='smooth', **end)
    for k in range(stalks.MAWS):
        c.key(0, **sent(k, head_at(k), 0.0))
    for k, to in BITE.items():  # the upper pair: drawn back over her, then thrown down at the floor before her
        to = np.asarray(to, float)
        c.key(12 + 2 * k, ease='smooth', **sent(k, _cocked(k, 0.5), 0.5))
        c.key(28 + k, ease='smooth', **sent(k, _cocked(k), 0.85))
        c.key(f0 - 5, ease='smooth', **sent(k, _cocked(k, 1.1), 0.9))
        c.key(f0 - 2, ease='in', **sent(k, _cocked(k, 1.1) * 0.5 + to * 0.5 + [0.3 * np.sign(to[0]), 1.6, 0.6], 0.95))  # over, then down
        c.key(f0, ease='linear', **sent(k, to, 0.97))
        c.key(f0 + 3, ease='linear', **sent(k, to + [0.25 * np.sign(to[0]), 0.15, -0.5], 0.97))  # they worry what they have
        c.key(f1, ease='linear', **sent(k, to + [-0.1 * np.sign(to[0]), 0.0, -0.2], 0.97))
    for k in NIP:  # the lower pair stand up behind her as the upper strike
        c.key(16 + 2 * (k - 2), ease='smooth', **sent(k, head_at(k) * [1.05, 1.0, 1.0] + [0.0, 0.8, -0.8], 0.5))  # (up and back: her arms are lifted before them)
        c.key(f0 - 5, ease='smooth', **sent(k, _stood(k), 0.6))
    c.layer(shudder(14, 32, f0, size=1.4, tremor=0.02)).layer(drag(c.frames, 1.0, turns=1))
    c.layer(stir(c.frames, 1.2, loop=False, f0=0, f1=c.frames + 14, turns=1))
    c.mark(hit0=f0, hit1=f1, snd_rear=10, snd_snap=f0 - 3)
    return c


def hydra_eels_2(sk, mod):
    f0, f1 = _window('hydra_eels_2')
    c, r = _clip('hydra_eels_2', mod, sk, stage=1)
    down = _bitten(mod, sk, r)
    c.key(0, **down)
    off = dict(down, handL=np.asarray(down['handL'], float) + [0.6, 1.9, 0.1], handR=np.asarray(down['handR'], float) + [-0.8, 2.3, 0.3])
    c.key(9, ease='smooth', **way(off, r, 0.4, hang=(0.35,), jaw=(8, 0, 0)))  # she heaves herself up off her claws
    over = dict(r, hips=(0.0, -0.9, 0.45), hips_rot=(12, 0, 0), spine=(8, 0, 0), chest=(4, 0, 0), neck=(4, 0, 0), head=r['head'] + [10, 0, 0], jaw=(16, 0, 0),
                handL=(1.7, 6.3, 2.0), handR=(-1.4, 5.8, 2.25), elbowL=(0.5, -1.0, -0.15), elbowR=(-0.5, -1.0, -0.15), curlL=(16.0,), curlR=(12.0,),
                wristL=(1.0,), wristR=(1.0,), crest=(14, 0, 0), mane=(8, 0, 0), skirt=(20.0,), tails=(-10.0, 0.1, 0.0, 0.0))
    over = gills(skew(over, -0.5), 26.0)  # the claws drawn in before her breast, out of the lower pair's way
    c.key(f0, ease='in', **over)  # half risen, bowed over what is under her: the lower pair comes down outside her arms
    c.key(f1, ease='linear', **dict(over, hips=(0.0, -1.0, 0.5), chest=np.asarray(over['chest'], float) + [3, 0, 0]))
    c.key(f1 + 9, ease='out', **dict(over, hips=(0.0, -0.8, 0.35), jaw=(10, 0, 0)))
    c.key(f1 + 24, ease='smooth', **way(over, r, 0.65))
    c.key(M['hydra_eels_2']['frames'], ease='smooth', **r)
    for k, to in BITE.items():  # the upper pair let go and are carried up with her
        c.key(9, ease='smooth', **sent(k, np.add(to, [0.2 * np.sign(to[0]), 4.4, -2.2]), 0.45))
        c.key(f0, ease='smooth', **sent(k, head_at(k), 0.0))
    for k, to in NIP.items():  # the lower pair: drawn up high a breath, then down at her feet, one to each side
        to = np.asarray(to, float)
        side = np.sign(to[0])
        high = head_at(k) + [0.0, 2.2, -0.6]
        c.key(f0 - 8, ease='smooth', **sent(k, high, 0.85))
        c.key(f0 - 3, ease='in', **sent(k, high * 0.5 + to * 0.5 + [0.9 * side, 0.6, 0.2], 0.95))  # round her arm, not through it
        c.key(f0, ease='linear', **sent(k, to, 0.97))
        c.key(f0 + 3, ease='linear', **sent(k, to + [0.2 * side, 0.1, -0.3], 0.97))  # they worry what they have
        c.key(f1, ease='linear', **sent(k, to + [-0.1 * side, 0.0, 0.1], 0.97))
        c.key(f1 + 9, ease='out', **sent(k, to + [0.6 * side, 1.6, -0.8], 0.7))
        c.key(f1 + 28, ease='smooth', **sent(k, head_at(k), 0.0))
    c.layer(drag(c.frames, 1.0, turns=1))
    c.layer(stir(c.frames, 1.2, loop=False, f0=-14, f1=c.frames, turns=1))
    c.mark(hit0=f0, hit1=f1, snd_snap=f0 - 3)
    return c


def made():
    first = (hydra_clasp, hydra_hop, hydra_paws, hydra_paws_2, hydra_spawn)
    return (*first, *(staged(make) for make in first), hydra_spit, hydra_depths, hydra_depths_burst, hydra_eels, hydra_eels_2)
