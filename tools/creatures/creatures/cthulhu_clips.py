"""
Cthulhu's carried clips (docs/creature_models/cthulhu.md, Body, contact and motion): how he stands, how he goes and how he crouches when a
blow is spent, once for each phase of his fight (`…@1`, his wings half open; `…@2`, sunk to the breast). "A mountain walked or stumbled":
he goes on his claws as much as on his feet, one set down ahead of him and leaned on, a foot dragged up after it, the heavier side always
the same, ten metres in five seconds. The crouch is the idol's: "the cephalopod head was bent forward, so that the ends of the facial
feelers brushed the backs of huge fore paws". His blows are cthulhu_blows.py; how he is struck, comes, changes and goes, cthulhu_fall.py;
what never rests in him, cthulhu_life.py.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import cthulhu_apart as apart
import cthulhu_life as life
import cthulhu_source as source
from biped_gait import Foot, Footwork
from cthulhu_keys import FEET, MIRROR, begun, bump, claws, hung, smooth, trunk
from hose_keys import hermite
from motion import wander

JOINTS = {'ankle': source.sided(source.LEG['foot'], 'L'), 'ball': source.sided((0.195, 0.0, -0.050), 'L'), 'heel': float(source.grown((0.0, 0.0, -0.200))[2])}


def mixed(a, b, k):
    """Between two hands' keys."""
    return {n: np.asarray(a[n], float) + (np.asarray(b[n], float) - np.asarray(a[n], float)) * k for n in a}


def spline(v, keys):
    """The hand's keys at `v` along `keys` [(when, its keys)], eased from each to the next through the ones about it."""
    at = [t for t, _ in keys]
    i = int(np.clip(np.searchsorted(at, v, side='right') - 1, 0, len(keys) - 2))
    t = (v - at[i]) / (at[i + 1] - at[i])
    a, b = keys[i][1], keys[i + 1][1]
    pa, pb = keys[max(i - 1, 0)], keys[min(i + 2, len(keys) - 1)]
    out = {}
    for n in a:
        x, y = np.asarray(a[n], float), np.asarray(b[n], float)
        m0 = (y - np.asarray(pa[1][n], float)) / max(at[i + 1] - pa[0], 1e-6) * (at[i + 1] - at[i]) if i else 0.0 * x
        m1 = (np.asarray(pb[1][n], float) - x) / max(pb[0] - at[i], 1e-6) * (at[i + 1] - at[i]) if i + 2 < len(keys) else 0.0 * x
        out[n] = hermite(t, x, y, m0, m1)
    return out


# --- standing ---

def idle(stage):
    """He stands, and looks from one side to the other as a tide turns; the weight goes over from foot to foot, a claw is drawn up and let fall."""
    n = 480
    c = begun('idle', n, stage, loop=True)

    def layer(f, ch):
        u = f / n
        w = wander(u, 1, 0.0, uneven=0.2)
        over = np.sign(w) * abs(w) ** 0.6  # (he settles on a leg and stands on it)
        look = wander(u, 1, 1.3, uneven=0.45)
        pose_ = trunk(stage, (0.85 * over, -0.22 * abs(over) + 0.10 * wander(u, 2, 1.0), 0.25 * wander(u, 2, 0.4)), 1.5 + 1.2 * wander(u, 2, 0.7), 4.6 * look, 2.4 * over,
                      (0.0, 4.6 * look, 1.5 * look), (2.0 + 2.4 * wander(u, 2, 2.4), 7.6 * look, 2.0 * wander(u, 1, 2.0)))
        for k, v in pose_.items():
            ch[k] = np.asarray(v, float) + (ch.v(k) if k in ('neck', 'head') else 0.0)
        for s, m, at in (('L', 1.0, 0.30), ('R', -1.0, 0.78)):
            d = (u - at + 0.5) % 1.0 - 0.5
            lift = smooth(1.0 - abs(d) / 0.11)
            if stage == 2:  # a claw lifted off the stones and set down on them again
                ch.update(claws(s, 10.2, 11.0, pitch=16.0 + 14.0 * lift, yaw=14.0, curl=3.0 + 16.0 * lift, high=1.9 * lift))
                continue
            slow = wander(u, 1, 0.9 + m, uneven=0.3)
            ch.update(hung(s, stage, (0.30 * m * over + 0.5 * lift, 0.9 * lift + 0.12 * wander(u, 2, m), 0.55 * slow + 1.6 * lift), curl=20.0 * smooth(1.0 - abs(d - 0.02) / 0.07)))
        ch.add('feel', (1.5 * wander(u, 1, 0.4), -4.0 * look))  # (his face comes round over them: they hang where they hung, and are drawn after it)
    c.layer(layer)
    if stage != 2:
        for a in FEET:
            c.plant(a, 0, n)
    return life.lay(c, breath=1.0, stir=0.45)


# --- going ---

BEAR = 0.62  # the share of a stride a claw bears for
AHEAD = {0: (9.1, 13.6), 1: (9.1, 13.6), 2: (10.6, 14.6)}  # where it is set down: aside, ahead


def reach(s, v, stage, stride, lift, bear=BEAR, aside=0.0):
    """A forelimb at `v` of its own stride (0: its claws have just come down): it bears while the ground takes it back under him, and is
    dragged up, wrist first, and thrown on ahead again."""
    x, z = AHEAD[stage][0] + aside, AHEAD[stage][1]
    back = z - stride * bear
    if v < bear:
        k = v / bear
        give = 7.0 * smooth(k / 0.22) * (1.0 - 0.6 * smooth((k - 0.3) / 0.5))  # (the wrist sinks as his weight comes on it)
        at = claws(s, x, z - stride * v, pitch=15.0 - give, yaw=8.0)
        first = claws(s, x, z - stride * v, pitch=15.0, yaw=8.0)
        return mixed(first, at, 1.0)
    k = (v - bear) / (1.0 - bear)
    drift = -stride * (1.0 - bear)
    keys = [(0.0, claws(s, x, back, pitch=10.8, yaw=8.0)),
            (0.22, claws(s, x + 0.4, back + 0.35 * drift + 0.8, pitch=46.0, yaw=6.0, curl=20.0, high=0.32 * lift)),
            (0.52, claws(s, x + 1.0, back + 0.55 * (z - back), pitch=58.0, yaw=10.0, curl=24.0, high=lift)),
            (0.80, claws(s, x + 0.5, z + 0.9, pitch=20.0, yaw=10.0, curl=-6.0, spread=5.0, high=0.62 * lift)),
            (1.0, claws(s, x, z, pitch=15.0, yaw=8.0))]
    return spline(k, keys)


def gait(name, stage, n, stride, amp, lift, bear=BEAR, aside=0.0):
    """A going loop of `n` frames, `stride` metres to a stride: his left claw comes down at its start and his right at its middle; each foot
    is dragged up after the claw of the other side. The left side's fall is the heavier."""
    c = begun(name, n, stage, loop=True, stride=stride)
    feet = {'L': Foot(0.90, 0.72, lift=1.7, strike=5.0, push=26.0, flat=0.14, rise=0.72, yaw=-10.0, scuff=0.7),
            'R': Foot(0.40, 0.72, lift=1.7, strike=5.0, push=26.0, flat=0.14, rise=0.72, yaw=-10.0, scuff=0.7)}
    work = {s: Footwork(JOINTS, s, c.base['foot' + s]) for s in 'LR'}

    def layer(f, ch):
        u = f / n
        one, two = (lambda d: cos(tau * (u - d))), (lambda d: cos(tau * (2 * u - d)))
        fall = bump((u + 0.5) % 1.0, 0.58, 0.16, 0.30) + 0.62 * bump(u, 0.58, 0.16, 0.30)  # (let down on each claw, the left the more)
        hips = np.array([0.95 * one(0.18) * amp, -2.25 - 0.65 * amp * fall + 0.25 * amp * two(0.62), 0.55 * amp * two(0.30)])
        bend = 29.0 + amp * (5.0 * fall - 1.6 * two(0.62))
        turn, lean = 9.0 * amp * one(0.56), 6.5 * amp * one(0.24)
        keyed = trunk(stage, hips, bend, turn, lean, (-9.0 - 2.0 * fall, -0.45 * turn, 0.4 * lean), (-9.0 + 3.0 * two(0.55), -0.55 * turn, 0.5 * lean))
        for k, v in keyed.items():
            ch[k] = np.asarray(v, float)
        if stage == 2:
            ch.add('neck', (6.0, 0.0, 0.0))
        for s, at in (('L', 0.0), ('R', 0.5)):
            ch.update(reach(s, (u - at) % 1.0, stage, stride, lift, bear, aside))
            if stage != 2:
                ankle, rot, bend_, _ = work[s].at(u, feet[s], stride)
                ch['foot' + s], ch['foot' + s + '_rot'], ch['toe' + s] = ankle, rot, (bend_,)
        ch.add('feel', (-5.0 * amp, 4.0 * amp * one(0.70)))
    c.layer(layer)
    if stage != 2:
        for s, foot in feet.items():
            start, stand = foot.phase * n, foot.duty * n
            c.plant('heel' + s, int(np.ceil(start)) + 1, int(np.floor(start + stand * foot.rise)) - 1)
            c.plant('ball' + s, int(np.ceil(start + stand * foot.flat)) + 1, int(np.floor(start + stand)) - 1)
        c.mark(footL=int(round(0.96 * n)) % n, footR=int(round(0.46 * n)))
    c.mark(snd_paw=[1, n // 2 + 1], snd_drag=[int(0.66 * n), int(0.16 * n)])
    return c


def walk(stage):
    return life.lay(gait('walk', stage, 300, 10.0, 1.0, 5.0, aside=0.0 if stage == 2 else -0.6), 0.8, 0.8, 1.1, 0.0)


def run(stage):
    """Driven on faster than he goes of himself."""
    return life.lay(gait('run', stage, 190, 12.0, 1.35, 5.4, 0.57, aside=0.0 if stage == 2 else 1.4), 0.6, 0.8, 1.2, 0.0)


TURN = 260, 0.56, 0.62  # the turning loop: its frames, the radians it turns in them, and the share of it a foot or a claw bears for


def turned(v, a):
    """A place or a way with the ground turned `a` radians under it, to his left."""
    return np.array([v[0] * cos(a) + v[2] * sin(a), v[1], -v[0] * sin(a) + v[2] * cos(a)])


def turn(stage):
    """Round on the spot to his left (the game runs it backward to his right): claw, foot, claw, foot set round, the hump hauled after them."""
    n, angle, bears = TURN
    c = begun('turn', n, stage, loop=True, stride=angle)
    x, z = AHEAD[stage]

    def swept(v):
        """How far round the ground has gone from the middle of its stand, and how far through its swing it is (0 on the ground)."""
        if v < bears:
            return angle * bears * (0.5 - v / bears), 0.0
        k = (v - bears) / (1.0 - bears)
        return angle * bears * (smooth(k) - 0.5), k

    def layer(f, ch):
        u = f / n
        one = lambda d: cos(tau * (u - d))  # noqa: E731
        for k, v in trunk(stage, (0.7 * one(0.2), -3.0 + 0.22 * cos(tau * 2 * u), 0.0), 26.0 + 1.5 * cos(tau * (2 * u - 0.3)), 6.0 + 4.0 * one(0.55), 4.5 * one(0.25), (-8.0, 5.0, 0.0), (-8.0, 9.0, 2.0)).items():
            ch[k] = np.asarray(v, float)
        for s, at in (('L', 0.0), ('R', 0.5)):
            a, k = swept((u - at) % 1.0)
            h = claws(s, x, z - 2.2, pitch=13.0 + 34.0 * sin(np.pi * k) ** 1.2, yaw=8.0, curl=3.0 + 18.0 * sin(np.pi * k) ** 1.2, high=3.4 * sin(np.pi * k) ** 1.2)
            for name in ('hand', 'way', 'palm'):
                h[name + s] = turned(h[name + s], a)
            ch.update(h)
        if stage != 2:
            for s, at in (('L', 0.80), ('R', 0.30)):
                a, k = swept((u - at) % 1.0)
                ch['foot' + s] = turned(c.base['foot' + s], a) + [0.0, 1.5 * sin(np.pi * k) ** 1.2, 0.0]
                ch['foot' + s + '_rot'] = (9.0 * sin(np.pi * k), np.degrees(a), 0.0)
        ch.add('feel', (0.0, -6.0))
    c.layer(layer)
    c.mark(snd_paw=[2, n // 2 + 2], snd_drag=[int(0.62 * n), int(0.12 * n)])
    return life.lay(c, 0.8, 0.8, 1.0, 0.0)


# --- spent ---

KNEES = {'knee' + s: np.array([1.15, 0.25, 0.75]) * MIRROR[s] for s in 'LR'}  # out to either side of him, crouched
STOOP = 40, 96  # frames the crouch takes to lay hold (each blow's own clip has let him down into it by then), and he to be let up out of it


def crouch(stage, low=0.0, sway=0.0):
    """The idol's crouch: down on his haunches, his claws on the stones before him, the head bent forward to where a blade reaches it."""
    if stage == 2:
        keyed = trunk(stage, (0.4 * sway, -2.0 * low, 2.2), 60.0 + 6.0 * low, 2.0 * sway, 2.0 * sway, (-4.0, 1.5 * sway, 0.0), (-10.0, 2.0 * sway, 0.0))
        return {**keyed, **claws('L', 11.4, 13.0, pitch=8.0, yaw=22.0, curl=1.0), **claws('R', 11.4, 13.0, pitch=8.0, yaw=22.0, curl=1.0)}
    keyed = trunk(stage, (0.5 * sway, -6.0 - 0.4 * low, -3.4), 72.0 + 3.0 * low, 2.0 * sway, 2.0 * sway, (-10.0, 1.5 * sway, 0.0), (-18.0, 2.0 * sway, 0.0))
    return {**keyed, **KNEES, **claws('L', 10.6, 13.6, pitch=8.0, yaw=16.0, curl=1.0), **claws('R', 10.6, 13.6, pitch=8.0, yaw=16.0, curl=1.0)}


def stoop(stage):
    """Spent (systems/hurt.ts: the mix after each of his blows, while he recovers): the idol's crouch, breathing."""
    n = 300
    c = begun('stoop', n, stage, loop=True)

    def layer(f, ch):
        u = f / n
        for k, v in crouch(stage, 0.5 + 0.5 * wander(u, 1, 0.0, uneven=0.1), wander(u, 1, 1.2)).items():
            ch[k] = np.asarray(v, float)
        ch['lids'] = np.array([0.30 + 0.06 * wander(u, 1, 0.5)])
    c.layer(layer)
    if stage != 2:
        for a in FEET:
            c.plant(a, 0, n)
    c.mark(down=[STOOP[0]], up=[STOOP[1]])
    return life.lay(c, 1.7, 0.7, 0.8, 0.0)


def speak(stage):
    """His words' loop, laid by his voice's loudness (modelPlayer.ts `voice`): he has no lips to move: the mantle fills and lets go, and the
    feelers shudder over what is behind them."""
    n = 90
    c = begun('speak', n, stage, loop=True)

    def layer(f, ch):
        u = f / n
        a = tau * u
        ch['morph_swell'] = np.array([0.35 + 0.30 * sin(a) + 0.12 * sin(3 * a + 0.6)])
        ch.add('head', (-3.0 - 2.0 * sin(a + 0.5), 2.0 * sin(a), 0.0))
        ch.add('feel', (5.0 + 4.0 * sin(2 * a), 0.0))
        ch['feel_wave'] = np.array([15.0, 12.0, 2.0 * u])
    c.layer(layer)
    return c


def clips():
    import cthulhu_blows as blows
    import cthulhu_fall as fall
    made = [make(stage) for stage in (0, 1, 2) for make in (idle, walk, run, turn, stoop, speak)] + fall.clips() + blows.clips()
    return [apart.along(tucked(c)) for c in made]


def tucked(clip):
    """The skin behind a wing's last finger gathered in to it as far as the wing is folded (cthulhu_morphs.py `tuck`)."""
    def layer(f, ch):
        ch['morph_tuck'] = np.array([0.5 * (float(ch.v('wingL_fan')[0]) + float(ch.v('wingR_fan')[0]))])
    clip.layer(layer)
    return clip
