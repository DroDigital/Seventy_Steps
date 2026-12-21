"""
What Mother Hydra's clips are keyed with (docs/creature_models/mother_hydra.md, Rework): her carried pose's channels, a clip made again
for her second phase, an anchor brought where the game wounds or looses (the arm reaching, then her whole body carried the rest of the
way on her tendrils), her tendrils' steps, and where her necks are sent. Left +x, ahead +z; metres, degrees.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

from keykit import Channels
from rig import between, euler, qmul, qrot, quat

import mother_hydra_stalks as stalks

SIGN = {'L': 1.0, 'R': -1.0}
OTHER = {'L': 'R', 'R': 'L'}


def rest(b):
    """A carried pose's channels to key: not its morphs (a phase's are its base's, and the change keys them apart), nor where each
    neck is sent and how it sways (a clip keys those on their own beats; unkeyed they are the base's, at rest)."""
    return {k: np.array(v, float) for k, v in b.items() if not k.startswith('morph_') and not (k[:3] in ('maw', 'swa') and k[-1].isdigit())}


def staged(make, k=1):
    """A clip maker for her phase `k`: the same clip made from that phase's carried pose (her module's STAGE), named `<clip>@k`."""
    def made(sk, mod):
        was = mod.STAGE[0]
        mod.STAGE[0] = k
        try:
            c = make(sk, mod)
        finally:
            mod.STAGE[0] = was
        c.name = f'{c.name}@{k}'
        return c
    made.__name__ = getattr(make, '__name__', 'clip') + f'@{k}'
    return made


def second(mod):
    return mod.STAGE[0] == 1


_KIT = {}


def bind(mod, sk):
    """Her module and her skeleton, for `carried` (given once, before her clips are made)."""
    _KIT.update(mod=mod, sk=sk)


def _hang(keys):
    return float(np.ravel(keys.get('hang', (1.0,)))[0])


def carried(keys):
    """The pose `keys` with her hands keyed as she carries them (`hang` 1: where each would be were her trunk at rest, so that it
    rides with the trunk), whatever they were keyed as: the same pose."""
    w = _hang(keys)
    if w >= 1.0 or not _KIT:
        return keys
    mod, sk = _KIT['mod'], _KIT['sk']
    q, at = mod._chest(sk, Channels(keys))
    back = np.array([-q[0], -q[1], -q[2], q[3]])
    c0 = sk.head[sk.index('chest')]
    out = dict(keys, hang=np.array([1.0]))
    was = mod.slerp(mod.IDENT, q, mod.HAND_TURNS * w) if w > 0.0 else mod.IDENT
    now = mod.slerp(mod.IDENT, q, mod.HAND_TURNS)
    for s in 'LR':
        if 'hand' + s in keys:
            v = np.asarray(keys['hand' + s], float)
            final = v + (at + qrot(q, v - c0) - v) * w
            out['hand' + s] = c0 + qrot(back, final - at)
        if 'elbow' + s in keys:
            v = np.asarray(keys['elbow' + s], float)
            out['elbow' + s] = qrot(back, v + (qrot(q, v) - v) * w)
        if 'face' + s in keys:
            out['face' + s] = qmul(np.array([-now[0], -now[1], -now[2], now[3]]), qmul(was, np.asarray(keys['face' + s], float)))
    return out


def way(a, b, t, **more):
    """The pose `t` of the way from `a` to `b` (channel by channel; a hand's turn the short way round), with `more` laid over it.
    Where either keys a hand in the world, both are taken as she carries them (`carried`), and so is the pose between: a hand
    half-way between a place in the world and a place at her side is nowhere."""
    if _KIT and 'hang' in a and 'hang' in b and (_hang(a) < 1.0 or _hang(b) < 1.0):
        a, b = carried(a), carried(b)
        more.pop('hang', None)
    out = {}
    for k in a:
        if k not in b:
            continue
        va, vb = np.asarray(a[k], float), np.asarray(b[k], float)
        if k.startswith('face') and va @ vb < 0.0:
            vb = -vb
        out[k] = va + (vb - va) * t
    out.update(more)
    return out


def polar(bearing, out, up):
    """A point `out` metres from her middle on `bearing` (degrees to her right of ahead, as the game's arcs are), `up` off the floor."""
    a = np.radians(bearing)
    return np.array([-sin(a) * out, up, cos(a) * out])


def at(mod, sk, keys, anchor):
    """Where `anchor` is in the pose `keys`."""
    rot, pos, _ = mod.solve(sk, Channels({k: np.asarray(v, float) for k, v in keys.items()}))
    wq, wp = sk.world(rot, pos)
    bone, place = mod.ANCHORS[anchor]
    b = sk.index(bone)
    return wp[b] + qrot(wq[b], np.asarray(place, float) - sk.head[b])


def reach(mod, sk, keys, side, anchor, target, carry=True):
    """`keys` with the `side` hand moved so `anchor` (on that hand) comes to `target`; what the arm cannot reach, her hips make up
    (`carry`: she goes after it on her tendrils, whose planted points stay where they are)."""
    keys = dict(keys)
    target = np.asarray(target, float)
    for _ in range(4):
        keys['hand' + side] = np.asarray(keys['hand' + side], float) + (target - at(mod, sk, keys, anchor))
    if carry:
        for _ in range(3):
            gap = target - at(mod, sk, keys, anchor)
            if np.linalg.norm(gap) < 0.01:
                break
            keys['hips'] = np.asarray(keys['hips'], float) + gap
            keys['hand' + side] = np.asarray(keys['hand' + side], float) + gap
    return keys


def carried_to(mod, sk, keys, anchor, target):
    """`keys` with her hips moved so `anchor` comes to `target`: the whole of her carried there on her tendrils (a hand keyed to a
    place in the world, `hang` 0, is carried with her)."""
    keys = dict(keys)
    held = float(np.asarray(keys.get('hang', (1.0,))).ravel()[0]) <= 0.0
    for _ in range(3):
        gap = np.asarray(target, float) - at(mod, sk, keys, anchor)
        keys['hips'] = np.asarray(keys['hips'], float) + gap
        for s in 'LR' if held else '':
            keys['hand' + s] = np.asarray(keys['hand' + s], float) + gap
    return keys


def turned(side, fingers, palm):
    """The channel that turns `side`'s hand so its claws point along `fingers` and its palm faces `palm` (the world's, where `hang`
    is 0): `face<S>`, a whole turn, so that between two keys the hand goes the short way round. At rest the claws hang straight
    down and the palm faces her body. (The author, 2026-12-20: a hand faces the way that fits what it does: the palm leading a
    sweep, down on a slam or where it bears her weight, toward what it clutches, forward with the claws up where the arms are
    raised to threaten.)"""
    sx = SIGN[side]
    f = np.asarray(fingers, float)
    f = f / np.linalg.norm(f)
    n = np.asarray(palm, float)
    n = n - f * (n @ f)
    n = n / np.linalg.norm(n)
    first = between((0.0, -1.0, 0.0), f)
    was = qrot(first, np.array([-sx, 0.0, 0.0]))  # where that alone leaves the palm facing
    round_ = np.degrees(np.arctan2(np.cross(was, n) @ f, was @ n))
    return {f'face{side}': qmul(quat(f, round_), first)}


def face(side, pitch, yaw, roll=0.0):
    """The same channel from a turn given as pitch, yaw and roll (a hand that only hangs or trails)."""
    return {f'face{side}': euler(pitch, yaw, roll)}


FINGER_LAG = (0, 2, 4)  # frames each finger trails the outermost in what the hand does (the outermost, the middle, the one nearest her front)


def fingered(c):
    """`c` with a last layer that moves her fingers one by one (the author, 2026-12-20: "add bones to her fingers, so they look
    better animated when attacking"): what the clip keys for a whole hand (`curl<S>`: its fingers closed, in degrees) reaches the
    outermost finger first and the others after it, each claw hooking on a little later still; an open hand's fingers fan apart, a
    closing hand's are drawn together."""
    from keykit import _sample

    def keyed(side, f):
        keys = c.keys.get('curl' + side)
        if not keys:
            return float(np.asarray(c.base.get('curl' + side, (0.0,)), float).ravel()[0])
        f = f % c.frames if c.loop else min(max(f, 0), c.frames)
        return float(np.asarray(_sample(sorted(keys, key=lambda k: k[0]), f, c.frames if c.loop else 0), float).ravel()[0])

    def layer(f, ch):
        ends = 1.0 if c.loop else min(1.0, f / 8.0, (c.frames - f) / 8.0)  # (a clip begins and ends with its fingers together: it joins the next)
        ends = ends * ends * (3.0 - 2.0 * ends)
        for side in 'LR':
            now = keyed(side, f)
            for i, lag in zip((3, 2, 1), FINGER_LAG):
                ch.add(f'f{i}{side}', (ends * (keyed(side, f - lag) - now), 0.0, 0.0))
                ch.add(f'c{i}{side}', (0.55 * (now + ends * (keyed(side, f - lag - 2) - now)), 0.0, 0.0))
            ch.add('spread' + side, (0.9 * max(0.0, -now) - 0.12 * max(0.0, now),))
    c.layer(layer)
    return c


def led(c, mod, sk):
    """`c` with every hand keyed in the world (`hang` under 1: a blow's reach) given the same place as her chest would carry it
    (`lead<S>`: how far that lies from the world's key, were her trunk at rest; `bend<S>` the same for the elbow's pole), so that
    between such a key and one where she carries her hands the hand goes two true ways at once, the straight one in the world and
    the one round with her turning trunk, and passes from the one to the other as `hang` does. Without it the way between was
    neither: a hand drawn back after a blow cut through her. Every key is the pose it was."""
    if 'hang' not in c.keys or all(float(np.ravel(k[1])[0]) >= 1.0 for k in c.keys['hang']):
        return c  # (carried throughout: nothing to pass between)
    c0 = sk.head[sk.index('chest')]
    found = []
    for f, w, _ in c.keys['hang']:
        w = float(np.ravel(w)[0])
        q, at = mod._chest(sk, c.at(f))
        back = np.array([-q[0], -q[1], -q[2], q[3]])
        for s in 'LR':
            for name, lead, point in (('hand' + s, 'lead' + s, True), ('elbow' + s, 'bend' + s, False)):
                keys = c.keys.get(name, [])
                at_f = [i for i, k in enumerate(keys) if k[0] == f]
                if not at_f:
                    continue
                v = keys[at_f[0]][1]
                if point:
                    final = v + (at + qrot(q, v - c0) - v) * w
                    found.append((name, lead, at_f[0], f, final, c0 + qrot(back, final - at) - final, keys[at_f[0]][2]))
                else:
                    final = v + (qrot(q, v) - v) * w
                    found.append((name, lead, at_f[0], f, final, qrot(back, final) - final, keys[at_f[0]][2]))
    for name, lead, i, f, final, delta, ease in found:
        c.keys[name][i] = (f, final, ease)
        c.key(f, ease=ease, **{lead: delta})
    return c


def one_way(c):
    """`c` with each hand's keyed turns given one sign in the order they are met, so that every step between two keys is the short
    way round (a turn and its negative are the same turn, and half-way between the two is none)."""
    for name, keys in c.keys.items():
        if not name.startswith('face'):
            continue
        order = sorted(range(len(keys)), key=lambda i: keys[i][0])
        for a, b in zip(order, order[1:]):
            if keys[a][1] @ keys[b][1] < 0.0:
                keys[b] = (keys[b][0], -keys[b][1], keys[b][2])
    return c


def palms(keys, L=None, R=None):
    """`keys` with each hand turned: `L` and `R` each (the way its claws point, the way its palm faces)."""
    keys = dict(keys)
    for side, to in (('L', L), ('R', R)):
        if to is not None:
            keys.update(turned(side, *to))
    return keys


def skew(keys, by):
    """`keys` with her trunk twisted and bent a little to one side (`by` 1: to her left), the head against it: no pose of hers is
    square to the world, and no two alike."""
    keys = dict(keys)
    for name, add in (('hips', (0.08 * by, 0.0, 0.0)), ('hips_rot', (0.0, 2.0 * by, -1.5 * by)), ('spine', (0.0, 4.0 * by, -2.5 * by)),
                      ('chest', (0.0, 5.0 * by, -3.0 * by)), ('neck', (0.0, -2.0 * by, 1.0 * by)), ('head', (0.0, -5.0 * by, 3.0 * by))):
        keys[name] = np.asarray(keys.get(name, (0.0, 0.0, 0.0)), float) + add
    return keys


def gills(keys, flare):
    """`keys` with the gills' frills stood out `flare` degrees."""
    return dict(keys, gillL=np.array([0.0, -flare, 0.0]), gillR=np.array([0.0, flare, 0.0]))


def splayed(keys, more, only=None):
    """`keys` with her tendrils' planted points `more` metres further from her middle (all, or those in `only`)."""
    keys = dict(keys)
    for k in range(stalks.STALKS):
        if only is None or k in only:
            keys[f'plant{k}'] = stalks.plant(k) + stalks.way(stalks.ANGLE[k]) * more
    return keys


def lifted(keys, up, k, out=0.0, round_=0.0):
    """`keys` with tendril `k`'s planted point `up` off the floor, `out` further from her middle, `round_` degrees on round her."""
    keys = dict(keys)
    p = stalks.plant(k)
    r = float(np.hypot(p[0], p[2])) + out
    keys[f'plant{k}'] = stalks.way(stalks.ANGLE[k] + round_) * r + [0.0, stalks.STAND + up, 0.0]
    return keys


def sent(k, to, w=1.0):
    """The channel that sends neck `k`'s head to `to`, `w` of the way."""
    return {f'maw{k}': np.array([*np.asarray(to, float), w])}


def home(k):
    """Neck `k` let back to where the chest carries it."""
    return {f'maw{k}': np.zeros(4)}


def head_at(k):
    """Where neck `k`'s head is at rest."""
    return stalks.joints(stalks.maw(k))[-1].copy()


def stir(n, size=1.0, loop=True, f0=0, f1=None, turns=2, lift=0.0):
    """A clip's layer: her second phase's necks writhing (`maws`: size in metres, a phase that comes round `turns` times in `n`
    frames, so a loop closes), eased in from `f0` and, in a clip that ends, out to `f1`."""
    f1 = n if f1 is None else f1

    def layer(f, ch):
        w = 1.0
        if not loop:
            w = min(1.0, max(0.0, (f - f0) / 14.0)) * min(1.0, max(0.0, (f1 - f) / 14.0))
        ch['maws'] = np.asarray(ch.get('maws', np.zeros(3)), float) + [0.22 * size * w, tau * turns * f / n, lift * w]
    return layer


def drag(n, size=1.0, turns=2, loop=False, ease=8.0):
    """A clip's layer: the tendrils' ends stirring on the floor (`tails`: curl, lift, the stir's size, its phase, which comes round
    `turns` times in `n` frames); in a clip that ends, eased in and out, so it leaves from and returns to the carried pose."""
    def layer(f, ch):
        w = size if loop else size * min(1.0, f / ease, (n - f) / ease)
        if w > 0.0:
            ch['tails'] = np.asarray(ch.get('tails', np.zeros(4)), float) + [0.0, 0.0, w, tau * turns * f / n]
    return layer


def shudder(f0, f1, f2, size=3.0, tremor=0.04):
    """A clip's layer: a shaking through the trunk and the head that grows from `f0` to `f1` (the break) and dies away by `f2`."""
    def layer(f, ch):
        if f <= f0 or f >= f2:
            return
        w = (f - f0) / (f1 - f0) if f < f1 else (f2 - f) / (f2 - f1)
        w = w * w
        ch.add('chest', (size * w * sin(f * 2.9), size * 0.6 * w * sin(f * 3.7 + 1.0), size * 0.5 * w * sin(f * 4.3)))
        ch.add('head', (size * 1.2 * w * sin(f * 3.3 + 2.0), 0.0, size * 0.8 * w * sin(f * 2.6 + 0.5)))
        ch.add('hips', (tremor * w * sin(f * 3.1), tremor * 0.6 * w * sin(f * 4.1 + 1.0), 0.0))
        ch.add('crest', (size * 1.5 * w * sin(f * 3.9), 0.0, 0.0))
    return layer


def step(v, duty):
    """A stepping tendril `v` of the way round its cycle: how far along its stride it stands (0.5 where it comes down, -0.5 where it
    leaves, in strides of its standing share) and its share of the swing (0 while it stands)."""
    if v < duty:
        return 0.5 - v / duty, 0.0
    sw = (v - duty) / (1.0 - duty)
    return -0.5 + sw * sw * (3.0 - 2.0 * sw), sw


def arc(sw, lift):
    return lift * sin(pi * sw)


__all__ = ['SIGN', 'OTHER', 'turned', 'palms', 'skew', 'rest', 'staged', 'second', 'way', 'polar', 'at', 'reach', 'carried_to', 'gills', 'splayed', 'lifted', 'sent',
           'home', 'head_at', 'stir', 'drag', 'shudder', 'step', 'arc', 'cos']
