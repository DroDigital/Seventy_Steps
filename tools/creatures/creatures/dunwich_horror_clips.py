"""
The Dunwich Horror's carried clips (docs/CREATURE_MODELS.md §8), made for the game's frame data (tools/creatures/export_data.mjs ->
build/game.json). The tale gives its motion through what it leaves and what is heard: "a kind o' mushy saound, like a elephant puffin'
an' treadin'", "a sort of muffled swishing or lapping sound", "It's a-goin' up—slow-like—creepin'—up ter the top this minute": it creeps,
its two dozen legs in travelling waves (dunwich_horror_life.gait), the egg rocking a little over them, its trunks tossing and its maws
working all the while; struck, the jelly gives and quivers; its stoop is the jelly slumping forward whole, the half face brought down
low before it (not to a blade's reach: lower, it passes into the egg or the legs; the sheet's "What I could not judge"). Its blows
are dunwich_horror_blows.py; its death dunwich_horror_fall.py.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

import dunwich_horror_limbs as limbs
import dunwich_horror_life as life

WALK = (60, 2.0, 0.74, 0.34)  # frames a cycle, metres a cycle, the share of it a leg stands, how high it lifts
RUN = (40, 2.2, 0.62, 0.42)
RUN_WIDE = {1: 0.12, 2: 0.18, 4: 0.18, 8: 0.18, 10: 0.18, 11: 0.12}  # its long stride wants room: the great legs tread that much wider
TURN = (60, 0.35, 0.74, 0.3)  # (radians a cycle)


def made(c, amount=1.0, toss=1.0, maws=1.0, calm=None):
    """Every clip's ending: its life (what never rests), and the swells from the legs' and maws' channels."""
    life.life(c, amount, toss, maws, calm)
    return life.swells(c)


HALF = 480  # frames of its standing


def idle(sk, mod):
    """Standing, the egg heaving slowly, the ropes writhing over it, the trunks tossing and the maws working. It is never at peace in it: its
    weight goes from one side to the other, the half face turning late after it to look for what it hears; twice a trunk rears out of the rest,
    gapes and feels the air; and a leg is lifted here and there and trodden down again."""
    b = mod.base(sk)
    c = Clip('idle', HALF, loop=True, base=b)
    keyed(c, b, lean=[(70, (1.5, 5.0, 4.0)), (150, (2.5, 6.0, 3.0)), (230, (-1.5, 0.0, 0.0)), (310, (2.0, -6.0, -4.5)), (400, (1.0, -5.0, -3.0))],
          lift=[(70, (0.16, -0.06, 0.05)), (150, (0.20, -0.02, 0.10)), (230, (0.0, 0.10, -0.08)), (310, (-0.20, -0.08, 0.06)), (400, (-0.15, 0.0, 0.05))],
          look=[(60, (0.0, 0.0, 0.0)), (96, (5.0, 14.0, 5.0)), (176, (3.0, 17.0, -4.0)), (214, (-9.0, 2.0, 0.0)), (262, (-7.0, -3.0, 2.0)), (334, (6.0, -17.0, -6.0)),
                (424, (2.0, -12.0, 3.0))],
          brow=[(96, [4.0]), (150, [-5.0]), (214, [-9.0]), (262, [2.0]), (334, [6.0]), (424, [-3.0])],
          gape=[(196, [0.0]), (218, [11.0]), (246, [7.0]), (268, [0.0]), (350, [0.0]), (366, [6.0]), (392, [0.0])],
          morph_spread=[(150, [0.10]), (230, [-0.05]), (310, [0.10])], morph_gather=[(150, [0.0]), (226, [0.35]), (300, [0.0])])
    for j, at in ((0, 90), (7, 170), (4, 262), (9, 340)):  # one and another of its trunks reared, held there gaping, and let down
        keyed(c, b, **{f'trunk{j}': [(at, (-6.0, 0.0, 8.0, 0.0)), (at + 34, (26.0, 12.0, -20.0, 10.0)), (at + 66, (20.0, -10.0, -12.0, -8.0)), (at + 104, (-3.0, 0.0, 4.0, 0.0))],
                       f'reach{j}': [(at, [-0.03]), (at + 36, [0.14]), (at + 70, [0.10]), (at + 104, [0.0])],
                       f'maw{j}': [(at + 14, [-0.4]), (at + 34, [0.5]), (at + 56, [-0.1]), (at + 70, [0.45]), (at + 104, [0.0])]})
    for i, at in ((2, 100), (14, 190), (10, 282), (17, 352), (5, 416)):  # a leg shifted where it stands
        g = np.array(limbs.LEGS[i]['ground'], float)
        c.key(at, **{f'sole{i}': g, f'shut{i}': [0.0]})
        c.key(at + 13, **{f'sole{i}': g + [0.0, 0.34, 0.0] + limbs.LEGS[i]['out'] * 0.12, f'shut{i}': [1.0]})
        c.key(at + 27, **{f'sole{i}': g, f'shut{i}': [0.0]})
    return made(c)


def walk(sk, mod):
    frames, stride, duty, lift = WALK
    c = Clip('walk', frames, loop=True, stride=stride, base=mod.base(sk))
    life.gait(c, duty, lift)
    return made(c)


def run(sk, mod):
    frames, stride, duty, lift = RUN
    c = Clip('run', frames, loop=True, stride=stride, base=mod.base(sk))
    life.gait(c, duty, lift, sway=1.4, wide=RUN_WIDE)
    return made(c, toss=1.3)


def turn(sk, mod):
    frames, angle, duty, lift = TURN
    c = Clip('turn', frames, loop=True, stride=angle, base=mod.base(sk))
    life.gait(c, duty, lift, angle=angle)
    return made(c)


def keyed(c, b, **values):
    """Keys `values`, each [(frame, what is added to the carried pose's)], the carried pose at both ends."""
    for name, at in values.items():
        rest = np.asarray(b[name], float)
        c.key(0, **{name: rest})
        for f, v in at:
            c.key(f, **{name: rest + np.asarray(v, float)})
        c.key(c.frames, **{name: rest})
    return c


FLURRY = 7  # frames, at most, between the first of its trunks to answer and the last


def own_time(j, flurry=FLURRY):
    """Trunk j's lateness (frames) and how far it goes (a share): no two of them answer the same thing alike or at once, and none beside the
    next in turn (the golden cut scatters them)."""
    a, b = (0.6180339887 * (j + 1)) % 1.0, (0.7548776662 * (j + 1)) % 1.0
    return int(round(flurry * a)), 0.72 + 0.56 * b


def flung(c, b, trunk=(), reach=(), maw=(), of=None, flurry=FLURRY):
    """What every trunk does together, each in its own time and by its own measure (`own_time`): keys as `keyed`'s, for the trunks `of` (all)."""
    for j in range(limbs.NTRUNKS) if of is None else of:
        late, far = own_time(j, flurry)

        def at(f):
            return min(c.frames - 2, f + late)
        turn = 1.0 if j % 3 else -0.35  # (some swing against the rest)
        keyed(c, b, **{f'trunk{j}': [(at(f), np.asarray(v, float) * far * np.array([1.0, turn, 1.0, 1.0])) for f, v in trunk]} if trunk else {})
        keyed(c, b, **{f'reach{j}': [(at(f), np.asarray(v, float) * far) for f, v in reach]} if reach else {})
        keyed(c, b, **{f'maw{j}': [(at(f), v) for f, v in maw]} if maw else {})
    return c


def _trunks(b, delta):
    """Every trunk's (lift, swing, curl, roll) the same delta from the carried."""
    return {f'trunk{j}': np.asarray(b[f'trunk{j}'], float) + delta for j in range(limbs.NTRUNKS)}


def flinch(name, lean, lift, curl):
    """Struck: the jelly gives away from the blow and quivers, the trunks flinch in, the maws snap shut, and it settles back."""
    def make(sk, mod):
        b = mod.base(sk)
        c = Clip(name, 30, base=b)
        keyed(c, b, lean=[(6, lean), (16, np.asarray(lean) * -0.25)], lift=[(6, lift), (16, np.asarray(lift) * -0.2)],
              morph_spread=[(6, [0.25]), (16, [-0.05])])
        flung(c, b, trunk=[(5, [-6.0, 6.0, curl, 0.0]), (15, [3.0, -3.0, -curl * 0.4, 0.0])], reach=[(5, [-0.08]), (15, [0.03])],
              maw=[(4, [-life.MAW_HALF]), (13, [0.2])], flurry=5)
        keyed(c, b, look=[(8, np.asarray(lean) * -1.3), (18, np.asarray(lean) * 0.5)], brow=[(6, [8.0]), (18, [-2.0])], gape=[(5, [0.0]), (10, [12.0]), (22, [2.0])])
        return made(c, 0.6)
    return make


hurt_front = flinch('hurt_front', (-6.0, 0.0, 0.0), (0.0, -0.08, -0.25), 14.0)
hurt_back = flinch('hurt_back', (5.0, 0.0, 0.0), (0.0, -0.08, 0.25), 14.0)
hurt_left = flinch('hurt_left', (0.0, 2.0, -5.0), (-0.25, -0.08, 0.0), 14.0)
hurt_right = flinch('hurt_right', (0.0, -2.0, 5.0), (0.25, -0.08, 0.0), 14.0)

STOOP = {'lift': (0.0, -0.55, 0.9), 'lean': (0.0, 0.0, 0.0), 'slump': (1.0,), 'morph_slump': (1.0,), 'gape': (9.0,), 'look': (-24.0, 0.0, 0.0),
         'brow': (0.0,)}


STEP_OUT = 1.4  # metres the legs either side of the foremost step out as it stoops
DRAW_IN, BEHIND = 0.45, 0.55  # and the foremost is drawn back under it, the two lesser behind it further yet


def stoop_pose(b, share=1.0):
    """The stoop: the jelly slumped forward whole and sunk on its legs, its half face brought down before it, the trunks held out; the
    foremost leg drawn back under it and those either side stepped out from under the face."""
    out = {k: np.asarray(b[k], float) + np.asarray(v, float) * share for k, v in STOOP.items()}
    out.update(_trunks(b, np.array([4.0, 0.0, -4.0, 0.0]) * share))
    for i, leg in enumerate(limbs.LEGS):  # the foremost leg drawn back under the jelly pouring over its front, those either side stepped out
        if leg['ring'] == 'outer' and leg['out'][2] > 0.6:
            step = -DRAW_IN if leg['out'][2] > 0.99 else STEP_OUT
            out[f'sole{i}'] = np.asarray(b.get(f'sole{i}', leg['ground']), float) + leg['out'] * (step * share)
        elif leg['ring'] == 'inner' and leg['out'][2] > 0.9:
            out[f'sole{i}'] = np.asarray(b.get(f'sole{i}', leg['ground']), float) + np.array([0.12 * np.sign(leg['out'][0]), 0.0, -BEHIND]) * share
    return out


def stoop(sk, mod):
    """The stoop's loop (render/models/modelPlayer.ts `stoop`): slumped, the jelly heaving in it, the face sagging and lifting a little."""
    b = mod.base(sk)
    b.update(stoop_pose(b))
    c = Clip('stoop', 120, loop=True, base=b)
    c.layer(lambda f, ch: ch.add('lift', (0.0, 0.06 * np.sin(2 * np.pi * f / 120), 0.0)))
    c.layer(lambda f, ch: ch.add('look', (3.0 * np.sin(2 * np.pi * f / 120 - 0.9), 5.0 * np.sin(2 * np.pi * f / 120), 4.0 * np.sin(2 * np.pi * f / 120 - 1.7))))
    c.layer(lambda f, ch: ch.add('gape', (4.0 + 4.0 * np.sin(4 * np.pi * f / 120 - 0.5),)))
    return made(c)


def speak(sk, mod):
    """Its cry on the hill (a loop laid over whatever plays, as loud as the voice: render/models/modelPlayer.ts): the half face's
    chinless mouth working, the brow knotting and the face lifted a little with each word, as "the hellish voice" cried to its father;
    and a life of its own as it cries (2026-12-13): the ropes squirming harder with each word, the trunks tossing and their maws working
    more than at rest, so it is never still alone, and laid over a creep it adds its agitation. Nothing of it moves a leg."""
    n = 60
    c = Clip('speak', n, loop=True, base=mod.base(sk))

    def word(f):
        k = f / n
        return max(0.0, np.sin(2 * np.pi * k * 3.0)) ** 0.8 * (0.55 + 0.45 * max(0.0, np.sin(2 * np.pi * k + 0.6)))

    def mouth(f, ch):
        open_ = word(f)
        ch['gape'] = (18.0 * open_,)
        ch['brow'] = (-6.0 * open_,)
        ch.add('look', (-5.0 * open_, 2.0 * np.sin(2 * np.pi * f / n), 0.0))
        ch.add('morph_quiver', [0.5 * open_ * np.sin(2 * np.pi * f / n * 6.0)])  # (each word shudders through the jelly)
        ch.add('lift', (0.0, 0.06 * open_, 0.0))
    c.layer(mouth)
    return made(c, amount=0.7, toss=1.3, maws=1.4)


PHASE_N = 120  # frames of its act as its fight's phase changes


def phase(sk, mod):
    """Laid over what it plays as its fight's phase changes (one body through all three: nothing swaps): the jelly heaves up a metre on
    its legs and rocks back, swelling, every trunk flung high and drawn out with its maw wide, the half face gaping; it shudders, the
    trunks thrashing, then settles. Large enough to read at the fight's distance (2026-12-13: it read only faintly at thirty metres), and
    with a life of its own (the ropes, the trunks and the maws working hard over it). The soles stay where they stand: laid over a
    creep, nothing slides."""
    b = mod.base(sk)
    c = Clip('phase', PHASE_N, base=b)
    keyed(c, b, lift=[(30, (0.0, 0.95, -0.35)), (44, (0.0, 0.8, -0.3)), (74, (0.0, 0.7, -0.25)), (104, (0.0, 0.04, 0.0))],
          lean=[(30, (-13.0, 0.0, 0.0)), (44, (-9.0, 0.0, 3.0)), (60, (-10.0, 0.0, -3.0)), (74, (-8.0, 0.0, 0.0)), (104, (-0.5, 0.0, 0.0))],
          gape=[(28, [34.0]), (74, [28.0]), (104, [2.0])], look=[(28, (-14.0, 0.0, 0.0)), (74, (-10.0, 0.0, 0.0)), (104, (-1.0, 0.0, 0.0))],
          brow=[(28, [-10.0]), (74, [-8.0]), (104, [0.0])],
          morph_spread=[(30, [0.6]), (74, [0.5]), (104, [0.04])], morph_gather=[(14, [0.3]), (28, [0.0])])
    flung(c, b, trunk=[(12, (-8.0, 0.0, 10.0, 0.0)), (26, (48.0, 6.0, -24.0, 0.0)), (46, (36.0, -14.0, -12.0, 8.0)), (60, (46.0, 12.0, -22.0, -8.0)),
                       (76, (40.0, -6.0, -14.0, 0.0)), (100, (2.0, 0.0, -1.0, 0.0))], reach=[(26, [0.35]), (74, [0.25]), (102, [0.0])],
          maw=[(12, [-life.MAW_HALF]), (25, [0.5]), (44, [0.1]), (58, [0.5]), (74, [0.45]), (102, [0.05])], flurry=10)
    c.mark(cry=28)
    return made(c, amount=1.0, toss=2.0, maws=1.5)


def clips(sk, mod):
    import dunwich_horror_blows as blows
    import dunwich_horror_fall as fall
    carried = [idle(sk, mod)] + [m(sk, mod) for m in (walk, run, turn, hurt_front, hurt_back, hurt_left, hurt_right)]
    return carried + [fall.stagger(sk, mod), fall.death(sk, mod), stoop(sk, mod)] + blows.clips(sk, mod) + [speak(sk, mod), phase(sk, mod)]
