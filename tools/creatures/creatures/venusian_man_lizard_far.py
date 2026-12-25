"""
What the Venusian man-lizard does from afar (docs/creature_models/venusian_man_lizard.md; data/foeMovesLesser.ts). The dart: the ropes
stop talking; the left hand draws the slung tube, the right gives its sword to the outer rope on its breast, which holds it (in the
tale they brush flies away "with its limbs or tentacles"; that a rope holds a thing is ours and some of its artists'), dips into the
pouch and seats a dart with a click, the tube held across its breast; the tube comes up to the lips under the lifted snout, the right
palm cradling it from below and the left at its side, the breast fills, and one dart is blown. The laugh: "hideous mirth", and not a
sound: it rocks on its stumps, its head thrown back, the four ropes shaken all out of time, and its left fist copies, clumsily, a man's
shaken fist.
"""

from __future__ import annotations

from math import cos, radians, sin, tau

import numpy as np

from biped_blow import pose_of
from keykit import Clip
from rig import between, qrot

import venusian_man_lizard_arms as arms
import venusian_man_lizard_snout as snout
import venusian_man_lizard_tentacles as grown
from venusian_man_lizard_blade import handed, posed
from venusian_man_lizard_blows import _free
from venusian_man_lizard_clips import FEET, MOVES, rest
from venusian_man_lizard_hold import show
from venusian_man_lizard_talk import GROW, VOICES, alive, talk

HOLDER = 'tenD'  # the rope that holds the sword while its hands are busy: the outer one on its right
TAKEN, LEFT, RIGHT = 0.12, 0.42, 0.155  # where along the tube, from its mouth end, the left hand takes it slung, and each palm holds it at the lips
HOLDS = {'L': (10.0, -1.0, 40.0), 'R': (75.0, 1.0, -40.0)}  # each hand on it at the lips: how far round from its own side to beneath it, its thumb toward the lips (-1) or the muzzle, its fingers' slant along it
LOW = 60.0  # the left's slant while the tube is lower
AHEAD = {'clavL': (0.0, -24.0, 0.0), 'clavR': (0.0, 24.0, 0.0)}  # both shoulders brought round before it, a frog's
LIPS = np.array([0.0, 1.862, 0.375])  # the tube's mouth end at its lips
AIM = np.array([0.0, -0.11, 1.0])  # and the way it points from there: its muzzle where the game looses the dart


def _begun(name, mod, sk):
    """A clip, its move, its carried keys."""
    b = mod.base(sk, hang=False)
    return Clip(name, MOVES[name]['frames'], base=b), MOVES[name], rest(b)


def _place_of(mod, sk, keys, thing):
    """Where `thing` (its origin), its line and its edge are in the pose `keys` make."""
    wq, wp = pose_of(mod, sk, keys)
    i = sk.index(thing)
    line = sk.tail[thing] - sk.head[i]
    return {thing + '_at': wp[i].copy(), thing + '_way': qrot(wq[i], line / np.linalg.norm(line)), thing + '_edge': qrot(wq[i], arms.frames(mod.J)[thing][2])}


def _lifted(a, b, c):
    """The snout's three bones pitched up out of the way."""
    return dict(zip(snout.BONES, ((a, 0, 0), (b, 0, 0), (c, 0, 0))))


def _laid(way, frm):
    """A thing's line `way`, and its edge carried there from where `frm` (its way, its edge) has it, by the shortest turn."""
    unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)  # noqa: E731
    return unit(way), qrot(between(unit(frm[0]), unit(way)), np.asarray(frm[1], float))


def _hold(mod, sk, keys, s, share, near, curl, slant=None):
    """`keys` with the `s` hand on the tube at `share` metres from its mouth end, held its own way (HOLDS; `slant`: its fingers' if not
    that one's)."""
    phi, sign, skew = HOLDS[s]
    skew = skew if slant is None else slant
    line = np.asarray(keys['tube_way'], float) / np.linalg.norm(keys['tube_way'])
    across = np.cross([0.0, 1.0, 0.0], line)
    across /= np.linalg.norm(across)
    palm = across * cos(radians(phi)) * (1.0 if s == 'R' else -1.0) + np.cross(line, across) * sin(radians(phi))
    thumb = line * sign
    fingers = np.cross(palm, thumb) if s == 'R' else np.cross(thumb, palm)
    a = radians(skew)
    out = {**keys, 'tube' + s: (1.0, share), 'curl' + s: (curl,), 'thumb' + s: (28.0,)}
    return handed(mod, sk, out, s, np.asarray(keys['tube_at'], float) + line * share, thumb * cos(a) + fingers * sin(a), fingers * cos(a) - thumb * sin(a), near=near)


def eryx_dart(sk, mod):
    """Its hands change what they hold: the sword to the rope, the tube to the left, a dart to the right; loaded across its breast, blown
    from its lips, and all put back."""
    c, m, r = _begun('eryx_dart', mod, sk)
    f, at = m['frames'], m['volley']['frame']
    r = dict(r, tubeL=(0.0, TAKEN), tubeR=(0.0, RIGHT), sword_on=(0.0,), tube_on=(0.0,), **{b: (0.0, 0.0, 0.0) for b in snout.BONES},
             clavL=(0.0, 0.0, 0.0), clavR=(0.0, 0.0, 0.0), **{HOLDER + '_on': (0.0,)}, scale_chest=(1.0, 1.0, 1.0), scale_throat=(1.0, 1.0, 1.0))
    # the sword brought before its right breast to be taken, the left hand gone to the slung tube
    give = dict(r, hips=(0.0, -0.02, 0.0), hips_rot=(2, 6, 0), chest=(2, 8, 0), neck=(-2, -6, 0), head=(0, -10, 0), tubeL=(1.0, TAKEN), curlL=(56.0,), thumbL=(34.0,))
    give = posed(mod, sk, give, (-0.36, 1.14, 0.36), (-0.25, -0.5, 0.8), (0.3, -0.8, 0.4))
    slung = _place_of(mod, sk, give, 'tube')
    give.update(slung)
    give = handed(mod, sk, give, 'L', slung['tube_at'] + slung['tube_way'] * TAKEN, -slung['tube_way'] + [0.0, 0.1, 0.3], (-0.1, -0.85, 0.5))
    taken = _place_of(mod, sk, give, 'sword')
    hand_to = {HOLDER + '_to': taken['sword_at'] + np.array([-0.01, 0.03, 0.0]), HOLDER + '_bow': (-0.9, -0.5, 0.9), HOLDER + '_hook': (75.0,)}
    give.update(taken, **hand_to)
    zero = dict(r, **slung, **taken, **hand_to)
    c.key(0, **zero)
    c.key(9, ease='smooth', **dict(give, **{HOLDER + '_on': (1.0,)}))
    held = dict(give, sword_on=(1.0,), tube_on=(1.0,), curlR=(12.0,), thumbR=(4.0,), **{HOLDER + '_on': (1.0,)})
    c.key(11, ease='smooth', **held)
    # the rope draws the sword aside, point down; the tube is drawn up out of its strap, its muzzle swung down and forward
    aside = {'sword_at': np.array([-0.46, 1.13, 0.4])}
    aside['sword_way'], aside['sword_edge'] = _laid((-0.32, -0.9, 0.12), (taken['sword_way'], taken['sword_edge']))
    aside[HOLDER + '_to'] = aside['sword_at'] + np.array([-0.01, 0.03, 0.0])
    drawn = _laid((0.3, -0.95, -0.1), (slung['tube_way'], slung['tube_edge']))
    ahead = _laid((0.0, -0.3, 1.0), drawn)
    half = dict(held, hips=(0.0, -0.02, 0.0), hips_rot=(2, 1, 0), chest=(3, 0, 2), neck=(-2, 0, 0), head=(2, -2, 2), tube_at=np.array([0.37, 1.46, 0.22]), tube_way=drawn[0], tube_edge=drawn[1])
    half.update({k: (np.asarray(held[k], float) + v) / 2 for k, v in aside.items()})
    half = handed(mod, sk, half, 'L', half['tube_at'] + drawn[0] * 0.14, -drawn[0] + [0.0, 0.0, 0.3], (-0.5, -0.1, 0.85), near=give)
    half['tubeL'] = (1.0, 0.14)
    half = handed(mod, sk, half, 'R', (-0.46, 1.33, 0.22), (0.1, 0.5, 0.85), (0.4, -0.75, 0.3))
    c.key(14.5, ease='smooth', **half)
    # the right hand in the pouch, a dart between its fingers
    dip = dict(half, **aside, hips_rot=(2, -4, 0), chest=(3, -8, 3), neck=(-2, 5, 0), head=(3, 7, 3), curlR=(14.0,), thumbR=(10.0,), tube_at=np.array([0.3, 1.38, 0.36]), tube_way=ahead[0], tube_edge=ahead[1])
    pouch = _place_of(mod, sk, dip, 'pouch')  # (its bone runs from the rim to the foot)
    dip = handed(mod, sk, dip, 'R', pouch['pouch_at'] - pouch['pouch_way'] * 0.2 + [-0.03, 0.0, 0.05], (0.1, 0.3, 1.0), (0.4, -0.9, 0.1), near=half)
    dip = _hold(mod, sk, dip, 'L', 0.18, half, 36.0, LOW)
    c.key(18, ease='smooth', **dip)
    c.key(20, ease='smooth', **dict(dip, curlR=(46.0,), thumbR=(34.0,)))
    # drawn out and forward, clear of its ribs, as the tube is brought across its breast
    over = _laid((0.42, -0.06, 0.9), ahead)
    clear = dict(dip, hips_rot=(2, -3, 0), chest=(3, -6, 2), neck=(-1, 4, 0), head=(5, 5, 2), curlR=(56.0,), thumbR=(34.0,), clavL=(0, -8, 0), clavR=(0, 4, 0),
                 tube_at=np.array([0.16, 1.44, 0.4]))
    clear['tube_way'], clear['tube_edge'] = _laid((0.14, -0.15, 1.0), ahead)
    clear = handed(mod, sk, clear, 'R', (-0.34, 1.37, 0.24), (0.3, 0.9, 0.2), (0.4, -0.35, 0.8), near=dip)
    clear = _hold(mod, sk, clear, 'L', 0.26, dip, 34.0, LOW)
    c.key(23.5, ease='smooth', **clear)
    seat = dict(clear, hips_rot=(2, 0, 0), chest=(3, 0, 0), neck=(2, 0, 0), head=(11, 1, 0), tube_at=np.array([-0.16, 1.52, 0.4]), tube_way=over[0], tube_edge=over[1], clavL=(0, -20, 0), clavR=(0, 8, 0))
    seat = _hold(mod, sk, seat, 'L', 0.33, clear, 34.0, LOW)
    seat = handed(mod, sk, seat, 'R', seat['tube_at'] - over[0] * 0.15, (0.1, 0.95, -0.2), over[0] + [0.0, -0.1, 0.0], near=clear)
    c.key(30, ease='smooth', **seat)
    pushed = handed(mod, sk, dict(seat, head=(13, 1, 0)), 'R', seat['tube_at'] - over[0] * 0.105, (0.1, 0.95, -0.2), over[0] + [0.0, -0.1, 0.0], near=seat)
    c.key(33, ease='in', **pushed)  # the click
    # up to the lips, the snout lifted over it; the breast fills
    aim = _laid(AIM, over)
    lips = dict(seat, hips=(0.0, -0.01, 0.0), hips_rot=(2, 0, 0), chest=(2, 0, 0), neck=(-2, 0, 0), head=(2, 0, 0), tube_at=LIPS, tube_way=aim[0], tube_edge=aim[1], **{**AHEAD, **_lifted(-46, -34, -20)})
    lips = _hold(mod, sk, _hold(mod, sk, lips, 'L', LEFT, seat, 44.0), 'R', RIGHT, None, 46.0)
    c.key(38.5, ease='smooth', **lips)
    full = dict(lips, hips=(0.0, 0.0, -0.02), hips_rot=(-1, 0, 0), chest=(0, 0, 0), neck=(-1, 0, 0), scale_chest=(1.05, 1.0, 1.1), scale_throat=(1.12, 1.1, 1.35),
                tube_at=LIPS + [0.0, 0.0, -0.012], **_lifted(-50, -38, -24))
    c.key(at - 1, ease='smooth', **full)
    blown = dict(lips, hips=(0.0, -0.015, 0.015), hips_rot=(3, 0, 0), chest=(4, 0, 0), neck=(0, 0, 0), head=(4, 0, 0), scale_chest=(0.985, 1.0, 0.96),
                 scale_throat=(1.0, 1.0, 1.0), tube_at=LIPS + [0.0, -0.01, 0.02], tube_way=AIM + [0.0, 0.03, 0.0], **_lifted(-58, -44, -30))
    c.key(at + 3, ease='out', **blown)
    # it looks to see, the tube let down from its lips; then the hands part, the tube goes back to its hip and the sword to its fist
    c.key(at + 9, ease='smooth', **dict(lips, tube_at=LIPS + [0.03, -0.09, 0.02], head=(0, 4, 2), **_lifted(-34, -26, -14)))
    apart = dict(lips, tube_at=np.array([0.2, 1.52, 0.4]), tube_way=ahead[0], tube_edge=ahead[1], tubeR=(0.0, RIGHT), curlR=(18.0,), thumbR=(10.0,), head=(1, 0, 0),
                 clavL=(0, -10, 0), clavR=(0, 6, 0), **_lifted(-14, -12, -6))
    part = dict(apart, tube_at=np.array([0.12, 1.65, 0.41]), head=(1, 2, 1), clavL=(0, -16, 0), clavR=(0, 14, 0), curlR=(30.0,), **_lifted(-24, -19, -10))
    part['tube_way'], part['tube_edge'] = _laid((0.0, -0.2, 1.0), aim)
    part = _hold(mod, sk, part, 'L', 0.33, lips, 34.0, 50.0)
    part = handed(mod, sk, part, 'R', (-0.13, 1.63, 0.52), (-0.5, 0.6, 0.5), (0.6, 0.0, 0.8), near=lips)
    c.key(at + 11.5, ease='smooth', **part)
    apart = _hold(mod, sk, apart, 'L', 0.24, part, 34.0, LOW)
    apart = handed(mod, sk, apart, 'R', (-0.3, 1.5, 0.42), (0.1, 0.95, 0.0), (0.2, -0.2, 0.95), near=clear)
    c.key(at + 14, ease='smooth', **apart)
    back = dict(half, hips_rot=(2, 4, 0), chest=(2, 5, 0), neck=(-2, -4, 0), head=(0, -6, 0), curlR=(16.0,), thumbR=(6.0,))
    back = handed(mod, sk, back, 'R', (-0.42, 1.24, 0.36), (-0.2, 0.0, 0.9), (0.4, -0.75, 0.3), near=half)
    c.key(at + 18.5, ease='smooth', **back)
    down = dict(held, curlR=(16.0,), thumbR=(6.0,))
    c.key(at + 23, ease='smooth', **down)
    c.key(at + 26.5, ease='smooth', **dict(down, curlR=r['curlR'], thumbR=r['thumbR']))
    let = dict(give, sword_on=(0.0,), tube_on=(0.0,), tubeL=(0.0, TAKEN), curlL=(20.0,), thumbL=(6.0,), **{HOLDER + '_on': (0.6,)})
    c.key(at + 31, ease='smooth', **_free(mod, sk, let, 'L', (0.3, -0.5, 0.16)))
    c.key(f, ease='smooth', **zero)
    for a in FEET:
        c.plant(a, 0, f)
    c.mark(loose=at, click=33)

    def hush(t):  # they stop talking as it takes aim, and all start again at once
        return 1.15 * (1.0 - min(1.0, max(0.0, (t - 6) / 16.0))) + 0.06 + 1.5 * min(1.0, max(0.0, (t - at - 2) / 8.0)) * (1.0 - 0.35 * min(1.0, max(0.0, (t - at - 16) / 14.0)))
    busy = {HOLDER: lambda t: float(c_on(c, HOLDER, t))}
    c.layer(talk(f, loop=False, loud=hush, quick=1.3, still=busy))
    return c.layer(alive(f, loop=False, blinks=(at + 6,), sniff=0.0))


def c_on(c, name, t):
    """How far the clip has `name` held to a place on frame t (its own keys)."""
    import keykit
    return keykit._sample(sorted(c.keys[name + '_on'], key=lambda k: k[0]), t, 0)[0]


def eryx_mirth(sk, mod):
    """It is laughing at you. The ropes stop; its head comes up and back; then they begin to shake, first one and then the rest, and it
    rocks from one stump to the other, further each time, the left fist lifted and shaken at you as men have shaken theirs at it; it
    dies away in small shakes."""
    c, m, r = _begun('eryx_mirth', mod, sk)
    f = m['frames']
    on0, on1 = m['sanity']['window']
    c.key(0, **r)
    stop = dict(r, hips=(0.0, 0.0, 0.01), hips_rot=(3, 0, 0), chest=(2, 3, 0), neck=(2, 3, 0), head=(6, 5, 7))
    c.key(13, ease='smooth', **stop)  # its head on one side: it looks at you
    c.key(20, ease='smooth', **dict(stop, head=(7, 6, 9)))
    rise = dict(r, hips=(0.0, -0.02, -0.03), hips_rot=(-3, 0, 0), spine=(-3, 0, 0), chest=(-4, 2, 0), neck=(-4, 0, 0), head=(-9, 2, 0), jaw=(4, 0, 0), elbowL=(0.5, -1.0, 0.0))
    rise = show(mod, sk, _free(mod, sk, rise, 'L', (0.13, -0.06, 0.5)), 'L', palm=(-0.9, 0.0, -0.4), way=(0.0, 1.0, 0.3))
    rise.update(curlL=(88.0,), thumbL=(46.0,))
    c.key(36, ease='smooth', **rise)
    full = dict(rise, hips=(0.0, -0.035, -0.05), hips_rot=(-6, 0, 0), spine=(-4, 0, 0), chest=(-6, 2, 0), neck=(-5, 0, 0), head=(-15, 0, 0), jaw=(9, 0, 0))
    full = show(mod, sk, _free(mod, sk, full, 'L', (0.15, 0.13, 0.53)), 'L', palm=(-0.9, 0.0, -0.4), way=(0.0, 1.0, 0.3), near=rise['bendL'])
    c.key(on0, ease='smooth', **full)
    c.key(on1, ease='smooth', **dict(full, hips=(0.0, -0.03, -0.045), head=(-12, -4, 0)))
    c.key(on1 + 14, ease='smooth', **dict(r, hips=(0.0, -0.01, 0.0), hips_rot=(2, 0, 0), chest=(3, 0, 0), head=(4, -3, -3), curlL=(30.0,)))
    c.key(f, ease='smooth', **r)
    grows = lambda t: float(np.interp(t, (0, 18, on0 - 4, on1, on1 + 20, f), (0.0, 0.0, 1.0, 1.0, 0.18, 0.0)))  # noqa: E731

    def rocks(t, ch):
        w = grows(t)
        a = tau * (t - 18.0) / 24.0  # from one stump to the other and back in two fifths of a second
        quick = tau * (t - 18.0) / 9.0
        ch.add('hips', (0.05 * w * sin(a), -0.012 * w * abs(sin(quick / 2)), 0.0))
        ch.add('hips_rot', (1.4 * w * sin(quick), 2.0 * w * sin(a + 0.6), -4.5 * w * sin(a)))
        ch.add('spine', (0.0, 0.0, 1.5 * w * sin(a - 0.4)))
        ch.add('chest', (2.6 * w * sin(quick - 0.5), 0.0, 2.6 * w * sin(a - 0.7)))
        ch.add('neck', (0.0, 0.0, 1.0 * w * sin(a - 1.0)))
        ch.add('head', (3.0 * w * sin(quick - 1.2), 2.0 * w * sin(a - 0.5), 4.5 * w * sin(a - 1.3)))
        shake = tau * (t - 18.0) / 13.0  # (the fist keeps no time with the rest: a gesture it has only seen)
        ch.add('handL', (0.05 * w * sin(a - 0.2) + 0.015 * w * sin(shake * 0.5), 0.075 * w * sin(shake), 0.045 * w * sin(shake + 0.9)))
        ch.add('bendL', (12.0 * w * sin(shake - 0.7), 0.0, 6.0 * w * sin(shake + 0.4)))
        ch.add('handR', (0.05 * w * sin(a - 0.2), 0.01 * w * sin(quick - 0.8), 0.0))
        ch.add('bendR', (4.0 * w * sin(quick - 1.0), 0.0, 3.0 * w * sin(a)))
        ch['scale_chest'] = (1.0, 1.0, 1.0 + 0.03 * w * (0.5 + 0.5 * sin(quick)))
    c.layer(rocks)

    def shaken(t, ch):  # each rope thrown up and shaken at a pace of its own, begun one after another
        for j, k in enumerate(grown.TENTACLES):
            w = float(np.interp(t, (18 + 5 * j, on0 - 6 + 2 * j, on1 + 2 * j, on1 + 18 + 2 * j), (0.0, 1.0, 0.9, 0.0)))
            if w <= 0.0:
                continue
            beat = 60.0 / (2.1 + 0.37 * ((j * 2) % 4) + 0.2 * j)
            side = 1.0 if k in ('tenA', 'tenC') else -1.0
            for i, b in enumerate(grown.bones(k)):
                a = tau * (t - 1.7 * i) / beat + VOICES[k]['seed']
                ch.add(b, (w * (-9.0 * (1.25 - 0.2 * i) + 15.0 * GROW[i] * sin(a)), 0.0, w * (side * 3.0 + 12.0 * GROW[i] * sin(0.5 * a + 1.1 * j))))
    c.layer(shaken)
    for a in FEET:
        c.plant(a, 0, f)
    c.mark(laugh=on0)
    c.layer(talk(f, loop=False, loud=lambda t: 1.0 - min(1.0, max(0.0, (t - 4) / 8.0)) + 0.8 * min(1.0, max(0.0, (t - on1 - 8) / 12.0))))
    return c.layer(alive(f, loop=False, blinks=(17, 60, 92), pulse=3.4, sniff=1.2))


def made():
    return (eryx_dart, eryx_mirth)
