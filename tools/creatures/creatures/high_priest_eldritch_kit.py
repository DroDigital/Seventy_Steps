"""
The words the High Priest's second body is keyed in (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): how far each length of
its trunk leans, a paw stood on the floor or held out, the carried pose, and what goes on under every clip: its breath, the wave that
goes up it, what stirs beneath the mask, the folds of the robe dragged after. Tilts in degrees from upright, nose down; places in
metres in its own frame, a paw's `x` outward on either side.

It is a mass, not a frame: a clip leans it, draws it in and lets it out; no part of it stops when another does.
"""

from __future__ import annotations

import json
import os
from math import sin, tau

import numpy as np

import high_priest_change as change
import high_priest_eldritch as mod
import high_priest_eldritch_slid as slid
import high_priest_props as props
from keykit import Clip, _sample
from motion import wander
from region_skin import smooth
from rig import euler, qmat

GAME = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', 'game.json')))[mod.ID]  # export_data.mjs
LEANT = (25, 42, 49, 46, 30, 9, 2)  # as it is carried: far forward on its paws, the head up
UPRIGHT = (0, 0, 0, 0, 0, 0, 0)
HIPS = (0.0, -0.04, -0.28)  # its haunch as it is carried
ROBE = (0.0, 0.0, -0.20)  # and the robe's ring round it
SWAY = (0.10, 0.20, 0.20, 0.20, 0.15, 0.10, 0.05)  # how a lean to one side is shared down the trunk,
TWIST = (0.0, 0.10, 0.15, 0.20, 0.25, 0.20, 0.10)  # and a turn
SPINE = ('spine1', 'spine2', 'spine3', 'chest', 'neck', 'head')
SIDE = {'L': 1.0, 'R': -1.0}
NOUGHT = 0.02  # a bone swollen from this is not seen


def trunk(tilt, hips=HIPS, yaw=0.0, sway=0.0, twist=0.0, look=(0.0, 0.0, 0.0)):
    """The trunk leaning by `tilt` (each length's own, haunch to head), swung `yaw` to its left whole, bent `sway` to its left and wrung
    `twist` to its left along it, the head and neck turned by `look` (down, to its left, over to its right)."""
    d = np.diff(np.r_[0.0, np.asarray(tilt, float)])
    out = {'hips': tuple(hips), 'hips_rot': (d[0], yaw, -sway * SWAY[0])}
    for i, name in enumerate(SPINE, 1):
        part = {'neck': 0.4, 'head': 0.6}.get(name, 0.0)
        out[name] = (d[i] + part * look[0], twist * TWIST[i] + part * look[1], -sway * SWAY[i] + part * look[2])
    return out


def mixed(a, b, t):
    """A tilt between two."""
    return tuple(np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t)


# --- paws -----------------------------------------------------------------------------------------------------------------------------------
_WRIST = {s: np.asarray(mod.ARM[2]) * [SIDE[s], 1.0, 1.0] for s in 'LR'}
_SOLE = {s: np.asarray(mod.SOLE[s]) - _WRIST[s] for s in 'LR'}
_TOES = {s: np.asarray(mod.in_paw(s, 0.0, mod.limb.PAD, 0.11)) - _WRIST[s] for s in 'LR'}
_HEEL = {s: np.asarray(mod.in_paw(s, 0.0, mod.limb.PAD, -0.10)) - _WRIST[s] for s in 'LR'}
_FLUTE = np.asarray(mod.FLUTE['at']) - _WRIST['R']  # from the right wrist, as the paw lies flat
_LAMP = np.asarray(mod.LAMP['at']) - _WRIST['R']


def _paw(side, wrist, turn, elbow=None, floor=0.0):
    out = {'hand' + side: tuple(wrist), 'out' + side: tuple(turn[:, 2]), 'palm' + side: tuple(-turn[:, 1]), 'floor' + side: (floor,)}
    if elbow is not None:
        out['elbow' + side] = (elbow[0] * SIDE[side], elbow[1], elbow[2])
    return out


def stand(side, x, z, yaw=0.0, pitch=0.0, roll=0.0, up=0.0, floor=1.0):
    """A paw on the floor, what it bears on at `x` outward and `z` ahead, turned `yaw` outward; `pitch` rolls it off its lobes (its heel
    up), under nought off its heel (its lobes up); `roll` tips its palm inward; `up` lifts it so."""
    s = SIDE[side]
    flat = qmat(euler(0.0, yaw * s, 0.0))
    wrist = np.array([x * s, 0.0, z]) - flat @ _SOLE[side]
    wrist[1] = -_SOLE[side][1]
    about = _TOES[side] if pitch > 0 else _HEEL[side]
    turn = qmat(euler(pitch, yaw * s, -roll * s))
    return _paw(side, wrist + flat @ about - turn @ about + [0.0, up, 0.0], turn, floor=floor)


def reach(side, at, out, palm, elbow=(0.9, -0.4, -0.3)):
    """A paw held free with its wrist at `at`, its lobes pointing `out`, its palm facing `palm`, its elbow toward `elbow` (x outward in all)."""
    way = np.array([SIDE[side], 1.0, 1.0])
    return _paw(side, np.asarray(at) * way, mod.facing(np.asarray(out) * way, np.asarray(palm) * way), elbow)


def pipe(middle, bell, out=(0.10, 0.49, 0.86), elbow=(0.62, -0.9, -0.05)):
    """The right paw shut on the flute: the flute's middle at `middle`, its bell pointing `bell`, the lobes as near `out` as that lets them
    (places and ways in its own frame, +x its left; the elbow's x outward). What it holds lies across it: it is the paw that points the flute."""
    across = -np.asarray(bell, float) / np.linalg.norm(bell)
    z = np.asarray(out, float) - across * float(np.dot(out, across))
    z /= np.linalg.norm(z)
    turn = np.stack([across, np.cross(z, across), z], 1)
    return _paw('R', np.asarray(middle, float) - turn @ _FLUTE, turn, elbow)


def lit(foot, out=(0.0, 0.10, 1.0), palm=(1.0, -0.15, 0.0), elbow=(0.8, -0.8, -0.1)):
    """The right paw shut on the rim of the lamp, whose foot stands at `foot` (in its own frame, +x its left) and whose spout points `out`."""
    turn = mod.facing(out, palm)
    return _paw('R', np.asarray(foot, float) - turn @ _LAMP, turn, elbow)


def bared():
    """The left paw exactly as the robed body lets its own be seen (high_priest_change.BARE, high_priest_robed_paw.py): the one paw of
    Tripo's lies in both, on this body turned and at its full size."""
    wrist, tip, back = (np.asarray(v, float) for v in change.PAW_FROM)
    turn = props.basis(change.BARE[1]) @ props.basis(tip - wrist, back).T
    own, line = turn @ mod.limb.TO_MADE, mod.limb.LINE
    palm = np.asarray(change.BARE[0]) + change.PAW_SIZE * turn @ (mod.limb.MADE[3] + mod.limb.TO_MADE @ np.asarray(mod.limb.MIDDLE) - (wrist + tip) / 2)
    return _paw('L', palm + change.PAW_SIZE * own @ (line[2] - line[3]), own)


def cupped(foot, out=(0.0, 0.10, 1.0), palm=(1.0, -0.15, 0.0), elbow=(0.8, -0.8, -0.1)):
    """The left paw at the other side of the lamp the right one holds."""
    way = np.array([-1.0, 1.0, 1.0])
    turn = mod.facing(np.asarray(out) * way, np.asarray(palm) * way)
    return _paw('L', np.asarray(foot, float) - turn @ (_LAMP * way), turn, elbow)


LEFT = stand('L', 0.53, 0.72, yaw=10.0)  # the left paw stands before the silk; the right holds what it holds beside the mask
RIGHT = pipe((-0.38, 0.90, 1.06), (-0.15, -0.85, 0.50))
GRIP = {'curlR': (88.0,), 'curlL': (4.0,), 'spreadL': (6.0,), 'spreadR': (0.0,)}
HUNG = reach('L', (0.60, 0.74, 0.40), (0.05, -0.55, 0.83), (-0.35, -0.80, -0.50), (0.9, -0.1, -0.5))  # the left let hang before it as it rears


def borne(t, by=(0.0, 0.0, 0.0), bell=(-0.15, -0.85, 0.50)):
    """The right paw with what it holds, taken along as the trunk goes `t` of the way up; moved `by`, the bell pointing `bell`."""
    return pipe(np.array([-0.38 - 0.03 * t, 0.90 + 0.26 * t, 1.06 - 0.46 * t]) + by, bell)


_BASE = []


def carried(stage=0):
    """The carried pose: one pose in both stages, and only what the paw holds changed."""
    if not _BASE:
        _BASE.append(mod.base(mod.skeleton()))
    out = {**_BASE[0], **trunk(LEANT), 'at_robe': ROBE, **LEFT, **RIGHT, **GRIP,
           'elbowL': (0.9, 0.1, -0.5), 'lamp_up': (1.0,),
           'morph_flute': (0.0 if stage < 2 else 1.0,), 'morph_lamp': (1.0 if stage < 2 else 0.0,)}
    return {k: np.asarray(v, float) for k, v in out.items()}


def pose(tilt=LEANT, hips=HIPS, yaw=0.0, sway=0.0, twist=0.0, look=(0.0, 0.0, 0.0), left=None, right=None, **more):
    """One pose whole, for a key: the trunk, and either paw as it is carried if none is given."""
    return {**trunk(tilt, hips, yaw, sway, twist, look), 'elbowL': (0.9, 0.1, -0.5), **(left or LEFT), **(right or RIGHT), **more}


def rear(t, lean=(0, 0, 0, 0, 0, 0, 0), hips=(0.0, 0.0, 0.0), yaw=0.0, sway=0.0, twist=0.0, look=(0.0, 0.0, 0.0), left=None, right=None, **more):
    """One pose whole, `t` of the way from its stoop to its whole height."""
    return {**reared(t, lean, hips, yaw=yaw, sway=sway, twist=twist, look=look), 'elbowL': (0.9, 0.1, -0.5), **(left or (LEFT if t < 0.3 else HUNG)),
            **(right or borne(t)), **more}


def ends(c, *frames):
    """A clip that starts from the carried pose and comes back to it (at `frames`, its first and its last if none are given)."""
    for f in frames or (0, c.frames):
        c.key(f, 'smooth', **{**pose(), **GRIP, 'at_robe': ROBE, 'root_rot': (0.0, 0.0, 0.0)})
    return c


def clip(name, frames, stage=0, own=True, **more):
    """A clip from the carried pose of its stage; a later stage's `own` is named for it (a blow only that stage has is not)."""
    return Clip(f'{name}@{stage}' if stage and own else name, frames, base=carried(stage), **more)


def marked(c, move):
    """The clip's marks as the game's move has them: its hit window, its volley."""
    if 'hit' in move:
        c.mark(hit0=move['hit']['window'][0], hit1=move['hit']['window'][1])
    if 'volley' in move:
        c.mark(loose=move['volley']['frame'])
    return c


# --- what goes on under everything --------------------------------------------------------------------------------------------------------
def whole(ch):
    """The flesh bones' own size, before anything swells them."""
    for name in mod.FLESH:
        ch['scale_' + name] = ch.v('scale_' + name, (1.0,))


def breath(ch, b, much=1.0):
    """The whole back risen by a breath `b` (-1 out .. 1 in): the hump most, the belly against it."""
    ch.add('scale_hump', 0.10 * much * b)
    ch.add('scale_belly', -0.05 * much * b)
    ch.add('morph_swell', 0.16 * much * (1.0 + b) / 2)
    ch.add('morph_draw', 0.12 * much * (1.0 - b) / 2)
    ch.add('spine3', (-1.1 * much * b, 0.0, 0.0))
    ch.add('chest', (1.6 * much * b, 0.0, 0.0))


def rolling(ch, at, much=1.0):
    """The wave that goes up its back, `at` from 0 (it has not begun) to 1 (gone out at the nape)."""
    for k, middle in enumerate((0.22, 0.42, 0.62)):
        ch.add(f'morph_wave{k + 1}', much * float(smooth(0.0, 1.0, 1.0 - abs(at - middle) / 0.24)))
    ch.add('scale_throat', 0.16 * much * float(smooth(0.0, 1.0, 1.0 - abs(at - 0.80) / 0.18)))


def stirring(ch, u, much=1.0, seed=0.0):
    """What moves beneath the mask: three places pushed out from within, one after another, never in time."""
    for k, (beats, late) in enumerate(((2, 0.0), (3, 0.37), (2, 0.71))):
        push = max(0.0, wander((u + late) % 1.0, beats, seed + 2.1 * k)) ** 1.5
        ch.add(f'at_stir{k + 1}', (0.012 * much * sin(tau * (u + late)), 0.01 * much * push, 0.055 * much * push))


def flicker(ch, u, n, ease=1.0, seed=0.0):
    """The lamp's flame, which the silk's stirring keeps from standing still, `u` of the way through `n` frames: whole beats, so that a
    loop closes."""
    def beat(pace, late):
        return sin(tau * max(1, round(n * pace / tau)) * u + late)
    a = ease * (beat(0.55, seed) + 0.6 * beat(1.31, 1.0) + 0.4 * beat(2.3, 2.0 + seed))
    ch['scale_flame'] = np.array([1.0 - 0.07 * a, 1.0 + 0.16 * a, 1.0 - 0.07 * a]) * ch.v('scale_flame', (1.0,))
    ch.add('flame', (5.0 * ease * beat(0.37, seed), 0.0, 6.0 * ease * beat(0.29, 1.4)))


def life(c, much=1.0, breaths=None, seed=0.0, stir=1.0, wave=0.0):
    """Breath, flanks, throat and what is under the mask laid over a clip; let go at the ends of one that is no loop."""
    n = c.frames
    breaths = breaths or max(1, round(n / 110))

    def layer(f, ch):
        u = f / n
        ease = 1.0 if c.loop else float(smooth(0.0, min(0.2, 14 / n), u) * smooth(1.0, 1.0 - min(0.2, 14 / n), u))
        whole(ch)
        breath(ch, wander(u, breaths, seed), much * ease)
        ch.add('scale_flankL', 0.10 * much * ease * wander(u, breaths + 1, seed + 1.3))
        ch.add('scale_flankR', 0.10 * much * ease * wander((u + 0.31) % 1.0, breaths + 1, seed + 2.9))
        ch.add('scale_throat', 0.07 * much * ease * wander((u + 0.18) % 1.0, 2 * breaths, seed + 0.6))
        stirring(ch, u, stir * ease, seed)
        if wave:
            rolling(ch, (u * 1.6 + 0.1) % 1.6, wave * ease)
        flicker(ch, u, n, ease, seed)
    return c.layer(layer)


# --- the robe, dragged ---------------------------------------------------------------------------------------------------------------------
def drag(c, lag=7, share=0.55, most=0.10):
    """The robe drawn after the haunch it lies about: its ring a little behind, its folds and its hem behind that, spilling outward where the
    bulk comes down on them. `share`: how much of the haunch's own way it is taken."""
    home = np.asarray(c.base['hips'], float)
    keys = sorted(c.keys.get('hips', [(0.0, home, 'cr')]), key=lambda k: k[0])
    period = c.frames if c.loop else 0

    def haunch(f):
        f = f if c.loop else min(max(f, 0.0), c.frames)
        return np.asarray(_sample(keys, f, period), float) - home

    def layer(f, ch):
        ease = 1.0 if c.loop else float(smooth(c.frames, c.frames - 2 * lag, f))
        now, late = haunch(f), haunch(f - lag) * ease + haunch(f) * (1 - ease)
        later = haunch(f - 1.8 * lag) * ease + haunch(f) * (1 - ease)
        ch.add('at_robe', np.array([1.0, 0.0, 1.0]) * np.clip(late * share, -2 * most, 2 * most))
        down = max(0.0, -now[1])
        for k in range(slid.FOLDS):
            way = around(k)
            slip = np.clip((later - late) * share, -most, most) * [1.0, 0.0, 1.0]
            out = 0.35 * down + 0.4 * max(0.0, float(way @ (now - late)))
            ch.add(f'at_fold{k}', way * out * 0.6 + np.array([0.0, -0.25 * down, 0.0]) + 0.35 * slip)
            ch.add(f'at_hem{k}', way * out * 0.5 + 0.6 * slip)
    return c.layer(layer)


def around(k):
    """The way out from the middle of the robe through its fold `k`."""
    a = tau * k / slid.FOLDS
    return np.array([sin(a), 0.0, np.cos(a)])


_EDGE = {}


def edge(ch, turn):
    """Where the upper edge of the slid robe is just now, `turn` degrees round it to its left from before it, in its own frame: carried by
    the robe's bones as the clip has them on the frame."""
    if turn not in _EDGE:
        p = slid.mesh()[0]
        off = p - slid.MIDDLE
        by = np.abs((np.degrees(np.arctan2(off[:, 0], off[:, 2])) - turn + 180.0) % 360.0 - 180.0) < 6.0
        top = p[by][p[by][:, 1].argmax()]
        _EDGE[turn] = (top, slid.shares(top[None])[0], {name: (up, np.asarray(a, float)) for name, up, a, _ in slid.bones()})
    top, share, bones = _EDGE[turn]
    laid = {}

    def bone(name):
        if name not in laid:
            up, joint = bones[name]
            q, p, home = bone(up) if up in bones else (np.eye(3), np.zeros(3), np.zeros(3))
            laid[name] = (q @ qmat(euler(*ch.v(name))), p + q @ (joint - home + ch.v('at_' + name)), joint)
        return laid[name]
    out = np.zeros(3)
    for name, w in zip(slid.NAMES, share):
        if w > 1e-4:
            q, p, joint = bone(name)
            out += w * (p + q @ (top - joint))
    return out


def holding(side, at, out, palm, elbow):
    """A paw shut on an edge that passes through `at` (in its own frame), its lobes pointing `out` before they close, its palm facing `palm`."""
    s = np.array([SIDE[side], 1.0, 1.0])
    turn = mod.facing(np.asarray(out) * s, np.asarray(palm) * s)
    return _paw(side, np.asarray(at, float) - turn @ (np.asarray(mod.in_paw(side, 0.0, -0.075, 0.085)) - _WRIST[side]), turn, elbow)


def pressed(ch, much=1.0):
    """The folds before, borne down and out by the breast that leans over them."""
    for k, share in ((0, 1.0), (1, 0.75), (9, 0.75), (2, 0.25), (8, 0.25)):
        ch.add(f'at_fold{k}', (around(k) * 0.05 + [0.0, -0.09, 0.0]) * share * much)


def reared(t, more=(0, 0, 0, 0, 0, 0, 0), hips=(0.0, 0.0, 0.0), **turns):
    """The trunk `t` of the way from its stoop to its whole height, each length leaned `more`, the haunch moved `hips`."""
    return trunk(np.asarray(mixed(LEANT, UPRIGHT, t)) + more, np.asarray(mixed(HIPS, (0.0, 0.0, -0.20), t)) + hips, **turns)


def bulk(size):
    """The whole trunk's size, for `shrunk`: one number, or one for each way (across, up, ahead)."""
    return {name: size for name in ('small', 'small_low', 'small_waist', 'small_high', 'small_head')}


def shrunk(ch, **size):
    """Parts of it made small, each about the joint it hangs from: how much of its size each keeps, by the names high_priest_eldritch.SIZES
    has for them (`small`, `small_mask`, `small_armL`...); one number, or one for each way."""
    size = {k: np.maximum(np.asarray(v, float).ravel(), NOUGHT) for k, v in size.items()}
    ch.update(size)
    for name, key in mod.SIZES.items():
        if key in size:
            ch['scale_' + name] = ch.v('scale_' + name, (1.0,)) * size[key]


def grown(ch, bone, v):
    """A bone swollen by `v` of itself."""
    ch['scale_' + bone] = ch.v('scale_' + bone, (1.0,)) + v


def heaved(ch, v):
    """The whole hide drawn in (`v` under nought, to -1) or let out (to 1)."""
    ch.add('morph_draw', max(0.0, -v))
    ch.add('morph_swell', max(0.0, v))
    for bone, share in (('flankL', 0.10), ('flankR', 0.10), ('belly', 0.09), ('hump', 0.10), ('throat', 0.08)):
        ch.add('scale_' + bone, share * v)


def shuddering(ch, f, much, seed=0.0):
    """A shudder run through the flesh: quick, never two parts of it together."""
    for k, name in enumerate(('spine1', 'spine3', 'neck', 'head')):
        ch.add(name, (0.9 * much * sin(2.1 * f + 1.3 * k + seed), 0.7 * much * sin(1.7 * f + 2.1 * k + seed), 1.1 * much * sin(2.6 * f + 0.8 * k + seed)))
    for k, name in enumerate(mod.FLESH):
        ch.add('scale_' + name, 0.05 * much * sin(2.3 * f + 1.9 * k + seed))


def blown(mouth, way, out=(-0.30, 0.55, 0.78), elbow=(0.9, -0.5, -0.1)):
    """The flute held to the mask by the right paw: its mouthpiece at `mouth`, under the silk's edge, the rest of it along `way`."""
    way = np.asarray(way, float) / np.linalg.norm(way)
    return pipe(np.asarray(mouth, float) + 0.38 * way, way, out, elbow)


def laid_fall(ch, much):
    """The mask's fall laid out along what is before it, as the head under it goes down to the floor."""
    for name, turn in (('maskF1', -58.0), ('maskF2', -4.0), ('maskF3', -14.0), ('maskF4', -12.0)):
        ch.add(name, (turn * much, 0.0, 0.0))


def swings(f, ch, n, points, late=2.5, after=0.45, side=0.0, much=1.0):
    """The mask's fall swung before and behind where it hangs (degrees by frame): each length of it `late` frames after the one above it,
    the lower ones `after` as far, and `side` of that over to its left; all of it hanging still again by the clip's end, `n`."""
    for k in range(1, 5):
        v = through(f - late * (k - 1), points) * ease_of(f, n, n - 8) * much
        ch.add(f'maskF{k}', ((1.0 if k == 1 else after) * v, 0.0, side * v))


def swung(c, points):
    """A clip with the mask's fall so swung."""
    return c.layer(lambda f, ch: swings(f, ch, c.frames, points))


def put_away(f, ch):
    """The flute, or the lamp and its flame, no larger than its morph (`flute`, `lamp`) leaves it: the last layer of every clip."""
    for name, bones in (('flute', ('flute',)), ('lamp', ('lamp', 'flame'))):
        left = 1.0 - (1.0 - NOUGHT) * mod._away(ch, name)
        for bone in bones:
            ch['scale_' + bone] = ch.v('scale_' + bone, (1.0,)) * left


def through(t, points):
    """A value at `t` through (place, value) points, smooth between two."""
    if t <= points[0][0]:
        return points[0][1]
    for (a, va), (b, vb) in zip(points, points[1:]):
        if t <= b:
            return va + (vb - va) * float(smooth(a, b, t))
    return points[-1][1]


def ease_of(f, a, b):
    """0 before `a`, 1 after `b`, smooth between."""
    return float(smooth(a, b, f))


def bump(f, a, top, b):
    """Up from `a` to `top` and down again by `b`."""
    return ease_of(f, a, top) * (1.0 - ease_of(f, top, b))
